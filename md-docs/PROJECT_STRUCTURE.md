# Project structure

[Documentation index](README.md) | [Project README](../README.md)

## Application layout

The following is the source layout described in the original project README. It is not a complete repository inventory.

```text
src/
  auth/                       Login, refresh, logout, JWT access tokens
  sessions/                   Hashed refresh token sessions and rotation
  users/                      User lookup and password storage
  aggregation-records/        Aggregation records
  aggregation-type/           Metadata about aggregation record tables
  deviceMetadata/             Device metadata
  history/                    Device history data
  organisations/              Organisations and metadata such as table prefixes
  database/                   PostgreSQL/Kysely connection
  common/                     Guards, decorators, validation pipes, SQL identifier helpers
migrations/                   SQL migrations
scripts/                      Migration runner and admin seed
```

## Documentation layout

```text
README.md
DOCS/
  README.md
  GETTING_STARTED.md
  AUTHENTICATION.md
  API_REFERENCE.md
  AGGREGATION_SETUP.md
  PROJECT_STRUCTURE.md
  TESTING.md
  PRODUCTION.md
  TROUBLESHOOTING.md
  THIRD_PARTY_LICENSES.md
```

The root README serves as a short entry point. Detailed setup, implementation references, operational guidance and license information live in `DOCS/`.

For database scripts, see [Aggregation setup](AGGREGATION_SETUP.md). For API routes, see [API reference](API_REFERENCE.md).
