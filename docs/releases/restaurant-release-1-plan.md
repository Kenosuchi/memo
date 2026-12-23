# Restaurant Management System — Release 1 plan

## Objective and scope

Give employees and owners a working sign-in flow and enforce their separate permissions in the Spring Boot API. Employees reach a minimal employee workspace. Owners reach a minimal owner workspace. Guests retain access to the public shell and existing readiness check. Menu, reservation, order, billing, and dashboard features follow in their planned releases.

The approved architecture uses server-side Spring Security sessions, same-origin browser requests through the Angular development proxy, hashed passwords, and CSRF protection. Keep Angular 21, Spring Boot 4, MySQL 8.4, and the existing CI setup. Use Spring Boot-managed Spring Security dependencies and verify the resolved version in the repository before using version-specific APIs. Boot 4.2.0's published dependency table lists Spring Security 7.2.0.

**Dependency.** Use the accepted Release 0 candidate as the implementation base. Its expected foundation includes the Angular shell, Spring Boot, MySQL, Flyway, the local proxy, and independent CI gates. The Release 0 plan is available, while its repository and CI run were unavailable to inspect here. Record the candidate SHA and hosted evidence in the Release 0 closure record and confirm the baseline in Codex before editing.

**Out of scope.** Customer accounts, self-registration, staff administration, password reset, MFA, SSO, persistent or distributed sessions, and public deployment. The two role landing pages provide navigation targets for authenticated users. Commercial workflows start in later releases.

## Decisions proposed for approval

| Decision | Recommendation |
|---|---|
| Account identifier and roles | Sign in with a username and password. Use one role per account, `EMPLOYEE` or `OWNER`. The owner role has its own API and browser routes, with no employee privileges granted by inheritance. |
| Account provisioning | Use an opt-in local bootstrap with credentials supplied through untracked environment configuration. Create one sample account per role. Hash passwords using Spring Security's `PasswordEncoder`. Validate input before writing and preserve existing accounts on repeat startup. |
| Session policy | Use a configurable 30-minute idle timeout. Set the session cookie HTTP-only and SameSite=Lax, with Secure enabled for HTTPS deployments. Keep the existing loopback HTTP development profile usable. Preserve Spring Security's session-fixation protection. |
| Login transport | Use the standard Spring Security form authentication flow at an API URL. Angular sends form-encoded credentials. API success and failure handlers return HTTP status responses, with Angular responsible for page navigation. This keeps session establishment on the framework's standard path and avoids a custom JSON authentication filter. |
| CSRF lifecycle | Bootstrap the token before login, refresh it after login and logout, and keep CSRF enabled on state-changing requests. Use Angular's standard `XSRF-TOKEN` cookie and `X-XSRF-TOKEN` header with relative `/api` URLs. The session cookie stays HTTP-only. |
| Browser navigation | Use `/login`, `/employee`, and `/owner`. Redirect anonymous users from a protected route to sign-in. After sign-in, route users to their role's workspace. Wrong-role navigation displays a forbidden view. Recover session state from the API on reload. |

The 30-minute timeout and bootstrap mechanism are MVP defaults proposed in this plan. Release 1 verification uses separate sample accounts and a disposable local database.

## Proposed API contract

| Method and path | Access and response |
|---|---|
| `GET /api/status` | Public. Preserve the Release 0 readiness response and status codes. |
| `GET /api/auth/csrf` | Public. `204`, with the CSRF cookie issued or refreshed when needed. Mark the response non-cacheable. |
| `POST /api/auth/login` | Public with valid CSRF. Accept `application/x-www-form-urlencoded` fields `username` and `password`. Return `204` on success, a generic `401` on invalid credentials, or `403` when CSRF validation fails. |
| `GET /api/auth/session` | Authenticated. Return `200` with `username` and `role`, or `401` when there is no valid session. Keep the response non-cacheable. |
| `POST /api/auth/logout` | Standard Spring Security logout with valid CSRF. Return `204` after invalidating the session. Invalid CSRF returns `403`. |
| `/api/employee/**`, `/api/owner/**` | Require the matching role on the backend. A protected read without a session returns `401`. A signed-in user with the wrong role returns `403`. For unsafe requests, CSRF can reject the request before role authorization. Deny unmatched API requests by default. |

