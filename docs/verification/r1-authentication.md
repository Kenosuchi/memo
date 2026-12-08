# Release 1 authentication verification

Date: 2026-12-08 (UTC). Release acceptance remains pending.

Application candidate: `76ae20591096a73d7fc6fcfd4b4eebfdbf23dc73`
on `release/rel-v1`. Browser, migration, unit, and security integration results
below all used this candidate. No application code or dependencies were changed
during R1-05. The documentation updates recording these results are subsequent
working-tree changes, not part of that application commit.

## Environment and isolation

- Temurin Java 25.0.4+7, Maven Wrapper 3.9.12, Node 24.23.0, npm 11.21.3.
- MySQL image `mysql:8.4.13.1`; Compose projects `memo-r105-fresh` and
  `memo-r105-upgrade`, each with its own database, volume, and dummy credentials.
- Disposable MySQL ports 13307/13308; backend ports 18080/18081; Angular port
  14200. A temporary proxy configuration changed only the backend target to
  `http://127.0.0.1:18080` and retained the candidate's `/api/**` matching.
- Playwright 1.65.2 and Chromium 159.0.8154.6 installed under
  `/tmp/memo-r105-76ae205`; no browser dependency was added to the repository.
- Existing local environment files, services, and databases were not modified.
  Dummy environment files followed the README's shell sourcing/export procedure.
- After verification, both disposable Compose projects and volumes were removed,
  the test application processes were stopped, and dummy credential fixtures and
  comparison digests were deleted. Redacted browser summaries remain under the
  temporary harness root; temporary commands below require recreated fixtures
  before they can be rerun.

## Migration and provisioning results

| Environment | Initial state | Result |
| --- | --- | --- |
| Fresh | Empty database | V1 and V2 applied successfully; one EMPLOYEE and one OWNER |
| R0 upgrade | Original V1 applied through Flyway with target=1; no staff table | V2 applied successfully; one EMPLOYEE and one OWNER |

The R0 exercise used the original, unchanged `V1__verify_database.sql` from
R0 revision `82e9426` through the candidate's Flyway runtime, rather than
manually fabricating Flyway history or running the historical application binary.
Before upgrade, V1 was successful with checksum `78787420`, and
`staff_account` was absent. The target override was removed for the V2 launch.

Both environments ended with exactly two accounts and successful V1/V2 history.
BCrypt format was checked internally. Repeating fresh provisioning preserved
accounts and hashes; final internal digest comparisons in both environments
also confirmed no changes during subsequent verification. Normal startup used
bootstrap disabled. Passwords, hashes, and comparison digests were not printed.

## Browser and readiness results

The real Angular application, browser cookie jar, Spring Security filters, and
disposable MySQL database were used. No HTTP response mocks or valid-token
injection helpers were used for successful browser sign-in/sign-out.

| Case | Observed result |
| --- | --- |
| Guest home/session/CSRF | Ready UI; session 401; CSRF 204 |
| Anonymous protected visit | Redirected to sign-in |
| Invalid password | Generic 401 and visible rejection feedback |
| Both valid roles | Login 204, role-specific workspace, server-provided identity |
| Refresh for both roles | Identity/workspace restored |
| Both wrong-role navigations | Forbidden view |
| Missing/invalid CSRF on login/logout | 403 for all four combinations |
| Logout and another sign-in | Logout 204; anonymous session 401; refreshed CSRF; subsequent login successful |
| Backend outage during sign-out | Warning and retained identity; after restart, session-check 401 cleared identity |
| Idle expiry | One-minute test timeout, 90 seconds without session requests; next check 401, protected visit redirected to sign-in, subsequent login succeeded |
| Readiness database outage/recovery | Direct and proxied 200/ready, then 503/unavailable, then 200/ready |

Successful login requests were observed in CSRF GET → login POST → CSRF GET →
session GET order. Successful Angular auth POSTs carried a header matching the
browser's CSRF cookie. Only match booleans and status metadata were retained.
The normal walkthrough passed 16 named checks; the backend-outage walkthrough
passed 11 checks including repeated setup checks. The idle-expiry walkthrough
passed 11 checks, also including repeated setup checks. Idle time was split into
two 45-second intervals without API polling; the tracked 30-minute default was
not changed.

| Local HTTP cookie | Path | HttpOnly | SameSite | Secure |
| --- | --- | --- | --- | --- |
| JSESSIONID | / | true | Lax | false |
| XSRF-TOKEN | / | false | Lax | false |

