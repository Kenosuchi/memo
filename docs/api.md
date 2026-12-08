# API

## Staff sessions

Call `GET /api/auth/csrf` to obtain the `XSRF-TOKEN` cookie. It returns `204`.
For each unsafe request, send its value in the `X-XSRF-TOKEN` header. Send
`POST /api/auth/login` as `application/x-www-form-urlencoded` with `username`
and `password` fields. Successful login returns `204` and creates a session.
Invalid credentials return `401`. Missing or invalid CSRF returns `403`.
Authentication responses with status `204`, `401`, or `403` have an empty body.
Unknown usernames and incorrect passwords receive the same response.

Call `GET /api/auth/csrf` again after login to obtain a fresh token. An
authenticated `GET /api/auth/session` returns `200` with `username` and `role`
fields. An anonymous or expired session returns `401`.
The JSON role is `EMPLOYEE` or `OWNER`. Usernames are trimmed and lowercased
using the same canonicalization as local provisioning. Passwords retain their
literal characters.

Send `POST /api/auth/logout` with the CSRF header to invalidate the session.
It returns `204`. Call `GET /api/auth/csrf` again before a subsequent login.
The session cookie is HTTP-only and SameSite=Lax. Sessions expire after 30
minutes of inactivity by default. The `https` profile marks the session cookie
Secure. The timeout can be configured with `SERVER_SERVLET_SESSION_TIMEOUT`.
The HTTPS profile requires TLS configuration appropriate to the local setup.
Other unmatched routes are denied, with `401` for anonymous callers and `403`
for authenticated callers. Unsafe requests require CSRF validation first.

### Angular client protocol

The client uses relative `/api/auth/*` URLs through the development proxy and
Angular HttpClient's built-in `XSRF-TOKEN`/`X-XSRF-TOKEN` support. Credentials
are sent as form fields without trimming the password. Identity is read only
from the session response and held in memory. Credentials and identity are never
written to localStorage or sessionStorage; the browser manages cookies.

Sign-in requests run in this order: `GET csrf`, `POST login`, `GET csrf`,
`GET session`. The client prevents duplicate sign-in and sign-out submissions.
Successful sign-in routes `EMPLOYEE` to `/employee` and `OWNER` to `/owner`.
Initial application loading and guarded navigation check `GET session`.
Session `401` means anonymous or expired; `403` means the check was denied;
network and service failures leave the last confirmed identity intact and show
a retry view. Wrong-role navigation displays `/forbidden`.

Sign-out obtains CSRF, sends `POST logout`, and refreshes CSRF afterward.
Only logout `204` or a session-check `401` clears identity. A failed sign-out
triggers a session check; an active session or failed check retains the last
confirmed identity and displays a warning. A token-refresh failure after confirmed
logout leaves the client signed out with retry feedback. The login sequence
always obtains CSRF again before sending credentials.

R1-04 Vitest tests mock HTTP responses and simulate the readable CSRF cookie.
R1-05 additionally verified real browser cookies and Angular-generated CSRF
headers through the development proxy. The [verification record](verification/r1-authentication.md)
identifies the exact candidate and separates browser, unit, integration, and
hosted CI evidence.

Observed on local HTTP: `JSESSIONID` has Path=/, HttpOnly, SameSite=Lax, and
Secure=false; `XSRF-TOKEN` has Path=/, SameSite=Lax, HttpOnly=false, and
Secure=false. JavaScript cannot read `JSESSIONID`. Login/logout POSTs generated
by Angular carried the matching CSRF cookie value in `X-XSRF-TOKEN`.

The HTTPS session-cookie configuration was inspected in the packaged application;
an HTTPS runtime was not exercised. The Secure flag is not a replacement for TLS.
With a temporary one-minute idle timeout, 90 seconds without session requests
produced a session `401` and protected-navigation redirection to sign-in;
authentication succeeded again afterward. The normal default remains 30 minutes.
Use HTTPS outside local loopback testing. The browser submits the entered
password; the server verifies it against a salted BCrypt hash. DevTools can
display the browser's own request content even when TLS protects network traffic.

## Role access

| Route | Guest | Employee | Owner |
| --- | --- | --- | --- |
| `GET /api/status` | Public | Public | Public |
| `GET /api/auth/csrf` | 204 | 204 | 204 |
| `GET /api/auth/session` | 401 | 200 | 200 |
| `/api/employee/**` | 401 for reads | Allowed | 403 |
| `/api/owner/**` | 401 for reads | 403 | Allowed |
| Unmatched API paths | 401 for reads | 403 | 403 |

Allowed requests proceed to their feature handler. Role-specific business
handlers are introduced in their feature releases. Unsafe requests require a
valid CSRF token, including requests from an authorized role. Missing or invalid
CSRF returns `403` before authorization. Login and logout follow the staff
session protocol above. An owner account has only owner access, and an employee
account has only employee access.

## GET /api/status

Checks whether the running backend can query MySQL. The endpoint requires no authentication and returns `application/json`. In local development, the Angular server forwards the same path to the backend.

### 200 OK

MySQL answered the readiness query.

```json
{"status":"ready"}
```

### 503 Service Unavailable

The running backend could not complete the readiness query. The response contains only the public status.

```json
{"status":"unavailable"}
```
