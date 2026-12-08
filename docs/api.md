# API

## Staff sessions

Call `GET /api/auth/csrf` to obtain the `XSRF-TOKEN` cookie. It returns `204`.
For each unsafe request, send its value in the `X-XSRF-TOKEN` header. Send
`POST /api/auth/login` as `application/x-www-form-urlencoded` with `username`
and `password` fields. Successful login returns `204` and creates a session.
Invalid credentials return `401`. Missing or invalid CSRF returns `403`.

Call `GET /api/auth/csrf` again after login to obtain a fresh token. An
authenticated `GET /api/auth/session` returns `200` with `username` and `role`
fields. An anonymous or expired session returns `401`.

Send `POST /api/auth/logout` with the CSRF header to invalidate the session.
It returns `204`. Call `GET /api/auth/csrf` again before a subsequent login.
The session cookie is HTTP-only and SameSite=Lax. Sessions expire after 30
minutes of inactivity by default. The `https` profile marks the session cookie
Secure. The timeout can be configured with `SERVER_SERVLET_SESSION_TIMEOUT`.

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
