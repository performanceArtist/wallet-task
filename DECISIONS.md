# Decisions

Why this project is built the way it is, in the owner's own words. Each
`<!-- OWNER: ... -->` block is for you to replace with your answer.

## Money type

Chosen: `amount` is `Decimal`(`numeric`).

<!-- OWNER: 
Currency amounts should be stored as `numeric`(`DECIMAL`) data type. Float produces rounding errors, since it's stored as binary internally(for example, fractions like 0.1 in decimal become repeating fraction in binary). This can cause problems with equality checks and compounding arithmetic errors. `numeric` avoids this issue by storing decimals as is(as an array of groups of 10000), at a cost of space & processing efficiency.

I've decided not to use `big.js` or similar library for the sake of simplicity/readability. Instead the amounts are rounded for presentation in resolvers, while the data itself stays consistent. `DECIMAL(65,30)` length might be an overkill for fiat currencies as opposed to crypto, but I kept it, since it was the default.
 -->

## Primary keys and seed data

Chosen: `SERIAL` ids + sequence sync migration.

<!-- OWNER: 
`SERIAL` is a legacy id type(standard & recommended being `GENERATED ALWAYS AS IDENTITY PRIMARY KEY`). It does not track manual id insertions done in seed migration, so the current id ends up being a duplicate on insert. I've decided to keep the data from the seed and simply advance the sequence in a new migration. Alternative would be changing the column type, but that would prevent manual insertion in the future, which could be a requirement.
-->

## Balance and available

Chosen: Balance sums up the completed transactions, available is balance minus held transactions.

<!-- OWNER: 
Balance is calculated as a sum of completed transactions with the target account id. If the transaction is incoming, the amount is added, otherwise deducted. Available is balance - held transactions. 

Example:
    [
    {
        id: 3,
        accountFromId: null,
        accountToId: 101,
        amount: 0.2,
        status: 'COMPLETED',
        parentId: null,
        createdAt: 2026-01-02T10:05:00.000Z
    },
    {
        id: 4,
        accountFromId: 101,
        accountToId: 801,
        amount: 45.67,
        status: 'HELD',
        parentId: null,
        createdAt: 2026-01-05T18:00:00.000Z
    },
    {
        id: 9,
        accountFromId: 801,
        accountToId: 101,
        amount: 50,
        status: 'COMPLETED',
        parentId: 8,
        createdAt: 2026-01-25T11:00:00.000Z
    }
    ];

    held = 45.67
    balance = 0.2 + 50 = 50.2
    available = balance - held = 4.53
 -->

## Monthly stats

Chosen: UTC timezone, ignore internal transfers for stats, use a service stub for fx rates.

<!-- OWNER: 
Since there are no requirements for the months, I've decided to use utc. 
Income and expenses are calculated across all user accounts, while internal transfers are ignored. 
Currencies are converted using a service stub(`CurrencyConverterService`). This is definitely a business domain, needing strict requirements and the solution is merely there to provide meaningful data. Fx rates are hardcoded and aren't stored along with transactions.
 -->

## Mutations and concurrency

Chosen: Account locking(`FOR UPDATE`).

<!-- OWNER: 
Concurrent withdrawals/transfers are handled by account locking. Deadlocks in case of transfer are prevented using determenistic locking order(sorting ids, then locking). There is a note in `skills` that deadlocks can be a problem with this approach, but this is the way I've done it on my projects - I think it is idiomatic.
-->

## Nested data in GraphQL

Chosen: Greedily loading both accounts and transactions in user query.

<!-- OWNER: 
Both `accounts` and `monthlyStats` require account and transaction data, so passing a user id to them would cause them to fetch the same data twice, when they are both requested. Fetching data in user query only has a drawback of overfetching in case query only requests `name`, which is not very realistic. Using DataLoader is an overkill for this case, since it introduces a whole new batching layer. `skill` has a similar rationale, and I agree.
-->

## Database initialization

Chosen: Migrations are run once in a separate container.

<!-- OWNER:
Running migrations outside of app context ensures that they are only ran once. This build step is completely separated from the app replicas, so there are no race conditions/competing for migrations and they fail cleanly, before starting any replicas. The Docker `skill` does mention the convention of relying on prisma's conflict resolution, but I think this solution is more robust.
-->

## Dockerfile

Chosen: Contains dependencies(`node_modules`), code files(`src`) and build files(`dist`).

<!-- OWNER: 
Size is around 1.24 GB, which can probably be optimized by pre-bulding the app and removing the source code in extra step. I don't have enough devops experience to answer this fully. 
-->

## Template conventions

Chosen: No changes to `skill` files, but mentioned differences when necessary in here.

<!-- OWNER:
The task explicitly states that you should not use ai, so I've treated skills as documentation/list of suggestions. The skills are clearly taken from a real project, so I feel like debating what is relevant for the test task & editing them is a lot of unnecessary work. I've outlined all of my decisions here & mentioned relevant `skills` when necessary. 
-->

## What I delegated

Chosen: Boilerplate & small one-off solutions(`account.model`, `getMonth` function, SERIAL sync migration).

<!-- OWNER:
Made the decisions/wrote the code myself, only used ai as a reference, did not copy & paste outside of the aforementioned cases. When the solution is small enough and will likely never change, I think you can treat it as a black box and only check for a few use cases(unit-tests or by hand). Date functions are a good example - as long as they produce the expected output, no reason to write them from scratch. Same principle does not apply to business logic & architectural decisions in my opinion - they should be your responsibility. 
-->
