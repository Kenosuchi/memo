# Session authentication

Status: implemented for Release 1; final release acceptance remains pending.

Memo uses Spring Security form authentication and server-side servlet sessions.
The browser stores an HttpOnly session ID cookie, while Angular holds only the
last confirmed identity in memory and restores it from `GET /api/auth/session`.
This fits one application and the local/private demo without a token issuance,
refresh-token, or browser-storage subsystem.

Cookie authentication requires CSRF protection. Angular's built-in XSRF support
reads `XSRF-TOKEN` and supplies `X-XSRF-TOKEN` on unsafe relative API requests.
The client bootstraps CSRF before login and refreshes it after login/logout.
Spring Security retains session-fixation protection. Employee and owner receive
separate authorities, with no role hierarchy and default denial of unmatched APIs.

The entered password is sent over HTTPS outside loopback testing and checked
against a salted BCrypt hash on the server. A reusable client-side hash would
itself become a login credential and would not replace TLS. DevTools visibility
does not indicate that HTTPS network traffic is unencrypted. See the
[OWASP transport guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#transmit-passwords-only-over-tls-or-other-strong-transport)
and [password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

Sessions default to a 30-minute idle timeout, HttpOnly, and SameSite=Lax. The
HTTPS profile enables the session cookie's Secure flag; TLS must be configured
separately. Server restart loses in-memory sessions. A failed logout response
does not establish sign-out: the client retains identity until logout succeeds
or a session check confirms expiry with `401`. Service and permission errors
remain distinct from expiry.

The [API contract](../api.md) describes the protocol. The
[Release 1 verification record](../verification/r1-authentication.md) records
observed behavior and remaining verification gaps.
