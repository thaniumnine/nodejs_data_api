# Troubleshooting

[Documentation index](README.md) | [Project README](../README.md)

## pgAdmin 4 opens with a blank or white screen

### Symptom

The pgAdmin 4 window opens but remains completely blank.

### Possible workaround

The original project README records a workaround involving the local pgAdmin settings database, `pgadmin4.db`.

1. Fully close pgAdmin.
2. Locate `pgadmin4.db` in the pgAdmin application storage folder. The location depends on the operating system and installation.
3. Back up the file, then rename it rather than deleting it permanently.
4. Reopen pgAdmin and re-enter connection information if necessary.

> [!WARNING]
> This may reset local pgAdmin settings, registered servers, and saved connection details. It is not a PostgreSQL database repair procedure. Do not delete PostgreSQL server data files. Keep a backup of the pgAdmin settings file until the workaround has been verified.

Reference: [Stack Overflow: pgAdmin 4 window is completely blank](https://stackoverflow.com/questions/62426245/pgadmin-4-window-is-completely-blank). This is a community-reported workaround, not a verified fix for every pgAdmin version.
