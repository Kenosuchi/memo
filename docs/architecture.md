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

The frontend uses npm and Vitest. The backend uses Maven, JUnit, Mockito, and JaCoCo. Each application must reach at least 81% unit-test line coverage, measured separately. The frontend uses Node.js 24.23.0 and npm 11.21.3. Backend runtime versions and setup commands are pending initialization and verification.
