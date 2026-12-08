# Architecture

## Application layout

| Path | Technology and responsibility |
| --- | --- |
| [`frontend/`](../frontend/) | Angular 21 and TypeScript for anonymous customer flows, employee operations, and owner screens. Uses Angular Router, Signals, RxJS, Reactive Forms, and HttpClient. |
| [`backend/`](../backend/) | One Spring Boot 4 application exposing a REST API through Spring MVC. Spring Security enforces access, Jakarta Bean Validation validates requests, and Spring Data JPA handles persistence. |
| Database | MySQL 8.4 with Flyway migrations. |

The backend enforces distinct employee and owner permissions. Anonymous access covers public menu browsing and reservation request submission. The local or private demo uses preconfigured tables and preconfigured accounts for both roles.

The backend owns reservation, occupancy, order, billing, and payment rules. Persistent operations must maintain the one-open-order-per-table rule under concurrent requests and preserve the one-bill and one-payment constraints. Reporting uses the bill and payment dates defined in the [requirements](requirements.md).

## Tooling and quality

The frontend uses Node.js 24.23.0, npm 11.21.3, and Vitest. The Memo backend uses Temurin Java 25 and Spring Boot 4.2.0. Maven Wrapper 3.3.4 pins Maven 3.9.12. Spring Boot manages the backend's JUnit and Mockito versions. JaCoCo 0.8.16 reports coverage across all production classes. Each application must reach at least 81% unit-test line coverage, measured separately.

## Local integration

Docker Compose runs MySQL 8.4.13.1 with a named volume and publishes it to `127.0.0.1:3307` by default. The host-run backend uses the database-scoped non-root account configured in the local environment. Flyway owns schema changes and applies migrations at startup. V1 verifies the connection with `SELECT 1`. V2 creates `staff_account` with a unique canonical username, a database constraint on the `EMPLOYEE` and `OWNER` roles, and a BCrypt password hash. Hibernate schema generation and Flyway clean are disabled.

The opt-in local bootstrap uses JDBC to provision the two configured accounts atomically and preserves existing hashes for the same canonical usernames. See the [README](../README.md#local-staff-accounts) for provisioning commands.

Memo binds to `127.0.0.1:8080` by default. The Angular development server proxies the shell's relative status request to the backend. The [status endpoint](api.md) reports whether the running backend can query MySQL. See the [README](../README.md) for build and startup commands.
