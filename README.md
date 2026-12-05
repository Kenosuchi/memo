# Restaurant Management System

A single-restaurant application for learning full-stack engineering. The intended deployment is a local or private demo. The interface is in English, amounts are in Vietnamese đồng (VND), and business dates use Vietnam time (`Asia/Ho_Chi_Minh`).

## Repository layout

| Directory | Purpose |
| --- | --- |
| [`frontend/`](frontend/) | Angular 21 and TypeScript application for the public menu and reservation request form, employee workflows, and owner tools. |
| [`backend/`](backend/) | Spring Boot 4 REST API backed by MySQL 8.4. |
| [`docs/`](docs/) | Project requirements, architecture, and release roadmap. |

## Project documentation

- [Requirements](docs/requirements.md)
- [Architecture](docs/architecture.md)
- [Roadmap](docs/roadmap.md)

## Local setup

The frontend uses Node.js 24.23.0 and npm 11.21.3. From `frontend/`, run `npm ci`, then use `npm start` to serve the application. Run `npm run build`, `npm run lint`, `npm run format:check`, and `npm run test:coverage` for verification. Backend and database setup commands are pending.
