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

Use Node.js 24.23.0, npm 11.21.3, Temurin Java 25.0.4+7, and Docker with the Compose plugin. Check the active versions with `node --version`, `npm --version`, `java -version`, and `docker compose version`. The Maven Wrapper downloads Maven 3.9.12 on first use. The first setup needs access to the npm registry, Maven Central, and Docker Hub.

### 1. Start MySQL

From the repository root, create a local environment file on first setup.

```sh
mkdir -p environment
cp infra/.env.example environment/.env
```

Replace both password placeholders with distinct local values before starting MySQL. Keep the file in shell assignment format so Docker Compose and the backend launch commands can both read it. The `environment/` directory is ignored by Git.

```sh
docker compose --env-file environment/.env -f infra/compose.yaml up -d --wait
```

Wait for MySQL to become healthy. The `mysql:8.4.13.1` container publishes to `127.0.0.1:3307` by default. Set `MYSQL_PORT` in `environment/.env` to use another host port. The image creates the application database and non-root account when it initializes the named volume. The volume persists across restarts.

### 2. Build and start the backend

In a separate terminal, run the following from `backend/`. The build creates the executable JAR and enforces the backend coverage gate. The subshell exports the database settings for this launch only and removes the root password from the application environment.

```sh
./mvnw --batch-mode --no-transfer-progress clean verify && (
  set -a
  . ../environment/.env
  set +a
  unset MYSQL_ROOT_PASSWORD
  java -jar target/memo-backend-0.0.1-SNAPSHOT.jar
)
```

Flyway applies migrations on startup. Leave the backend running on `127.0.0.1:8080`.

### 3. Start the frontend

In a separate terminal, run the following from `frontend/`.

```sh
npm ci
npm start
```

Open `http://localhost:4200`. The shell shows **Database: Ready** once its `/api/status` request succeeds through the Angular development proxy.

The **Staff sign-in** link opens `/login`. Use the locally provisioned employee
or owner account to reach `/employee` or `/owner`. These workspaces contain only
landing content in R1-04. Refreshing a protected page checks the server session;
the browser manages the session cookie. Use **Sign out** in the navigation bar
to end the session. Connection failures leave the last confirmed identity visible
and provide feedback rather than assuming sign-out succeeded.

The frontend uses Angular Material controls and Tailwind layout utilities. Its
development proxy forwards relative `/api/**` requests to the backend. R1-04
tests mock HTTP; real Angular-to-Spring cookie-flow verification is pending R1-05.

## Verify database readiness

Check the backend directly and through the Angular development proxy.

```sh
curl -i http://127.0.0.1:8080/api/status
curl -i http://localhost:4200/api/status
```

Both return HTTP `200` with `{"status":"ready"}` when MySQL is reachable. To check recovery in a disposable environment, leave both applications running and stop MySQL from the repository root.

```sh
docker compose --env-file environment/.env -f infra/compose.yaml stop mysql
```

Both endpoints return HTTP `503` with `{"status":"unavailable"}` after the backend fails its database query. Reload the browser to see **Database: Unavailable**. Start MySQL again with the same `up -d --wait` command, then reload to verify **Database: Ready**. See the [API contract](docs/api.md) for response details.

To confirm that migration history persists, run this command from the repository root before and after restarting MySQL. The same successful row for `V1__verify_database.sql` should appear both times.

```sh
docker compose --env-file environment/.env -f infra/compose.yaml exec -T mysql sh -c '
  MYSQL_PWD="$MYSQL_PASSWORD" mysql --protocol=TCP --host=127.0.0.1 \
    --user="$MYSQL_USER" --database="$MYSQL_DATABASE" \
    --execute="SELECT version, script, installed_on, success FROM flyway_schema_history ORDER BY installed_rank;"
'
```

## Troubleshooting startup

| Symptom | What to check |
| --- | --- |
| The direct `curl` command reports connection refused | Wait for the backend startup to finish and check its terminal for a startup error. Confirm MySQL is healthy before starting the backend. |
| MySQL reports access denied during backend startup | Launch the backend with the same `environment/.env` used by Compose. The MySQL image initializes credentials when it creates the volume. Editing the file later requires updating the corresponding account in MySQL. |
| A port is already in use | Check `4200` for Angular, `8080` for the backend, and `3307` for MySQL. For a MySQL port conflict, set a free `MYSQL_PORT` in `environment/.env` and restart Compose and the backend with that file. |
| Angular loads and the shell shows **Database: Unavailable** | Run both `curl` commands above. If the direct request returns `503`, check MySQL. If only the proxied request fails, check that `npm start` is serving Angular with the development proxy and that the backend is listening on `127.0.0.1:8080`. |

### Local staff accounts

Staff bootstrap defaults to disabled. To provision an employee and an owner for the local demo, copy the [staff bootstrap example](infra/.env.staff-bootstrap.example) from the repository root.

```sh
mkdir -p environment
cp infra/.env.staff-bootstrap.example environment/staff-bootstrap.env
```

In the ignored `environment/staff-bootstrap.env` file, set `MEMO_STAFF_BOOTSTRAP_ENABLED=true` and fill in all four credential settings. Use shell assignment syntax and quote credentials as needed to preserve their literal characters. Usernames are trimmed and lowercased. They must be distinct, contain 1–64 ASCII letters, digits, periods, underscores, or hyphens, and start with a letter or digit. Supply nonblank passwords of at most 72 UTF-8 bytes.

With MySQL running and the JAR built, run this from `backend/` for the provisioning launch.

```sh
(
  set -a
  . ../environment/.env
  . ../environment/staff-bootstrap.env
  set +a
  unset MYSQL_ROOT_PASSWORD
  java -jar target/memo-backend-0.0.1-SNAPSHOT.jar
)
```

Both accounts are provisioned in a single transaction. Reusing the same canonical usernames preserves the existing accounts and password hashes. Stop the provisioning launch and use the regular backend command for subsequent starts.

## Local checks and CI

Both unit-test suites run independently of MySQL. The [CI workflow](.github/workflows/ci.yml) runs **Frontend checks** and **Backend checks** on pull requests. Each job requires its own report with measured production lines and at least 81% unit-test line coverage.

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
