# Production readiness

[Documentation index](README.md) | [Project README](../README.md)

Complete and verify these checks before exposing the Data API publicly. The checklist records requirements from the original README, with additional implementation guidance; it does not assert that these controls are already in place.

## Security and access control

- [ ] Serve the API over HTTPS.
- [ ] Set a long, cryptographically random `JWT_ACCESS_SECRET` using secure secret storage.
- [ ] Set `AUTH_ALLOW_REGISTRATION=false`.
- [ ] Restrict CORS to approved origins.
- [ ] Apply rate limiting to `/auth/login` and ingestion endpoints.
- [ ] Implement and verify permissions, including organisation-level data isolation where applicable.
- [ ] Enforce appropriate request-size limits for JSON payloads.
- [ ] Replace local example credentials and keep secrets out of source control.

## Operational readiness

- [ ] Implement application observability and monitoring.
- [ ] Maintain appropriate audit logs without logging passwords, tokens or other secrets.
- [ ] Configure database backups and verify recovery procedures.
- [ ] Configure operational alerts.
- [ ] Review database migrations and provisioning scripts before applying changes to production.
- [ ] Run relevant automated tests and review coverage.

## Third-party software

- [ ] Review the [third-party license register](THIRD_PARTY_LICENSES.md).
- [ ] Verify exact installed versions and transitive dependency licenses using the release lockfile.
- [ ] Preserve required license texts, copyright notices and applicable NOTICE content in distributed releases.

Related guides: [Authentication](AUTHENTICATION.md), [Testing](TESTING.md), and [Getting started](GETTING_STARTED.md).
