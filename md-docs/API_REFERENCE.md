# API reference

[Documentation index](README.md) | [Project README](../README.md)

This catalogue groups the endpoints listed in the existing project README. Refer to the project's Postman requests for example payloads and query parameters. The Postman collection and controllers were not supplied with this documentation, so the routes have not been tested or verified against the implementation.

## Base URL and conventions

Local API base URL:

```text
http://localhost:3500/api/v1
```

Paths in the tables are shown relative to `/api/v1`. For protected endpoints, send the bearer token described in [Authentication](AUTHENTICATION.md). Parameters prefixed with `:` represent path values to substitute.

The FDD and organisation schedule-list routes were originally listed without `/api/v1`; confirm their effective global prefix in the application before calling them. Other routes have been converted to relative paths from the full paths supplied.

## Health and root

| Method | Relative path |
| --- | --- |
| GET | `/` |
| GET | `/health` |

## Authentication

| Method | Relative path | Notes |
| --- | --- | --- |
| POST | `/auth/register` | Development only; controlled by `AUTH_ALLOW_REGISTRATION`. |
| POST | `/auth/login` | Login. |
| POST | `/auth/refresh` | Refresh access. |
| POST | `/auth/logout` | Revoke the current session. |
| GET | `/auth/me` | Current user. |

See [Authentication](AUTHENTICATION.md) for example requests.

## Device metadata

| Method | Relative path |
| --- | --- |
| POST | `/device_metadata/data` |
| GET | `/device_metadata/data` |
| DELETE | `/device_metadata/data` |

The original DELETE path contained a double slash (`/api/v1//device_metadata/data`). This catalogue normalises it to a single slash; verify against the controller.

## Aggregation data

### Organisation, building, level and device type

| Method | Relative path |
| --- | --- |
| POST | `/organisations/:organisation/buildings/:building/levels/:level/devices/types/:deviceType/aggregations` |
| GET | `/organisations/:organisation/buildings/:building/levels/:level/devices/types/:deviceType/aggregations` |
| DELETE | `/organisations/:organisation/buildings/:building/levels/:level/devices/types/:deviceType/aggregations` |

### Aggregation records

| Method | Relative path |
| --- | --- |
| POST | `/aggregation/organisations/:organisation/device_types/:device_type/records` |
| GET | `/aggregation/organisations/:organisation/device_types/:device_type/records` |
| DELETE | `/aggregation/organisations/:organisation/device_types/:device_type/records` |

See [Aggregation setup](AGGREGATION_SETUP.md) for database provisioning.

## Device history

| Method | Relative path |
| --- | --- |
| POST | `/organisations/:organisation/buildings/:building/levels/:level/devices/history` |
| GET | `/organisations/:organisation/buildings/:building/levels/:level/devices/history` |
| GET | `/organisations/:organisation/buildings/:building/levels/:level/devices/:device_id/history` |
| DELETE | `/organisations/:organisation/buildings/:building/levels/:level/history` |

## Devices

| Method | Relative path |
| --- | --- |
| GET | `/buildings/:building/levels/:level/devices/` |

## FDD

### FDD history and assignments

| Method | Relative path |
| --- | --- |
| GET | `/organisations/:organisation/fdd` |
| POST | `/organisations/:organisation/buildings/:building/levels/:level/devices/:device_id/fdd` |
| GET | `/organisations/:organisation/fdd/:fdd_history_id/assignments` |
| POST | `/organisations/:organisation/fdd/:fdd_history_id/assignments` |

### Assignment comments

| Method | Relative path |
| --- | --- |
| GET | `/organisations/:organisation/fdd/assignments/:fdd_assignment_id/comments` |
| POST | `/organisations/:organisation/fdd/assignments/:fdd_assignment_id/comments` |

### Assignment schedule entries

| Method | Relative path |
| --- | --- |
| PATCH | `/organisations/:organisation/fdd/assignments/:fdd_assignment_id/schedule-entries/:entry_id` |

## Organisation scheduling

| Method | Relative path |
| --- | --- |
| GET | `/organisations/:organisation/schedule-entries?from=YYYY-MM-DD&to=YYYY-MM-DD` |

The example query includes the `from` and `to` date parameters. Confirm validation rules and date-boundary semantics in the implementation.

## Task scheduling

The original README provides the following concrete examples for organisation `simmtronic` and task `1`; the generic controller parameter names have not been confirmed.

| Method | Relative example path |
| --- | --- |
| GET | `/organisations/simmtronic/tasks/1/schedule-entries` |
| POST | `/organisations/simmtronic/tasks/1/schedule-entries` |
| PATCH | `/organisations/simmtronic/tasks/1/schedule-entries/:entry_id` |

## Verification before publishing

Compare the route catalogue with the controllers, any global route prefix, and Postman requests. Preserve intentionally different parameter names, route segments, and trailing slashes until confirmed by the implementation. Request schemas, response formats, and authorisation requirements are not specified in the original README and should be added from the code or API specification rather than inferred.
