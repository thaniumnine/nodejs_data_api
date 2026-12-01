# Thaniumnine Data API starter

A NestJS and TypeScript starter API for PostgreSQL data access, with JWT authentication, device metadata, historical device data, aggregation records, and FDD and task scheduling endpoints.

[Published project documentation](https://thaniumnine.github.io/nodejs_data_api/)

## Technology stack

- Node.js 24+
- NestJS 11 with the Fastify adapter
- PostgreSQL 18 with Kysely and node-postgres
- JWT access tokens and rotating opaque refresh tokens stored as hashes in PostgreSQL
- Zod request validation

## Quick start Linux/macOS

Install dependencies and create a local environment file:

```bash
cp .env.example .env
npm install
```

For fresh database setup, and admin seeding, follow the [Getting started guide](md-docs/GETTING_STARTED.md). Ensure your local PostgreSQL instance is configured before running database commands.

Start the development server:

```bash
npm run start:dev
```

The API is available at `http://localhost:3500/api/v1`.

## Documentation

| Guide | Description |
| --- | --- |
| [Documentation index](md-docs/README.md) | All developer and operational guides. |
| [Getting started](md-docs/GETTING_STARTED.md) | Environment configuration, fresh database setup, and admin seeding. |
| [Authentication](md-docs/AUTHENTICATION.md) | Login, access tokens, refresh, and logout. |
| [API reference](md-docs/API_REFERENCE.md) | Routes grouped by functionality. |
| [Aggregation setup](md-docs/AGGREGATION_SETUP.md) | Organisation provisioning, device types, and record tables. |
| [Project structure](md-docs/PROJECT_STRUCTURE.md) | Source modules, migrations, and scripts. |
| [Testing](md-docs/TESTING.md) | Integration tests, coverage, and learning resources. |
| [Production readiness](md-docs/PRODUCTION.md) | Security and operational checks before deployment. |
| [Troubleshooting](md-docs/TROUBLESHOOTING.md) | Known software issues and recovery steps. |
| [Third-party licenses](THIRD_PARTY_LICENSES.md) | Direct dependency license register and compliance obligations. |

Before deploying the API publicly, review the [production readiness checklist](md-docs/PRODUCTION.md).
