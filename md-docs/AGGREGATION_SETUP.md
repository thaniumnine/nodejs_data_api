# Aggregation and organisation setup

[Documentation index](README.md) | [Project README](../README.md)

Aggregation provisioning involves creating an organisation, creating its aggregation device-type table, registering device types and their columns, and generating aggregation record tables from those definitions.

Run commands from the repository root after configuring the database and applying migrations. See [Getting started](GETTING_STARTED.md) for fresh database bootstrap. Use the same organisation prefix consistently throughout provisioning.

> [!WARNING]
> These commands may create or change database structures. Check the target database and organisation prefix before running them. Confirm whether scripts are safe to rerun before repeating a provisioning step.

## Manual provisioning workflow

### 1. Create an organisation

Skip this step if the organisation already exists.

Script usage from the original README:

```text
node insert-new-organisation.js <orgName> <orgPrefix>
```

Example:

```bash
npm run insert-new:organisation -- simmtronic SIM
```

### 2. Create the organisation's aggregation device-type table

```bash
npm run create_new_aggregation_type_table -- SIM
```

The original README also gives the underlying usage `node create_new_aggregation_tables.ts <orgPrefix>` for this step. Verify the actual script path and invocation against `package.json`; use the npm script above in the meantime, provided it is defined.

### 3. Register an aggregation device type

Use the relevant Postman request or the `insert-new:deviceType` npm script to populate the device-type table with a device type and its column definitions.

Script usage from the original README:

```text
node insert-new-deviceType.js <orgPrefix> <deviceType> <deviceColumns>
```

Example (Bash-compatible shell):

```bash
npm run insert-new:deviceType -- SIM mts '[
  { "name": "illuminance_sensor", "type": "numeric" },
  { "name": "last_week_total_occupancy", "type": "numeric" },
  { "name": "motion_event", "type": "numeric" },
  { "name": "this_week_cumulative_occupancy", "type": "numeric" }
]'
```

The original example used lowercase `sim`, whereas other examples used `SIM`. This guide uses `SIM` throughout for clarity; verify the prefix case convention implemented by the scripts. JSON argument quoting may need adjusting on Windows.

### 4. Generate aggregation record tables

Once the aggregation device-type table contains its definitions, create the corresponding record tables:

```bash
npm run create_new_aggregation_record_tables -- SIM
```

The original README also refers to `create_new_aggregation_tables` and the script usage `node create_new_aggregation_tables.ts <orgPrefix>`. Check `package.json` to confirm the current npm script name; the command above is the one explicitly shown in the original examples.

The original README used `SIM2` in examples for steps 2 and 4. Substitute the prefix of the organisation you are actually provisioning.

## Fresh database bootstrap

The original fresh database instructions also include:

```bash
npm run iterate:deviceType -- SIM
```

See [Getting started](GETTING_STARTED.md) for the full bootstrap sequence. The role of this iterator in relation to the manual device-type registration steps should be verified against the implementation before treating the two approaches as interchangeable.

## Related documentation

- [API reference: aggregation endpoints](API_REFERENCE.md#aggregation-data)
- [Project structure](PROJECT_STRUCTURE.md)
- [Production readiness](PRODUCTION.md)
