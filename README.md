## Project start

```
docker compose up --build
```

Navigate to http://localhost:3001/graphql

### Local(for development, database + nest only)

Use `env.local.example` as your `env`.

```
npm install
```

Remove containers and volumes from the default `docker-compose`, if present:
```
docker compose down -v
```

Set up the database:
```
docker compose -f docker-compose.local.yml up -d
npx prisma migrate deploy
```

Start the app:
```
npm run start:dev
```

Navigate to http://[::1]:3917/graphql

## Query results(no changes made to the initial data)

[Results](./query-results.json)
