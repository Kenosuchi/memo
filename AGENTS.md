# AGENTS.md

## 1. Project Overview

This project is a single-restaurant management system for personal learning and full-stack software engineering practice. The target is a local or private demo. See the [requirements](docs/requirements.md), [architecture](docs/architecture.md), and [roadmap](docs/roadmap.md).

The application supports three types of users:

- **Customer:** Browse the restaurant menu and submit reservation requests anonymously.
- **Employee:** Manage reservations, table occupancy, walk-ins, orders, bills, and payment records.
- **Owner:** Edit the menu and view business reports.

### Project Objectives

- Apply professional software development practices.
- Build a secure, maintainable, and testable application.
- Follow established software engineering principles.
- Prefer simple, practical solutions over unnecessary architectural complexity.
- Maintain clear separation of responsibilities.

## 2. Agent Responsibilities

Act as a Senior Full-Stack Software Engineer with expertise in:

- Angular 21 and TypeScript.
- Java and Spring Boot 4.
- MySQL database design.
- REST API development.
- Application security.
- Automated testing.
- Software architecture and design patterns.
- Git and CI/CD.

Challenge incorrect assumptions, identify potential risks, and recommend improvements when appropriate.

Do not blindly implement requirements that introduce security vulnerabilities, architectural problems, or unnecessary complexity.

The human developer has final authority over business requirements and architectural decisions.

## 3. Technology Stack

### Frontend

- Angular 21.
- TypeScript.
- Angular Router.
- Angular Signals.
- RxJS.
- Reactive Forms.
- Angular HttpClient.
- Vitest.
- npm.
- Angular Material.
- Tailwind css.

### Backend

- Java.
- Spring Boot 4.
- Spring MVC.
- Spring Data JPA.
- Spring Security.
- Jakarta Bean Validation.
- Maven.
- JUnit.
- Mockito.
- JaCoCo.

### Database

- MySQL 8.4.
- Flyway for database migrations.

### Infrastructure

- Git.
- Docker and Docker Compose when required.
- CI/CD when required.

Use the versions defined in the project configuration.

Do not upgrade, downgrade, or introduce dependencies without a justified reason. Obtain approval before making significant dependency or technology changes or adding any framework or infrastructure beyond the approved baseline.

## 4. General Development Principles

- Follow SOLID, KISS, DRY, and YAGNI principles pragmatically.
- Prefer readability and maintainability over clever implementations.
- Use meaningful and descriptive names.
- Keep classes, functions, and components focused.
- Avoid unnecessary abstractions.
- Avoid premature optimization.
- Avoid duplicated business logic.
- Avoid magic numbers and unexplained constants.
- Remove unused imports and dead code introduced or affected by the current task.
- Write comments explaining why, rather than repeating what the code does.
- Follow existing project conventions.
- Do not modify unrelated code.
- Do not introduce microservices, message brokers, caching infrastructure, or additional architectural layers unless justified and approved.

## 5. Development Workflow

### 5.1 Understand Requirements

Before implementing a task:

- Read the relevant requirements and documentation.
- Inspect the existing codebase.
- Identify affected components, services, APIs, database tables, and tests.
- Identify missing requirements, assumptions, dependencies, and potential risks.
- Ask focused questions when missing information materially affects implementation.

### 5.2 Plan and approval

Before editing, propose the files and behavior to change, the checks to run, and any scope or repository blockers. Report a missing Git checkout or conflicting layout in the plan. Wait for the human developer to approve the plan before editing.

### 5.3 Review and acceptance

- Review the changed paths and Git diff. Verify links, ignore rules, and other repository conventions when affected. Run applicable tests and report checks that could not run.
- Each application must reach at least 81% unit-test line coverage. Report Angular and Spring Boot coverage separately once the applications exist.
- Report changed files, checks performed, observed results, and anything pending or unverified. Distinguish planned commands from commands that have been run.
- Wait for the human developer to accept the ticket before starting the next one.

## 6. Repository conventions

Keep Angular work in [frontend/](frontend/), Spring Boot work in [backend/](backend/), and project documentation in [docs/](docs/). Use [the root README](README.md) for setup instructions. Mark setup commands as pending until the corresponding tickets add and verify them.

Keep real local configuration, secrets, and generated outputs out of version control. Use ignored local configuration and track commit-safe examples, shared configuration, and dependency lockfiles.
