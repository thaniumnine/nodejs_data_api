# Testing

[Documentation index](README.md) | [Project README](../README.md)

## Integration tests and coverage

Run the existing test and coverage command from the repository root:

```bash
npm run test:all:cov
```

Before running integration tests, verify the database configuration. Use a dedicated test or disposable local database, not production or a shared database. Refer to `package.json` and the test configuration for the exact test suites, required environment variables and coverage output location.

For initial database setup, see [Getting started](GETTING_STARTED.md).

## Testing resources

### NestJS and Jest

- [Official NestJS testing documentation](https://docs.nestjs.com/fundamentals/testing)
- [freeCodeCamp: NestJS unit and end-to-end testing guide](https://www.freecodecamp.org/news/nestjs-unit-testing-e2e-testing-guide/)
- [Writing unit tests for your NestJS REST API](https://mariusniemet20.medium.com/writing-unit-tests-for-your-nestjs-rest-api-baf4361132d3)
- [CircleCI: Getting started with NestJS and automatic testing](https://circleci.com/blog/getting-started-with-nestjs-and-automatic-testing/)
- [Unit testing with NestJS and Jest](https://medium.com/@jackallcock97/unit-testing-with-nestjs-and-jest-a-comprehensive-tutorial-464910f6c6ba)
- [Testing API services with NestJS: mocking versus a real database](https://blog.stackademic.com/testing-your-api-services-with-nestjs-mocking-vs-real-database-bbfe689ed745)

### Vitest migration references

- [Jest to Vitest in NestJS](https://blog.ablo.ai/jest-to-vitest-in-nestjs)
- [NestJS Vitest migration](https://zenn.dev/maronn/articles/nestjs-vitest-migrate?locale=en)

The Vitest articles are retained as learning resources; they do not imply that the project has migrated from Jest. External article links are carried over from the original README and have not been rechecked.
