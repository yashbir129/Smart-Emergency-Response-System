# API Documentation

The backend base URL is `http://localhost:8080`. JSON requests use `Content-Type: application/json`. Authentication uses an HTTP session cookie; the browser client includes credentials and CSRF protection. Fetch `GET /api/auth/csrf` before state-changing requests and send the returned token as `X-XSRF-TOKEN`.

## Authentication and accounts

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/auth/csrf` | Public | Create/read the CSRF token |
| GET | `/api/auth/setup-required` | Public | Report whether first-admin setup remains available |
| POST | `/api/auth/setup` | Public, one time | Create the first administrator |
| POST | `/api/auth/register` | Public | Self-register as `STUDENT` or `FACULTY` |
| POST | `/api/auth/login` | Public | Authenticate and create a session |
| GET | `/api/auth/me` | Signed in | Return the current safe account profile |
| POST | `/api/auth/logout` | Signed in | Invalidate the current session |
| GET | `/api/admin/users` | `ADMIN` | List safe account profiles |
| POST | `/api/admin/users` | `ADMIN` | Create `STUDENT`, `FACULTY`, `GUARD`, `SECURITY`, or `ADMIN` accounts |

Account request fields: `name`, `email`, `password`, and (for registration) `role`. Passwords must be at least eight characters; privileged roles cannot self-register. Passwords are stored as BCrypt hashes and are never included in account responses.

Example login:

```json
{
  "email": "guard@example.test",
  "password": "replace-this-password",
  "role": "GUARD"
}
```

The `role` field is an optional UI consistency check; the authenticated account’s database role controls authorization.

## Emergency reporting and alerts

All incident endpoints require authentication.

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/emergencies` | Signed in | List incidents visible to the account’s role |
| POST | `/api/emergencies` | Signed in | Create a report in `REPORTED` status |
| POST | `/api/emergencies/{id}/verify` | `SECURITY`, `ADMIN` | Verify a report and publish its active alert |
| POST | `/api/emergencies/{id}/false-alarm` | `SECURITY`, `ADMIN` | Close an unverified report as a false alarm |
| POST | `/api/emergencies/{id}/resolution-request` | `GUARD`, `ADMIN` | Submit a note requesting closure of an active alert |
| POST | `/api/emergencies/{id}/resolve` | `SECURITY`, `ADMIN` | Verify a guard’s request and clear the active alert |
| POST | `/api/emergencies/{id}/reject-resolution` | `SECURITY`, `ADMIN` | Reject a request with a reason; the alert remains active |
| POST | `/api/emergencies/guidance` | Signed in | Preview role-specific guidance for a location |

Report body:

```json
{
  "type": "FIRE",
  "description": "Smoke near the east classroom",
  "severity": "HIGH",
  "building": "School",
  "floor": "1",
  "room": "Classroom 1"
}
```

Only security and administrators can see the full verification queue. Students and faculty receive active verified alerts and their own reports; guards receive active response assignments. `RESOLVED` and `FALSE_ALARM` incidents are retained as history but are not active map markers.

Allowed workflow:

```text
REPORTED -> ACTIVE -> RESOLUTION_REQUESTED -> RESOLVED
    |                         |
    +-> FALSE_ALARM           +-> ACTIVE (security rejects request)
```

Transitions that do not match the current state return `409 Conflict`. Each accepted transition records the actor role, timestamp, status, and a short history message.

Emergency responses include `status`, location, timestamps, `history`, and a `guidance` object. Guidance is tailored to the signed-in role: `STUDENT`, `FACULTY`, or `GUARD` (security/admin receive guard-oriented information). Any modeled route is advisory, uses the sample graph, and must not be used if responders indicate it is unsafe.

## Crowd-risk service

The separate FastAPI service listens on `http://localhost:8000`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Service status |
| POST | `/predict/crowd` | Estimate crowd risk from a user-entered headcount |

Request fields: `building` (1–100 chars), `hour` (0–23), `students` (0–5000), and `emergency_type` (1–40 chars). The response includes the risk band, capped estimate, rule basis, method, and an explicit warning. This is a threshold-based prototype only; there is no live occupancy feed or validated model.
