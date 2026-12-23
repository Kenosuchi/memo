# Restaurant Management System — Release 0 plan

The MVP, architecture, and roadmap are approved. Release 0 prepares a reproducible monorepo so Release 1 can add authentication on a verified foundation. This is the Release 0 backlog for approval. The implementation prompts begin with inspection and planning. Apply them one ticket at a time.

## Scope and release acceptance

- **Business scope.** A small local foundation screen that reports whether the frontend can reach a backend with a working database connection. The screen has no restaurant workflow.
- **Technical scope.** Angular and Spring Boot projects, MySQL and Flyway, local configuration, independent unit-test coverage gates, pull-request CI, and lightweight project documentation.
- **Dependencies.** The approved architecture, a target Git repository for Codex, and a development environment with Node, Java, and Docker Compose. A GitHub-hosted run is required to verify the workflow before closing the release.
- **Out of scope.** Authentication and account provisioning, menus, bookings, tables, orders, bills, dashboard, cloud deployment, and production infrastructure.

Release 0 is accepted when a fresh checkout follows the README to start the stack, the browser shows database readiness, an empty MySQL database records the initial Flyway migration, restarting preserves the database volume and migration history, and both projects build and achieve at least **81% unit-test line coverage** in a GitHub Actions run for the release candidate.

## Version and setup decisions

| Component | Release 0 baseline |
|---|---|
| Angular | Angular 21.2 with compatible Angular CLI, Material, and CDK 21 packages. Use TypeScript 5.9 and RxJS 7 within Angular’s documented ranges. Verify exact package versions and peer dependencies in R0-02 and commit the npm lockfile. |
| Node | Node.js 24.23.0 LTS is the reference runtime. Record it in a repository version file and use the same version in CI. |
| Spring Boot and Java | Spring Boot 4.2.0 and Eclipse Temurin Java 25. Use the Maven Wrapper and Spring Boot dependency management. Record the exact Maven distribution and verify Java 25 support in R0-03. |
| MySQL | Use the official `mysql:8.4.13.1` image for local development. Pin the tag and verify the running server version. |
| Tests | Use the Angular CLI’s Vitest integration and V8 coverage. Use Spring Boot’s JUnit and Mockito setup and a released JaCoCo version with Java 25 support. JaCoCo 0.8.14 introduced official Java 25 support. Verify the exact plugin pin in R0-03. |

The setup defaults are Angular on port `4200`, Spring Boot on `8080`, and MySQL published to loopback on host port `3307` to avoid a typical conflict with existing MySQL instances. Keep the database port configurable and route frontend development API calls through the Angular proxy. R0-04 uses one local, non-root application database account for Flyway and runtime access. R0-03 and R0-04 add one technical endpoint, `GET /api/status`. It returns a small JSON status with HTTP 200 when ready and HTTP 503 when the database is unavailable after startup. The endpoint supplies no infrastructure details.

Official references for the version baseline and tooling are listed below.

