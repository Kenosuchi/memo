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

Memo binds to `127.0.0.1:8080` by default. `GET /api/status` reports web availability. R0-04 will add database readiness to that contract. See the [README](../README.md) for build and startup commands.
