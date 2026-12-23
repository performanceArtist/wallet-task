import { Injectable } from '@nestjs/common';
import {
  PrismaClient,
  Transaction,
  TransactionStatus,
} from '../../generated/prisma/client.js';
import { CurrencyConverterService } from '../currency-converter/currency-converter.service.js';
import { Transactional, TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';

@Injectable()
export class AccountService {
  constructor(
    private readonly txHost: TransactionHost<
      TransactionalAdapterPrisma<PrismaClient>
    >,
    private readonly currencyConverterService: CurrencyConverterService,
  ) {}

  getUser(name: string) {
    // name is not unique - return the first match deterministically, since there are no requirements on how to handle it
    return this.txHost.tx.user.findFirst({
      where: {
        name,
      },
      orderBy: {
        id: 'asc',
      },
    });
  }

  getAccounts(userId: number) {
    return this.txHost.tx.account.findMany({
      where: {
        userId,
      },
    });
  }

  async getTransactions(accountIds: number[]) {
    const transactions = await this.txHost.tx.transaction.findMany({
      where: {
        OR: [
          { accountFromId: { in: accountIds } },
          { accountToId: { in: accountIds } },
        ],
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    return accountIds.reduce(
      (acc, cur) => ({
        ...acc,
        [cur]: transactions.filter(
          ({ accountFromId, accountToId }) =>
            accountFromId === cur || accountToId === cur,
        ),
      }),
      {} as Record<number, Transaction[]>,
    );
  }

  calculateBalance(accountId: number, transactions: Transaction[]) {
    const { balance, held } = transactions.reduce(
      (acc, { status, amount, accountFromId, accountToId }) => {
        if (status === TransactionStatus.COMPLETED) {
          const isFrom = accountFromId === accountId;
          const isTo = accountToId === accountId;

          if (isFrom) return { ...acc, balance: acc.balance - amount };
          if (isTo) return { ...acc, balance: acc.balance + amount };
          return acc;
        } else if (
          status === TransactionStatus.HELD &&
          accountFromId === accountId
        ) {
          return { ...acc, held: acc.held + amount };
        }

        return acc;
      },
      { balance: 0, held: 0 },
    );

    return { balance, available: balance - held };
  }

  getMonth(d: Date) {
    const key = d.toISOString().slice(0, 7);
    const name = d.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' });
    return { key, name };
  }

  calculateMonthlyStats(
    accounts: Record<number, { currency: string }>,
    transactions: Record<number, Transaction[]>,
  ) {
    const userTransactions = Object.values(transactions).flat();
    const userAccounts = Object.keys(transactions);

    return userTransactions.reduce(
      (acc, { status, createdAt, accountFromId, accountToId, amount }) => {
        if (status !== TransactionStatus.COMPLETED) return acc;

        const { key, name: month } = this.getMonth(createdAt);

        const prev = acc[key] || { income: 0, expense: 0, count: 0, month };

        const isFrom =
          userAccounts.includes(String(accountFromId)) &&
          accountFromId !== null;
        const isTo =
          userAccounts.includes(String(accountToId)) && accountToId !== null;

        // internal transactions do not count towards transaction number & have no effect on stats
        const isInternal = isFrom && isTo;
        if (isInternal)
          return {
            ...acc,
            [key]: prev,
          };

        // convert currency to USD for monthly stats
        if (isFrom) {
          const convertedAmount = this.currencyConverterService.convert(
            accounts[accountFromId].currency,
            'USD',
            amount,
          );
          return {
            ...acc,
            [key]: {
              ...prev,
              expense: prev.expense + convertedAmount,
              count: prev.count + 1,
            },
          };
        }

        if (isTo) {
          const convertedAmount = this.currencyConverterService.convert(
            accounts[accountToId].currency,
            'USD',
            amount,
          );
          return {
            ...acc,
            [key]: {
              ...prev,
              income: prev.income + convertedAmount,
              count: prev.count + 1,
            },
          };
        }

        return acc;
      },
      {} as Record<
        string,
        { income: number; expense: number; count: number; month: string }
      >,
    );
  }

  async deposit(accountId: number, amount: number) {
    return this.txHost.tx.transaction.create({
      data: {
        accountTo: {
          connect: {
            id: accountId,
          },
        },
        amount,
        status: TransactionStatus.COMPLETED,
        createdAt: new Date(),
      },
    });
  }

  @Transactional()
  async withdraw(accountId: number, amount: number) {
    const locked = await this.txHost.tx.$queryRaw<
      { id: number }[]
    >`SELECT id from "accounts" where id = ${accountId} FOR UPDATE`;
    if (locked.length === 0) throw new Error('Account not found');

    const transactions = await this.getTransactions([accountId]);
    const accountTransactions = transactions[accountId];
    if (!accountTransactions) throw new Error('No transactions');
    const balance = this.calculateBalance(accountId, accountTransactions);
    if (balance.available - amount < 0) throw new Error('Insufficient balance');

    return this.txHost.tx.transaction.create({
      data: {
        accountFrom: {
          connect: {
            id: accountId,
          },
        },
        amount,
        status: TransactionStatus.COMPLETED,
        createdAt: new Date(),
      },
    });
  }

  @Transactional()
  async transfer(fromAccountId: number, toAccountId: number, amount: number) {
    const ids = [fromAccountId, toAccountId];
    ids.sort((a, b) => a - b);
    for (const id of ids) {
      const rows = await this.txHost.tx.$queryRaw<{ id: number }[]>`
      SELECT id FROM "accounts" WHERE id = ${id} FOR UPDATE
    `;
      if (rows.length === 0) throw new Error(`Account ${id} not found`);
    }

    const transactions = await this.getTransactions([fromAccountId]);
    const accountTransactions = transactions[fromAccountId];
    const fromAccount = await this.txHost.tx.account.findFirst({
      where: {
        id: fromAccountId,
      },
    });
    const toAccount = await this.txHost.tx.account.findFirst({
      where: {
        id: toAccountId,
      },
    });
    if (!accountTransactions) throw new Error('No transactions');
    const balance = this.calculateBalance(fromAccountId, accountTransactions);
    if (balance.available - amount < 0) throw new Error('Insufficient balance');
    const convertedAmount = this.currencyConverterService.convert(
      fromAccount?.currency || '',
      toAccount?.currency || '',
      amount,
    );

    return this.txHost.tx.transaction.create({
      data: {
        accountFrom: {
          connect: {
            id: fromAccountId,
          },
        },
        accountTo: {
          connect: {
            id: toAccountId,
          },
        },
        amount: convertedAmount,
        status: TransactionStatus.COMPLETED,
        createdAt: new Date(),
      },
    });
  }
}