- [Angular 21 version compatibility](https://v21.angular.dev/reference/versions) · [Angular code coverage](https://angular.dev/guide/testing/code-coverage)
- [Node.js 24.23.0 release](https://nodejs.org/en/blog/release/v24.23.0) · [Spring Boot system requirements](https://docs.spring.io/spring-boot/system-requirements.html) · [Temurin 25 releases](https://github.com/adoptium/temurin25-binaries/releases)
- [MySQL official image](https://hub.docker.com/_/mysql) · [MySQL 8.4.13.1 release notes](https://dev.mysql.com/doc/relnotes/mysql/8.4/en/news-8-4-13-1.html) · [Spring Boot Flyway integration](https://docs.spring.io/spring-boot/how-to/data-initialization.html)
- [JaCoCo Java support](https://www.jacoco.org/jacoco/trunk/doc/changes.html) · [JaCoCo coverage check](https://www.jacoco.org/jacoco/trunk/doc/check-mojo.html)

## Epics and ticket order

| Epic | Ticket | Objective | Dependencies |
|---|---|---|---|
| Project conventions and documentation | **R0-01 · Establish repository conventions** | Give the developer and Codex one place to find approved scope and working rules. | Release 0 plan approval |
| Application foundations | **R0-02 · Scaffold the Angular app** | Create a navigable frontend shell with verified build and test tooling. | R0-01 |
| Application foundations | **R0-03 · Scaffold the Spring Boot app** | Create a runnable backend with isolated tests and JaCoCo reporting. | R0-01 |
| Local environment and integration | **R0-04 · Connect MySQL, Flyway, and the frontend** | Verify the three components together using a minimal readiness contract. | R0-02, R0-03 |
| Verification and handoff | **R0-05 · Enforce builds and coverage in CI** | Make either frontend or backend failure block the corresponding verification check. | R0-04 |
| Verification and handoff | **R0-06 · Verify a fresh setup and close the release** | Reproduce local and hosted results and document the evidence. | R0-05 |

Complete the tickets in the order shown. Each ticket begins in plan mode. You approve Codex’s implementation plan before changes and accept the ticket after reviewing the evidence.

## R0-01 · Establish repository conventions

**Scope.** Write the root README and AGENTS.md, establish the monorepo layout and ignore rules, and record the approved business and architectural baseline. Keep installation commands provisional until verified by later tickets.

**Acceptance criteria**

- The README describes the intended `frontend/` and `backend/` layout and links to `docs/requirements.md`, `docs/architecture.md`, and `docs/roadmap.md`.
- Requirements capture the three roles, the 90-minute reservation, staff-managed occupancy, one open order per table, one bill and one manual payment, the two dashboard metrics, and agreed exclusions.
- The docs keep opening hours and exact walk-in availability rules open for R3, and late payment entry policy open for R5.
- AGENTS.md records the plan and review gates, evidence requirements, and the approval rule for additional frameworks or infrastructure. Real local configuration files and generated outputs are ignored. Commit-safe examples and lockfiles remain trackable.
- Git diff and Markdown links are reviewed. A missing Git checkout or conflicting existing repository layout is reported in the implementation plan.

### Codex prompt

~~~text
Plan R0-01 for a single-restaurant learning application. Inspect the current Git worktree, any AGENTS.md instructions, and existing docs. Propose the exact file changes and verification. Wait for my approval before editing.

After approval, establish a monorepo intended for frontend/ (Angular 21) and backend/ (Spring Boot 4, MySQL 8.4). Add a root README, AGENTS.md, appropriate ignore rules, and short requirements, architecture, and roadmap docs. Preserve existing work. Document the approved scope: English, VND, Vietnam time zone, local/private demo, anonymous menu and reservation requests, employee approval and table assignment for 90 minutes, walk-ins, one open order per table, immutable bill, full payment recorded by cash or transfer, and owner menu editing plus reporting. The dashboard counts billed orders by bill date and revenue by payment date. Document separate staff and owner permissions, preconfigured tables and accounts, and deferred public launch, inventory, online payments, delivery, customer self-service, and management screens for tables or accounts. Keep exact opening hours, walk-in timing, and late payment entry open for their releases. Record the release order: initialization, authentication, menu, tables and reservations, orders, billing, dashboard, final review and deployment. Each app will require at least 81% unit-test line coverage. Keep project setup commands marked pending until they exist.

This ticket covers documentation and repository conventions. Application scaffolding, CI, and database scripts belong to later tickets. Verify the paths, links, ignore rules, and diff. Report changed files, observed results, and anything pending. Wait for my acceptance before moving on.
~~~

## R0-02 · Scaffold the Angular app

**Scope.** Add Angular CLI, Angular Material, SCSS, routing, Vitest with V8 reporting, ESLint, and Prettier. Build a plain, responsive shell and a fallback route. The database status UI comes in R0-04.

**Acceptance criteria**

- A clean `npm ci` in `frontend/` succeeds with the pinned Node version. The package manifest and npm lockfile are tracked.
- The root route and fallback route render. Isolated tests exercise the shell’s navigation and fallback behavior.
- Build, unit tests with coverage, lint, and formatting checks run through documented npm scripts. The coverage report includes application TypeScript even when a production source file has no matching test.
- No later-release feature or third-party state library enters the dependency tree through discretionary setup.

### Codex prompt

~~~text
Plan R0-02 for the Angular frontend of a restaurant management monorepo. Read AGENTS.md and existing files, inspect tooling, and verify exact dependency compatibility against official Angular 21 and package release documentation. Identify the requested versions, files, and verification commands in your plan. Wait for my approval before editing.

After approval, scaffold frontend/ with Angular 21.2, compatible CLI, Angular Material and CDK 21, TypeScript 5.9, RxJS 7, Node.js 24.23.0, standalone components, SCSS, and Angular Router. Use the Angular CLI Vitest integration with V8 reporting plus ESLint and Prettier. Add a small responsive foundation shell and a fallback route. Write focused route or component behavior tests. Include the package lockfile in the proposed changes and define consistent npm commands for serving, building, linting, format checking, and one-shot tests with coverage. The line report must include production application TypeScript, including untested files. Keep Tailwind, feature screens, authentication and backend integration outside this ticket.

Verify npm ci, the production build, lint, formatting, and the one-shot unit-test run from frontend/. Report exact versions, commands and results, line coverage, and blockers. Wait for acceptance before moving on.
~~~

## R0-03 · Scaffold the Spring Boot app

**Scope.** Add the Maven Wrapper, Spring MVC, JUnit, Mockito support, and JaCoCo. Implement the minimal status route with a ready response for the web scaffold. R0-04 adds the database probe and unavailable response. Authentication and business schemas come in later releases.

**Acceptance criteria**

- The wrapper builds with Temurin Java 25 and a supported Maven version. The Spring Boot application starts locally.
- A dependency-free startup check can call `GET /api/status` and receive HTTP 200 with a minimal JSON status. Keep the app available on loopback by default for local development.
- An isolated test verifies the status contract. The JaCoCo unit-test report includes production classes at bundle level. Packaging and the test run succeed without MySQL.
- JUnit and Mockito versions come from Spring Boot dependency management where available.

### Codex prompt

~~~text
Plan R0-03 for the Spring Boot backend in a restaurant management monorepo. Read AGENTS.md and repository docs. Verify Spring Boot 4.2.0, Java 25, the Maven Wrapper distribution, and the selected stable JaCoCo plugin against official documentation. State the file changes and verification plan. Wait for my approval before editing.

After approval, add backend/ using Temurin Java 25, the Maven Wrapper, Spring Boot 4.2.0, Spring MVC, and Spring Boot’s JUnit and Mockito support. Use the Spring Boot parent to manage dependency versions. Record the exact wrapper version. Add one technical GET /api/status endpoint with a small HTTP 200 JSON ready response, plus an isolated test covering the response contract. Configure JaCoCo unit-test reporting for all production classes. Use loopback defaults for local serving. Leave MySQL and Flyway to R0-04, and leave sign-in, account provisioning, and business features to later releases.

Run the wrapper’s build and test verification. Start the backend and check the route using an HTTP client. Report exact versions, package and test results, the observed HTTP response, and the JaCoCo report path. Wait for acceptance before moving on.
~~~

## R0-04 · Connect MySQL, Flyway, and the frontend

**Scope.** Add Compose-managed MySQL and externalized datasource configuration. Use Flyway as the schema owner. Wire the Angular shell to the status endpoint through the development proxy.

**Acceptance criteria**

- A fresh Compose project starts `mysql:8.4.13.1`, uses a named volume, binds the configurable host port to loopback, and passes a database health check. A tracked example documents environment variables. Developers supply local values outside Git.
- Spring Boot uses a non-root account, starts against the new database, and applies one ordinary versioned Flyway migration without creating business tables. Migration history persists on restart. Hibernate schema creation is disabled.
- The endpoint returns 200 and ready while it can query MySQL. A database connection failure after startup returns 503 and unavailable, with a generic public response.
- Document the endpoint and example responses in `docs/api.md`. The Angular shell shows checking, ready, and unavailable states using a relative `/api/status` URL. Isolated tests cover those states and both backend outcomes. Unit tests run without a live database.

### Codex prompt

~~~text
Plan R0-04 to verify Angular 21, Spring Boot 4, and MySQL 8.4 together. Inspect AGENTS.md and the R0-02/R0-03 setup. State how you will use an isolated Compose project to verify from an empty database while preserving existing volumes. Wait for my approval before editing.

After approval, add Docker Compose for mysql:8.4.13.1 with a named volume, health check, and configurable loopback-only host port defaulting to 3307. Use an untracked local environment file and a tracked example with variable names or placeholders. Explain how the host-run backend receives configuration. Use a non-root local database account, add the Spring Boot JPA, Connector/J and Flyway integration appropriate to the pinned Boot version, and disable Hibernate schema creation. Add a harmless versioned first migration, such as SELECT 1, to prove migration history without defining business tables. Keep Flyway clean disabled.

Extend GET /api/status with a lightweight database query. Return a minimal ready response with 200, or an unavailable response with 503 for a database connection failure after startup. Keep database details out of responses. Add isolated success and failure tests for the backend. Route Angular’s relative /api/status request through its development proxy and test the checking, ready, and unavailable states. Keep unit tests independent of Docker or a live database and document both status responses in docs/api.md.

Verify the pinned MySQL version, successful Flyway history on an empty database, persistence after restart, direct and proxied HTTP responses, application builds, and both unit-test suites. Use an isolated environment for any unavailable-database check. Report command results and redact credentials. Wait for acceptance before moving on.
~~~

## R0-05 · Enforce builds and coverage in CI

**Scope.** Add a GitHub Actions workflow with separate frontend and backend checks. Make the same coverage gates available locally. Unit tests run without service containers.

**Acceptance criteria**

- The frontend job installs from the npm lockfile and runs lint, formatting, build, and unit tests with a failing line threshold below 81%. The backend job uses Java 25 and the Maven Wrapper and fails below a JaCoCo bundle `LINE` `COVEREDRATIO` of `0.81`.
- Both jobs use the same pinned runtimes documented for local development. Reports are independent and available for review. Empty or missing coverage reports cannot count as a successful run.
- Confirm that each gate can fail by temporarily setting a threshold above observed coverage in a disposable copy, or by briefly introducing an uncovered executable path if coverage is 100%. Keep only the intended 81% thresholds in the worktree.
- Local command results are captured. Hosted success is recorded only from an actual GitHub Actions run, with final verification in R0-06.

### Codex prompt

~~~text
Plan R0-05 for GitHub Actions and local coverage enforcement. Read AGENTS.md and inspect the frontend Angular/Vitest schema, test scripts, backend Maven/JaCoCo setup, Node version and Java version. Identify the exact CI commands, report paths and separate check names. Wait for my approval before editing.

After approval, create one workflow for pull requests with separate frontend and backend jobs and minimal workflow permissions. Use the repository’s pinned Node version and Temurin 25. Use npm ci, the existing lint and format commands, the production Angular build, and one-shot Vitest coverage. Enforce at least 81% project-wide unit-test line coverage in the Angular 21 supported builder or Vitest config. Use the Maven Wrapper to run verification and enforce a JaCoCo BUNDLE/LINE/COVEREDRATIO minimum of 0.81. Keep the reports separate, publish available reports for review, and ensure missing or empty reports fail verification. Include production sources, including uncovered ones. Unit tests must run independently of MySQL. Use existing project scripts and keep local and CI commands aligned.

Run the local equivalents and verify that each threshold rejects an under-covered run in a disposable copy. Restore the intended configuration and rerun normally. If a GitHub run already exists and is accessible, report its URL and SHA. Leave hosted verification pending without a real run. Do not publish anything or modify repository settings without my instruction. Wait for acceptance before moving on.
~~~

## R0-06 · Verify a fresh setup and close the release

**Scope.** Reproduce the full Release 0 setup from a clean checkout and confirm the hosted checks for the same candidate commit. Update the README to match observed behavior.

**Acceptance criteria**

- Another checkout of the candidate commit can follow the README without relying on pre-existing dependencies, an existing database volume, or credentials in Git.
- The ready and unavailable shell states and the full browser-to-MySQL path are verified, including Flyway migration history and restart persistence. The README records setup, verification commands, and common startup failures.
- The CI run for the candidate commit passes both independent checks and exposes both line coverage results.
- The release evidence includes the candidate SHA, commands and results, GitHub run URL, and any remaining limitations. You review and approve closure.

### Codex prompt

~~~text
Plan R0-06, the final verification ticket for Restaurant Management System Release 0. Read AGENTS.md, README, the frontend, the backend, the Compose and Flyway settings, and the GitHub Actions workflow. Identify the candidate commit, a disposable clean checkout and a uniquely named Compose project. List the evidence you will collect. Wait for my approval before verification changes or fixes.

After approval, follow the README in the clean checkout using documented versions and fresh local configuration. Verify Flyway migration history in an empty MySQL database, browser readiness through the Angular proxy, the unavailable state in the isolated setup, and persistence after restart. Run documented application builds, lint and format checks, and both independent 81% unit-test line-coverage gates. Fix verified setup or documentation issues within Release 0 and repeat affected checks. If you make fixes, collect final evidence against the updated candidate commit. Do not add Release 1 functionality.

Review the GitHub Actions run for the same candidate SHA and capture both coverage results and the run URL. If repository access or a matching workflow run is missing, report that specific evidence as pending. Do not push, open a PR or change repository settings without my instruction. Report the commit SHA, commands, results, coverage percentages, and decision on each acceptance criterion. Wait for my approval to close Release 0.
~~~

## Definition of Done

A ticket is done when you approve the plan, the change meets its acceptance criteria, Codex reports verification with reproducible commands, and you review the result. Keep changes scoped to the ticket and document any unverified criterion explicitly.

Release 0 is done when all six tickets are accepted, a fresh local run and a matching GitHub Actions run verify the foundation, both unit-test line coverage gates pass independently, and you approve the release. Release 1 starts in a separate planning phase.
