# API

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