JavaScript could not read the session cookie. The packaged configuration retained
the 30-minute default and enabled session-cookie Secure under the `https` profile.
Actual HTTPS/TLS runtime behavior was not exercised.

One initial browser attempt reached the proxy immediately before backend startup
completed and received proxy 500 responses from connection refusal. Startup was
confirmed before retrying; the complete walkthrough then passed. No application
fix was needed.

## Commands and independent quality results

From `frontend/`, using the pinned Node/npm versions:

```sh
npm ci --offline --no-audit --no-fund
npm run lint
npm run format:check
npm run build
npm test
```

All passed. Vitest: 48 tests, 141/141 production lines covered (100%). Initial
production bundle: 445.42 kB, within the configured budget. Reports:
`frontend/coverage/restaurant/index.html` and `lcov.info`.

From `backend/`:

```sh
./mvnw --offline --batch-mode --no-transfer-progress clean verify
./mvnw --offline --batch-mode --no-transfer-progress test-compile failsafe:integration-test failsafe:verify
```

Both passed. Surefire: 15 tests, no failures/errors/skips. Unit JaCoCo:
90/93 production lines (96.77%). Failsafe: 3 HTTP integration cases, no
failures/errors/skips, also passed in the separate invocation. Failsafe's
explicit `-ea` argLine excludes its JVM from the unit JaCoCo measurement.

The HTTP integration suite verified allowed reads for each role, both wrong-role
403 directions, anonymous 401, default denial, and authorized writes with valid
CSRF versus missing/invalid CSRF. It used production authorization configuration,
isolated JDBC identities, and test-only handlers. Surefire also exercised the
session lifecycle, session-fixation protection, and readiness error response.

Reports: `backend/target/surefire-reports`, `backend/target/failsafe-reports`,
and `backend/target/site/jacoco`. Initial sandbox attempts blocked esbuild
subprocess validation and Tomcat socket creation; the same checks passed after
rerunning outside the sandbox.

Disposable orchestration and browser commands used the temporary harness root:

```sh
docker compose --project-name memo-r105-fresh --env-file /tmp/memo-r105-76ae205/fresh/environment/.env -f /tmp/memo-r105-76ae205/fresh/infra/compose.yaml up -d --wait
docker compose --project-name memo-r105-upgrade --env-file /tmp/memo-r105-76ae205/upgrade/environment/.env -f /tmp/memo-r105-76ae205/upgrade/infra/compose.yaml up -d --wait
bash /tmp/memo-r105-76ae205/launch.sh upgrade r0 18081
bash /tmp/memo-r105-76ae205/launch.sh upgrade bootstrap 18081
bash /tmp/memo-r105-76ae205/launch.sh fresh bootstrap 18080
bash /tmp/memo-r105-76ae205/launch.sh fresh normal 18080
npm start -- --host 127.0.0.1 --port 14200 --proxy-config /tmp/memo-r105-76ae205/proxy.conf.json
PLAYWRIGHT_BROWSERS_PATH=/tmp/memo-r105-76ae205/browsers node /tmp/memo-r105-76ae205/browser-flow.cjs normal
PLAYWRIGHT_BROWSERS_PATH=/tmp/memo-r105-76ae205/browsers node /tmp/memo-r105-76ae205/browser-flow.cjs network
bash /tmp/memo-r105-76ae205/launch.sh fresh expiry 18080
PLAYWRIGHT_BROWSERS_PATH=/tmp/memo-r105-76ae205/browsers node /tmp/memo-r105-76ae205/browser-flow.cjs expiry
```

These are execution records, not prerequisites for normal setup. The temporary
launcher sourced the selected database environment, optionally sourced the staff
bootstrap environment, unset the root password, and launched the candidate JAR.
The R0 mode added `--spring.flyway.target=1`; expiry mode added
`--server.servlet.session.timeout=1m`. The Angular command ran from `frontend/`;
backend launch modes ran separately with the preceding process stopped first.

## Hosted CI and remaining gaps

The GitHub connector queried workflow runs for this exact SHA with both
`pull_request` and `push` events. Both returned empty lists. The existing
[CI workflow](../../.github/workflows/ci.yml) triggers only on pull requests.

- Hosted CI run URL: unavailable; no matching run was found. Passing local
  frontend/backend checks are not a substitute for two passing hosted jobs.
- Actual HTTPS cookies/TLS remain unverified; only local HTTP and packaged HTTPS
  session-cookie configuration were checked.
- This ticket introduces no application fixes. Final Release 1 acceptance remains
  with the developer, including review of the hosted CI gap.
