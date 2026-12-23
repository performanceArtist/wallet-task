import {
  Args,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import {
  AccountObject,
  MonthlyStatObject,
  TransactionObject,
  UserObject,
} from './account.model.js';
import { AccountService } from './account.service.js';
import { Account, Transaction } from '../../generated/prisma/client.js';
import { CurrencyConverterService } from '../currency-converter/currency-converter.service.js';

type UserData = {
  id: number;
  name: string;
  accountsById: Record<number, Account>;
  transactions: Record<number, Transaction[]>;
};

@Resolver(() => UserObject)
export class UserResolver {
  constructor(
    private readonly accountService: AccountService,
    private readonly currencyConverterService: CurrencyConverterService,
  ) {}

  @Query(() => UserObject, { nullable: true })
  async user(@Args('name') name: string): Promise<UserData> {
    const user = await this.accountService.getUser(name);
    if (!user) throw new Error('User not found');
    const accounts = await this.accountService.getAccounts(user.id);
    const accountsById = accounts.reduce(
      (acc, cur) => ({ ...acc, [cur.id]: cur }),
      {},
    );
    const transactions = await this.accountService.getTransactions(
      accounts.map(({ id }) => id),
    );

    return { ...user, accountsById, transactions };
  }

  @ResolveField(() => [AccountObject])
  accounts(@Parent() userData: UserData): AccountObject[] {
    const { transactions, accountsById } = userData;

    return Object.entries(transactions).map(([accountId, transactions]) => {
      const { balance, available } = this.accountService.calculateBalance(
        Number(accountId),
        transactions,
      );

      return {
        transactions,
        currency: accountsById[Number(accountId)]?.currency,
        balance: this.currencyConverterService.round(balance),
        available: this.currencyConverterService.round(available),
      };
    });
  }

  @ResolveField(() => [MonthlyStatObject])
  monthlyStats(@Parent() userData: UserData): MonthlyStatObject[] {
    const { accountsById, transactions } = userData;

    const stats = this.accountService.calculateMonthlyStats(
      accountsById,
      transactions,
    );
    const roundedStats = Object.values(stats).map((value) => ({
      ...value,
      income: this.currencyConverterService.round(value.income),
      expense: this.currencyConverterService.round(value.expense),
    }));

    return roundedStats;
  }
  @Mutation(() => TransactionObject)
  deposit(
    @Args('accountId') accountId: number,
    @Args('amount') amount: number,
  ) {
    return this.accountService.deposit(accountId, amount);
  }

  @Mutation(() => TransactionObject)
  withdraw(
    @Args('accountId') accountId: number,
    @Args('amount') amount: number,
  ) {
    return this.accountService.withdraw(accountId, amount);
  }

  @Mutation(() => TransactionObject)
  transfer(
    @Args('fromAccountId') fromAccountId: number,
    @Args('toAccountId') toAccountId: number,
    @Args('amount') amount: number,
  ) {
    return this.accountService.transfer(fromAccountId, toAccountId, amount);
  }
}