Release 1 can test the employee and owner namespaces using test-only handlers. The role policy applies to production controllers when those features arrive. The session response intentionally contains only the identity details the Angular shell needs.

### Official references

- [Spring Boot managed dependency versions](https://docs.spring.io/spring-boot/appendix/dependency-versions/coordinates.html) · [Spring Security password storage](https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html)
- [Spring Security form login](https://docs.spring.io/spring-security/reference/servlet/authentication/passwords/form.html) · [Session management](https://docs.spring.io/spring-security/reference/servlet/authentication/session-management.html) · [Logout](https://docs.spring.io/spring-security/reference/servlet/authentication/logout.html)
- [Spring Security request authorization](https://docs.spring.io/spring-security/reference/servlet/authorization/authorize-http-requests.html) · [Spring Security CSRF and SPAs](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html#csrf-integration-javascript-spa) · [Angular HttpClient XSRF behavior](https://angular.dev/best-practices/security#httpclient-xsrfcsrf-security)

## Epics and ticket order

| Epic | Ticket | Deliverable | Depends on |
|---|---|---|---|
| Staff identity | **R1-01 · Add staff accounts and local provisioning** | Flyway migration, persisted identities, password hashing, and repeatable local setup | Accepted R0 baseline and R1 plan |
| Session authentication and API authorization | **R1-02 · Implement session authentication and CSRF** | Login, logout, current session endpoint, and token lifecycle | R1-01 |
| Session authentication and API authorization | **R1-03 · Enforce employee and owner API permissions** | Explicit backend roles, denial behavior, and access tests | R1-02 |
| Browser authentication | **R1-04 · Add Angular sign-in and protected navigation** | Sign-in form, session restoration, role-aware routes, and sign-out | R1-03 |
| Release verification | **R1-05 · Verify and document the authentication flow** | Fresh setup, real browser walkthrough, CI evidence, and review | R1-04 |

## R1-01 · Add staff accounts and local provisioning

**Acceptance criteria**

- A new Flyway migration creates the staff account schema and upgrades a database already initialized by R0. Canonical usernames are unique, and persisted roles are restricted to employee or owner.
- The local bootstrap is disabled by default. When enabled with complete settings, it creates one account per role using operator-supplied credentials. Incomplete configuration fails with a diagnostic that identifies missing settings without exposing values.
- Passwords are encoded before persistence. Running the bootstrap again preserves existing accounts and hashes. Normal startup with bootstrap disabled works and preserves the public R0 readiness endpoint.
- Unit tests cover provisioning success, invalid configuration, and repeated runs. One isolated local MySQL exercise verifies the migration and resulting role records without logging passwords or hashes.

### Codex prompt

~~~text
Plan R1-01 for the existing Restaurant Management System monorepo. Read AGENTS.md, the README, architecture docs, and existing backend migrations. Inspect the accepted Release 0 baseline, the Maven dependency management, and local database setup. Propose exact files and verification. Wait for approval before editing.

After approval, add a Flyway migration after the latest applied migration for staff account identity. Enforce unique canonical usernames and the EMPLOYEE and OWNER role values. Use the Boot-managed spring-security-crypto module for PasswordEncoder and store only encoded passwords. Add the full Spring Security web starter in R1-02 so the existing readiness route keeps working during this ticket. Provide one clearly opt-in local bootstrap that reads one employee and one owner credential pair from untracked environment configuration. Validate complete settings before writing, provision transactionally, and preserve existing accounts and hashes on reruns. Add tracked placeholders and document setup. Limit this ticket to data, password encoding, and provisioning.

Run isolated unit tests and verify the migration against a disposable MySQL instance initialized to the R0 schema. Report the migration version, build and test results, account roles, and anything pending, with sensitive values omitted. Wait for ticket acceptance.
~~~

## R1-02 · Implement session authentication and CSRF

**Acceptance criteria**

- With valid CSRF, correct credentials establish a servlet session and return 204. Invalid credentials return a generic 401. Login uses Spring Security's session-fixation protection.
- The current-session endpoint returns the authenticated identity and role. Anonymous sessions receive 401. Logout returns 204 with valid CSRF and the old session subsequently receives 401.
- Missing or invalid CSRF returns 403 for login and logout. A client can bootstrap CSRF before sign-in, get a usable token after signing in, and bootstrap again after signing out.
- Session cookie flags, timeout behavior, and readiness endpoint access match the plan. Test the security filter chain with the app's actual configuration and a controlled test identity.

### Codex prompt

~~~text
Plan R1-02 for session authentication in the existing Spring Boot 4 restaurant backend. Read AGENTS.md and inspect the staff account implementation, effective Maven dependencies, error format, and current /api/status route. Check official documentation for the resolved Spring Security version and propose the endpoint and filter-chain design. Wait for approval before editing.

After approval, use Spring Security's standard form authentication processing at POST /api/auth/login with username and password form fields, HTTP 204 on success and generic 401 for invalid credentials. Keep the framework's session storage and session-fixation protection. Provide GET /api/auth/session returning username and role for authenticated sessions and 401 otherwise. Provide GET /api/auth/csrf to materialize the SPA token and POST /api/auth/logout for normal session invalidation. Keep generated login pages, Basic authentication, and redirects out of the API flow. Return 204 from the CSRF bootstrap and successful logout. Configure Spring Security's SPA CSRF support with Angular's XSRF-TOKEN cookie and X-XSRF-TOKEN header. Keep CSRF on for login, logout, and unsafe requests. Use a configurable 30-minute idle timeout, an HTTP-only SameSite=Lax session cookie, and Secure for the HTTPS profile. Keep local loopback HTTP working. Preserve public GET /api/status and deny other unmatched API routes. Use API statuses and the project's error response conventions.

Add focused tests for successful and failed login, logout invalidation, CSRF failures, and token re-bootstrap. Run relevant tests using the real security filters and document the protocol in docs/api.md. Report commands, results, and any unverified runtime behavior without exposing credentials or cookie values. Wait for ticket acceptance.
~~~

## R1-03 · Enforce employee and owner API permissions

**Acceptance criteria**

- The backend maps each persisted role to its corresponding Spring Security authority and requires it for that role's API namespace.
- HTTP integration tests show successful reads for the correct role, 403 for both wrong-role directions, 401 for anonymous protected reads, and default denial for unmatched API requests.
- A role-authorized test write succeeds with a valid CSRF token and fails with missing or invalid CSRF. Test-only routes demonstrate the policy without creating business endpoints.
- Public readiness and CSRF bootstrap still work for guests. Update the architecture and API docs with the access matrix.

### Codex prompt

~~~text
Plan R1-03 for employee and owner API authorization. Read AGENTS.md, the account mapping, R1-02 security configuration, and API docs. Identify how you will test the production security filter chain using test-only protected handlers. Wait for approval before editing.

After approval, add explicit role rules for /api/employee/** and /api/owner/**. Map persisted EMPLOYEE and OWNER to the authorities used by Spring Security without granting one role the other's access. Preserve public GET /api/status and GET /api/auth/csrf and retain the approved session API. Keep an explicit default deny rule for unmatched API paths. Preserve API-shaped error handling. Test 401 for anonymous protected reads, 403 for the two wrong-role cases, successful requests for both allowed roles, and the default deny rule. Add a test-only unsafe handler and exercise valid, missing, and invalid CSRF with an authorized identity. Use the real authorization configuration and an isolated identity setup. Update the role access matrix in the existing docs. This ticket adds authorization policy, with role-specific business controllers deferred to their feature releases.

Run the focused security tests and backend verification. Record backend security integration results separately from the unit-test JaCoCo measurement and report the observed access matrix. Wait for ticket acceptance.
~~~

## R1-04 · Add Angular sign-in and protected navigation

**Acceptance criteria**

- The sign-in form validates required fields, prevents duplicate in-flight submissions, and gives clear feedback for rejected credentials or an unavailable backend.
- Angular uses relative auth URLs, obtains CSRF before login, refreshes it after authentication transitions, and uses the current-session response to establish identity.
- An anonymous visitor opening a protected route goes to sign-in. Each role lands in its own workspace after login. A valid session survives a browser refresh, while wrong-role navigation shows a forbidden view.
- Logout clears authenticated UI state when the server confirms logout or a session check confirms expiry. A network failure during logout is surfaced, with the previous session state retained until the outcome can be checked. Guards and navigation distinguish an expired session from a service or permission error.
- Vitest covers form behavior, request sequencing, session restoration, and guard decisions. Exercise the real Angular-to-Spring cookie flow in R1-05.

### Codex prompt

~~~text
Plan R1-04 for Angular 21 sign-in and protected navigation. Read AGENTS.md, the current Angular shell and proxy, and the approved session endpoints in docs/api.md. Define the state model, route behavior, and tests. Wait for approval before editing.

After approval, implement a small login feature using Reactive Forms and the existing UI stack. Use a signal-backed auth service and relative /api/auth URLs. Fetch CSRF before sending form-encoded credentials, refresh CSRF after session transitions, and read the authenticated username and role from GET /api/auth/session. Keep client auth state in memory and restore it from the server on refresh. Use Angular HttpClient's built-in XSRF behavior. Use routes /login, /employee, and /owner, with focused guards for login and role access. Redirect anonymous visitors to login, land signed-in users in their role workspace, and show a forbidden view for wrong-role navigation. Use minimal role landing content. Keep sign-in errors clear and prevent concurrent submissions. Confirm logout using the server and surface network failure without hiding that a session may still be active.

Add Vitest coverage for form validation, failed and successful requests, CSRF request sequencing, session restore, logout outcomes, and guard decisions. Run the documented frontend quality checks. Report which tests exercise mocked HTTP and leave the real cookie flow for R1-05. Wait for ticket acceptance.
~~~

## R1-05 · Verify and document the authentication flow

**Acceptance criteria**

- A fresh and a previously initialized R0 database both migrate successfully in disposable environments. Follow the README to provision two dummy accounts without committing credentials.
- Through the real Angular proxy, verify guest access, invalid login, successful login for both roles, refresh, logout, token re-bootstrap, and another successful login. Check the local browser cookie flags and the configuration for HTTPS Secure behavior. Verify idle expiry using a shorter test-only timeout.
- Backend integration results demonstrate both wrong-role denials, anonymous denial, CSRF enforcement, and preservation of the existing readiness contract. The browser walk-through and security tests use the same candidate commit as the final verification record.
- Both CI jobs pass independently with at least 81% unit-test line coverage. Run security integration tests separately from the unit-coverage measurements. Capture candidate SHA, commands and results, CI run URL, and remaining gaps.

### Codex prompt

~~~text
Plan R1-05 to verify the Restaurant Management System authentication release. Read AGENTS.md, README, the auth API docs, existing CI, and the implemented security and frontend changes. Specify the candidate SHA, isolated MySQL environments, exact browser walkthrough, and verification evidence. Wait for approval before making changes or performing the release verification.

After approval, verify both fresh install and R0-to-R1 migration using disposable MySQL databases. Provision dummy employee and owner accounts following the README. Verify the real Angular proxy flow for both roles, including invalid credentials, login, refresh, wrong-role navigation, logout, CSRF bootstrap, and sign-in again. Exercise idle expiry with a short test-only timeout and record which cookie profiles you actually verified. Use backend integration tests to verify 401, 403, CSRF enforcement, and successful role-specific requests. Verify the real cookie-to-header flow through the browser without relying solely on test helpers. Preserve the R0 readiness check. Run existing build and quality commands, confirm 81% unit-test line coverage independently, and keep separate security integration results. Confirm the hosted run for the exact candidate SHA if accessible. Fix only verified Release 1 issues and rerun the affected checks against the resulting candidate.

Update the README, API docs, and a short session-auth decision record with observed behavior. Report the SHA, commands, test and coverage results, browser cases, GitHub run URL, and pending checks. Redact credentials, tokens, and cookie values. Wait for my review to close Release 1.
~~~

## Definition of Done

A ticket is complete after you approve its implementation plan, verify its acceptance criteria using the reported evidence, and accept the result. Existing quality gates stay in force. A test reported as skipped, blocked, or inaccessible remains pending.

Release 1 is complete when all five tickets are accepted, both browser roles work through the real dev proxy, backend permission and CSRF tests pass, the baseline readiness path remains verifiable, the two independent 81% unit-test coverage gates pass on the candidate, and you approve the release. Release 2 starts in a separate planning phase.
