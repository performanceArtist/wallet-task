import { ObjectType, Field, Float, Int, ID } from '@nestjs/graphql';

@ObjectType()
export class TransactionObject {
  @Field(() => Float)
  amount: number;

  @Field(() => Date)
  createdAt: Date;
}

@ObjectType()
export class AccountObject {
  @Field()
  currency: string;

  @Field(() => Float)
  balance: number;

  @Field(() => Float)
  available: number;

  @Field(() => [TransactionObject])
  transactions: TransactionObject[];
}

@ObjectType()
export class MonthlyStatObject {
  @Field()
  month: string;

  @Field(() => Float)
  income: number;

  @Field(() => Float)
  expense: number;

  @Field(() => Int)
  count: number;
}

@ObjectType()
export class UserObject {
  @Field(() => ID)
  id: number;

  @Field()
  name: string;

  @Field(() => [AccountObject])
  accounts: AccountObject[];

  @Field(() => [MonthlyStatObject])
  monthlyStats: MonthlyStatObject[];
}
