# Memo

A single-restaurant application for learning full-stack engineering. The intended deployment is a local or private demo. The interface is in English, amounts are in Vietnamese đồng (VND), and business dates use Vietnam time (`Asia/Ho_Chi_Minh`).

## Repository layout

| Directory | Purpose |
| --- | --- |
| [`frontend/`](frontend/) | Angular 21 and TypeScript application for the public menu and reservation request form, employee workflows, and owner tools. |
| [`backend/`](backend/) | Spring Boot 4 REST API with MySQL persistence and Flyway migrations. |
| [`infra/`](infra/) | Docker Compose configuration for local MySQL. |
| [`docs/`](docs/) | Project requirements, architecture, and release roadmap. |

## Project documentation

- [Requirements](docs/requirements.md)
- [Architecture](docs/architecture.md)
- [API](docs/api.md)
- [Roadmap](docs/roadmap.md)

## Local setup

### Frontend

The frontend uses Node.js 24.23.0 and npm 11.21.3. From `frontend/`, run `npm ci`, then use `npm start` to serve the application at `http://localhost:4200`. The development server proxies `/api/status` to the backend at `127.0.0.1:8080`.

### MySQL

From the repository root, create a local environment file on first setup.

```sh
mkdir -p environment
cp infra/.env.example environment/.env
```

Set distinct local passwords in `environment/.env` before starting MySQL. Keep the file in shell assignment format so Docker Compose and the backend launch commands can both read it. The `environment/` directory is ignored by Git.

```sh
docker compose --env-file environment/.env -f infra/compose.yaml up -d --wait
```

MySQL publishes to `127.0.0.1:3307` by default. Set `MYSQL_PORT` in `environment/.env` to use another port. The named volume persists across restarts. The image creates the application database and non-root account on first initialization of that volume.

### Backend

Use Temurin Java 25.0.4+7. From `backend/`, run `./mvnw test` for tests or `./mvnw clean verify` to build the executable JAR and check coverage. The Maven Wrapper downloads Maven 3.9.12 on first use.

Start MySQL first. From `backend/`, run the following after building the JAR. The subshell exports the database settings for this launch only and removes the root password from the application environment.

```sh
(
  set -a
  . ../environment/.env
  set +a
  unset MYSQL_ROOT_PASSWORD
  java -jar target/memo-backend-0.0.1-SNAPSHOT.jar
)
```

Flyway applies migrations on backend startup. From another terminal, run `curl -i http://127.0.0.1:8080/api/status` to check database readiness. See the [API contract](docs/api.md) for the expected responses. Unit tests for both applications run independently of MySQL.

## Local checks and CI

The [pull-request workflow](.github/workflows/ci.yml) runs **Frontend checks** and **Backend checks** with the same runtimes and commands as local verification. Each job requires its own report with measured production lines and at least 81% unit-test line coverage.

From `frontend/`:

```sh
npm ci
npm run lint
npm run format:check
npm run build
npm test
```

`npm run test:coverage` is an alias for `npm test`.

From `backend/`:

```sh
./mvnw --batch-mode --no-transfer-progress clean verify
```

| Check | Report paths from the repository root | Workflow artifact |
| --- | --- | --- |
| Frontend checks | `frontend/coverage/restaurant/index.html` and `frontend/coverage/restaurant/lcov.info` | `frontend-coverage` |
| Backend checks | `backend/target/site/jacoco/index.html` and `backend/target/site/jacoco/jacoco.xml` | `backend-coverage` |
