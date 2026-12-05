# Memo

A single-restaurant application for learning full-stack engineering. The intended deployment is a local or private demo. The interface is in English, amounts are in Vietnamese đồng (VND), and business dates use Vietnam time (`Asia/Ho_Chi_Minh`).

## Repository layout

| Directory | Purpose |
| --- | --- |
| [`frontend/`](frontend/) | Angular 21 and TypeScript application for the public menu and reservation request form, employee workflows, and owner tools. |
| [`backend/`](backend/) | Spring Boot 4 REST API. MySQL 8.4 integration is scheduled for R0-04. |
| [`docs/`](docs/) | Project requirements, architecture, and release roadmap. |

## Project documentation

- [Requirements](docs/requirements.md)
- [Architecture](docs/architecture.md)
- [Roadmap](docs/roadmap.md)

## Local setup

### Frontend

The frontend uses Node.js 24.23.0 and npm 11.21.3. From `frontend/`, run `npm ci`, then use `npm start` to serve the application. Run `npm run build`, `npm run lint`, `npm run format:check`, and `npm run test:coverage` for verification.

### Backend

Use Temurin Java 25. From `backend/`, run `./mvnw test` for tests or `./mvnw clean verify` to build the executable JAR and check coverage. The Maven Wrapper downloads Maven 3.9.12 on first use. The JaCoCo report is at `backend/target/site/jacoco/index.html` relative to the repository root.

```sh
java -jar target/memo-backend-0.0.1-SNAPSHOT.jar
```

From another terminal, run `curl -i http://127.0.0.1:8080/api/status`. The endpoint returns HTTP `200` with `{"status":"ready"}` when the web application is available. Database setup is pending R0-04.
