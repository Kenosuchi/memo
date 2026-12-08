# Architecture

## Application layout

| Path | Technology and responsibility |
| --- | --- |
| [`frontend/`](../frontend/) | Angular 21 and TypeScript for anonymous customer flows, employee operations, and owner screens. Uses Angular Router, Signals, RxJS, Reactive Forms, and HttpClient. |
| [`backend/`](../backend/) | One Spring Boot 4 application exposing a REST API through Spring MVC. Spring Security enforces access, Jakarta Bean Validation validates requests, and Spring Data JPA handles persistence. |
| Database | MySQL 8.4 with Flyway migrations. |

The backend enforces distinct employee and owner permissions. Anonymous access covers public menu browsing and reservation request submission. The local or private demo uses preconfigured tables and preconfigured accounts for both roles.

## API authorization

The account loader maps persisted `EMPLOYEE` to `ROLE_EMPLOYEE` and `OWNER`
to `ROLE_OWNER`. The production security filter chain requires the corresponding
authority for each namespace. Each account receives its own role authority.

| API route | Required access |
| --- | --- |
| `GET /api/status`, `GET /api/auth/csrf` | Public |
| `POST /api/auth/login`, `POST /api/auth/logout` | Public with valid CSRF |
| `GET /api/auth/session` | Authenticated session |
| `/api/employee/**` | `ROLE_EMPLOYEE` |
| `/api/owner/**` | `ROLE_OWNER` |
| All unmatched routes | Denied |

CSRF validation also applies to unsafe requests within either role namespace.
Anonymous protected reads return `401`, and authenticated callers with the wrong
role receive `403`, using empty API error bodies. The [API contract](api.md#role-access)
describes the access matrix. Feature releases introduce the business handlers.

HTTP authorization tests use the production filter chain, isolated staff records
at the JDBC boundary, and handlers imported only into the test application.
Maven Failsafe reports these integration results separately from the unit-test
JaCoCo measurement. `clean verify` runs both suites.

The backend owns reservation, occupancy, order, billing, and payment rules. Persistent operations must maintain the one-open-order-per-table rule under concurrent requests and preserve the one-bill and one-payment constraints. Reporting uses the bill and payment dates defined in the [requirements](requirements.md).

## Tooling and quality

The Angular staff interface uses Material controls and Tailwind utilities for
layout and spacing. Tailwind runs through PostCSS from a separate CSS entry;
its Preflight reset is omitted so Material and existing global styles retain
base element styling.

The signal-backed auth service tracks unknown, anonymous, or authenticated
session state, the last confirmed server identity, operation progress, and
feedback. Identity stays in memory and is restored from the server on page load.
Concurrent restoration requests share an in-flight session check. Login and role
guards check the session before navigation, redirect expired sessions to login,
and keep service and permission failures distinct from expiry. The backend
remains responsible for enforcing permissions. The [API client protocol](api.md#angular-client-protocol)
describes authentication transitions and uncertain logout outcomes.

The frontend uses Node.js 24.23.0, npm 11.21.3, and Vitest. The Memo backend uses Temurin Java 25 and Spring Boot 4.2.0. Maven Wrapper 3.3.4 pins Maven 3.9.12. Spring Boot manages the backend's JUnit and Mockito versions. JaCoCo 0.8.16 reports coverage across all production classes. Each application must reach at least 81% unit-test line coverage, measured separately.

## Local integration

Docker Compose runs MySQL 8.4.13.1 with a named volume and publishes it to `127.0.0.1:3307` by default. The host-run backend uses the database-scoped non-root account configured in the local environment. Flyway owns schema changes and applies migrations at startup. V1 verifies the connection with `SELECT 1`. V2 creates `staff_account` with a unique canonical username, a database constraint on the `EMPLOYEE` and `OWNER` roles, and a BCrypt password hash. Hibernate schema generation and Flyway clean are disabled.

The opt-in local bootstrap uses JDBC to provision the two configured accounts atomically and preserves existing hashes for the same canonical usernames. See the [README](../README.md#local-staff-accounts) for provisioning commands.

Memo binds to `127.0.0.1:8080` by default. The Angular development server proxies the shell's relative status request to the backend. The [status endpoint](api.md) reports whether the running backend can query MySQL. See the [README](../README.md) for build and startup commands.
