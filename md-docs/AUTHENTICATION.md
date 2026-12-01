# Authentication

[Documentation index](README.md) | [Project README](../README.md)

The Data API uses JWT access tokens and rotating opaque refresh tokens. Refresh tokens are stored as hashes in PostgreSQL.

The examples assume a locally running API at `http://localhost:3500/api/v1` and a seeded development admin account. See [Getting started](GETTING_STARTED.md).

The `curl` examples use Bash-compatible syntax. Substitute your own local credentials and tokens; never commit real credentials or tokens to the repository.

## 1. Login

```bash
curl -s -X POST http://localhost:3500/api/v1/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"admin@thaniumnine.com","password":"api-password"}'
```

Use the returned access token to authenticate requests to protected endpoints.

```http
Authorization: Bearer <access_token>
```

## 2. Access the current user

```bash
curl -s http://localhost:3500/api/v1/auth/me \
  -H 'authorization: Bearer <access_token>'
```

## 3. Refresh access

```bash
curl -s -X POST http://localhost:3500/api/v1/auth/refresh \
  -H 'content-type: application/json' \
  -d '{"refresh_token":"<refresh_token>"}'
```

Refresh tokens rotate. When the refresh succeeds, replace the previous refresh token with the newly returned one.

## 4. Logout

Logout revokes the current session:

```bash
curl -s -X POST http://localhost:3500/api/v1/auth/logout \
  -H 'authorization: Bearer <access_token>'
```

Do not assume an already-issued access token is immediately invalidated by logout unless confirmed by the implementation.

## Registration

`POST /api/v1/auth/register` is intended for development and is controlled by `AUTH_ALLOW_REGISTRATION`. Set `AUTH_ALLOW_REGISTRATION=false` in production.

See [API reference](API_REFERENCE.md) for the endpoint catalogue and [Production readiness](PRODUCTION.md) for authentication security requirements.
