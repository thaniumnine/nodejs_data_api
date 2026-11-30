# Open-source dependency license register

**Application:** Backend application  
**License evidence reviewed:** 26 November 2026

## 1. License overview

The 27 declared direct npm dependencies are associated with three permissive open-source licenses. These licenses generally allow commercial and proprietary use, modification and redistribution, subject to the relevant license and attribution conditions. None of the identified direct-package licenses requires disclosure of proprietary application source code merely because the application uses the package.

| **SPDX license** | **Production** | **Development** | **Total** |
| --- | --- | --- | --- |
| **MIT** | 9 | 14 | 23 |
| **Apache-2.0** | 2 | 1 | 3 |
| **BSD-2-Clause** | 1 | 0 | 1 |
| **Total** | 12 | 15 | 27 |

## 2. Production dependencies

Declared under `dependencies`; normally available to the application at runtime.

| **Package** | **Declared range** | **SPDX license** | **Typical purpose** | **Evidence** |
| --- | --- | --- | --- | --- |
| `@fastify/helmet` | `^13.0.2` | MIT | HTTP security headers | [Release license](https://github.com/fastify/fastify-helmet/blob/v13.0.2/LICENSE) |
| `@nestjs/common` | `^11.1.18` | MIT | Core framework utilities | [Release license](https://github.com/nestjs/nest/blob/v11.1.18/LICENSE) |
| `@nestjs/config` | `^4.0.0` | MIT | Configuration management | [Release license](https://github.com/nestjs/config/blob/4.0.0/LICENSE) |
| `@nestjs/core` | `^11.1.18` | MIT | Framework runtime | [Release license](https://github.com/nestjs/nest/blob/v11.1.18/LICENSE) |
| `@nestjs/jwt` | `^11.0.2` | MIT | JWT signing and verification | [Release license](https://github.com/nestjs/jwt/blob/11.0.2/LICENSE) |
| `@nestjs/platform-fastify` | `^11.1.18` | MIT | Fastify HTTP adapter | [Release license](https://github.com/nestjs/nest/blob/v11.1.18/LICENSE) |
| `dotenv` | `^16.4.7` | BSD-2-Clause | Environment variable loading | [Release license](https://github.com/motdotla/dotenv/blob/v16.4.7/LICENSE) |
| `kysely` | `^0.28.16` | MIT | Type-safe SQL query builder | [npm listing](https://www.npmjs.com/package/kysely?activeTab=dependencies) |
| `pg` | `^8.20.0` | MIT | PostgreSQL client | [npm listing](https://www.npmjs.com/package/pg?activeTab=dependencies) |
| `reflect-metadata` | `^0.2.2` | Apache-2.0 | Runtime metadata reflection | [npm listing](https://www.npmjs.com/package/reflect-metadata) |
| `rxjs` | `^7.8.1` | Apache-2.0 | Reactive programming | [Release license](https://github.com/ReactiveX/rxjs/blob/7.8.1/LICENSE.txt) |
| `zod` | `^4.3.6` | MIT | Schema and data validation | [npm listing](https://www.npmjs.com/package/zod) |

Evidence links: “Release license” refers to an upstream license at the declared range’s base release; “npm listing” or “Upstream project” gives project-level license evidence; verify the resolved version before release. See [Scope and verification](#4-scope-and-verification).

## 3. Development dependencies

Declared under `devDependencies`; typically used for building, testing, linting, formatting and type checking.

| **Package** | **Declared range** | **SPDX license** | **Typical purpose** | **Evidence** |
| --- | --- | --- | --- | --- |
| `@eslint/js` | `^9.0.0` | MIT | JavaScript lint configurations | [npm listing](https://www.npmjs.com/package/@eslint/js) |
| `@nestjs/cli` | `^11.0.0` | MIT | NestJS development/build CLI | [npm listing](https://www.npmjs.com/package/@nestjs/cli) |
| `@nestjs/schematics` | `^11.0.0` | MIT | Project and code scaffolding | [npm listing](https://www.npmjs.com/package/@nestjs/schematics) |
| `@nestjs/testing` | `^11.1.25` | MIT | Framework testing utilities | [Release license](https://github.com/nestjs/nest/blob/v11.1.25/LICENSE) |
| `@types/jest` | `^30.0.0` | MIT | Jest TypeScript declarations | [Upstream project](https://github.com/DefinitelyTyped/DefinitelyTyped) |
| `@types/node` | `^24.0.0` | MIT | Node.js TypeScript declarations | [npm listing](https://www.npmjs.com/package/@types/node) |
| `@types/pg` | `^8.11.0` | MIT | PostgreSQL client type declarations | [npm listing](https://www.npmjs.com/package/@types/pg) |
| `eslint` | `^9.0.0` | MIT | Static code analysis | [npm listing](https://www.npmjs.com/package/eslint) |
| `globals` | `^16.0.0` | MIT | Global identifier definitions | [npm listing](https://www.npmjs.com/package/globals) |
| `jest` | `^30.4.2` | MIT | JavaScript testing framework | [npm listing](https://www.npmjs.com/package/jest) |
| `prettier` | `^3.0.0` | MIT | Code formatting | [Release license](https://github.com/prettier/prettier/blob/3.0.0/LICENSE) |
| `ts-jest` | `^29.4.11` | MIT | Jest TypeScript transformer | [npm listing](https://www.npmjs.com/package/ts-jest) |
| `tsx` | `^4.20.0` | MIT | TypeScript execution tooling | [npm listing](https://www.npmjs.com/package/tsx) |
| `typescript` | `^5.8.0` | Apache-2.0 | TypeScript compiler and tooling | [npm listing](https://www.npmjs.com/package/typescript) |
| `typescript-eslint` | `^8.0.0` | MIT | TypeScript lint integration | [npm listing](https://www.npmjs.com/package/typescript-eslint) |

## 4. Scope and verification

**Version ranges.** The caret (`^`) entries are the declared ranges, not exact installed versions. For example, `^11.1.18` can resolve to compatible later 11.x releases. The actual installed versions and license files must be checked against the release lockfile (`package-lock.json`, if npm is used) and packaged artifacts.

**Evidence status.** The register uses upstream release license files where available and public package or project listings otherwise. Project-level evidence is indicative, not a version-specific audit of the installed package. License evidence was reviewed on 26 November 2026.

**Coverage.** The register covers all 27 listed direct dependencies. Transitive, optional and peer dependencies, bundled or generated third-party code, Node.js, database server software, operating-system packages and container base images are outside this inventory unless separately reviewed. Development classification does not prove a package is absent from a deployed or distributed artifact.

## 5. License terms and obligations

The following summaries describe the main license conditions. The original package license and notice files govern; use those files for actual redistribution.

### MIT License (MIT) | 23 packages

Commercial use, modification, distribution and sublicensing are permitted. Preserve the copyright and permission notices in every copy or substantial portion of the software. There is no express patent grant or obligation to publish proprietary application source code. The software is supplied without warranties, subject to applicable law.

[MIT license text (Open Source Initiative)](https://opensource.org/license/mit)

### Apache License 2.0 (Apache-2.0) | 3 packages

Commercial use, modification and distribution are permitted. When distributing the work or derivatives, provide the license, mark modified files prominently, retain relevant source-form notices, and include required NOTICE attributions for distributed derivatives where the upstream work supplies a NOTICE file. The license includes a limited contributor patent grant with a patent-litigation termination provision; it does not grant general trademark rights. No general source disclosure requirement applies.

[Apache License 2.0 (Apache Software Foundation)](https://www.apache.org/licenses/LICENSE-2.0)

### BSD 2-Clause License (BSD-2-Clause) | 1 package

Commercial use, modification and redistribution are permitted. Source redistributions must preserve the copyright, conditions and disclaimer; binary redistributions must reproduce them in accompanying documentation or other distribution materials. There is no general obligation to publish proprietary source code and no express patent grant.

[BSD 2-Clause license text (Open Source Initiative)](https://opensource.org/license/bsd-2-clause)

## 6. Practical compliance checklist

- [ ] **Resolve and record installed versions.** Use the committed lockfile and reproducible install for the release; collect both production and development dependency trees.

- [ ] **Review the full dependency graph.** Inspect license expressions, actual LICENSE/COPYING/NOTICE files, bundled code and any unknown, custom or copyleft licenses. Include generated output when it contains third-party code.

- [ ] **Prepare release notices.** Maintain a `THIRD-PARTY-NOTICES` file or equivalent with package names, resolved versions, actual copyright notices, required full license text and applicable NOTICE content. Preserve all applicable upstream notices, including the original Helmet attribution.

- [ ] **Check delivery and retain evidence.** For customer-delivered software, images, installers or source, ensure notices accompany the distributed components. For hosted-only use, redistribution conditions generally differ; retain required notices in copies and review any code sent to customers. Store the inventory and rerun checks when dependencies or release artifacts change.

Assessment: the identified direct-package licenses are compatible in principle with proprietary commercial software, provided their conditions are met. Final release compliance requires verification of actual installed and distributed components; this register is not a legal opinion or a complete third-party notice bundle.
