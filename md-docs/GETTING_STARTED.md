# Getting started

[Documentation index](README.md) | [Project README](../README.md)

## Prerequisites

- Node.js 24+ and npm.
- A running PostgreSQL 18 instance and a local database that the API can access.
- The repository checked out locally.

Run the commands below from the repository root.

## 1. Install dependencies and configure the environment

Linux/macOS:

```bash
cp .env.example .env
npm install
```

Windows Command Prompt:

```bat
copy .env.example .env
npm install
```

Edit `.env` to configure the PostgreSQL connection and application settings. For a fresh local setup, confirm that the database host is `127.0.0.1` and that the database name and credentials identify a disposable or intended local development database.

> [!WARNING]
> Do not run the following setup commands against production or a shared database unless explicitly authorised and following an approved migration procedure. Do not commit `.env` or real secrets.

## 2. Initialise a fresh database

The existing project bootstrap sequence is:

```bash
npm run db:migrate
npm run insert-new:organisation -- simmtronic SIM
npm run iterate:deviceType -- SIM
npm run create_new_aggregation_record_tables -- SIM
```

This example uses the organisation name `simmtronic` and prefix `SIM`.

The existing README lists `iterate:deviceType` in the fresh database setup but describes `create_new_aggregation_type_table` and `insert-new:deviceType` in the manual provisioning workflow. Confirm what the iterator initialises and whether any additional prerequisites are needed in `package.json` and the scripts before running this sequence. See [Aggregation setup](AGGREGATION_SETUP.md) for the manual workflow.

## 3. Seed the local admin account

The following email and password are **local development examples only**. Choose a strong unique password for any persistent or shared environment. Use the same credentials in the [authentication examples](AUTHENTICATION.md).

### Linux/macOS

Set the environment variables for the seed command:

```bash
ADMIN_EMAIL=admin@thaniumnine.com ADMIN_PASSWORD='api-password' npm run seed:admin
```

### Windows Command Prompt

```bat
set "ADMIN_EMAIL=admin@thaniumnine.com"
set "ADMIN_PASSWORD=api-password"
npm run seed:admin
```

### Windows PowerShell

```powershell
$env:ADMIN_EMAIL = 'admin@thaniumnine.com'
$env:ADMIN_PASSWORD = 'api-password'
npm run seed:admin
```

Avoid placing real production credentials in command history or source-controlled files.

## 4. Run integration tests (optional)

Before running tests, confirm that they target a dedicated test or disposable local database.

```bash
npm run test:all:cov
```

See [Testing](TESTING.md) for more information.

## 5. Start the development API

```bash
npm run start:dev
```

API base URL:

```text
http://localhost:3500/api/v1
```

Check the health endpoint:

```bash
curl http://localhost:3500/api/v1/health
```

Next: [Authentication](AUTHENTICATION.md) | [API reference](API_REFERENCE.md) | [Production readiness](PRODUCTION.md).
