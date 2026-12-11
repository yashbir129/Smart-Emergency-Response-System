# Smart Emergency Response System

A campus emergency-response prototype for reporting incidents, reviewing and tracking response status, viewing incident locations on floor maps, and estimating crowd risk. The system has a React web application, a Spring Boot API, and a separate Python crowd-estimation service.

> **Safety note:** This is an informational prototype, not a substitute for emergency services, official campus procedures, or verified evacuation guidance. The floor maps support location selection; they are not validated evacuation plans.

## Features

### Accounts and roles

- **Student** and **Faculty** users can register through the application.
- The first administrator is created through the initial-setup flow when the database has no users.
- **Guard**, **Security**, and additional **Admin** accounts are managed by an administrator.
- The application uses server-side sessions, role-based authorization, and CSRF protection.
- Administrators can view and create user accounts.

### Emergency reporting and response

- Report an emergency with its type, severity, description, and map-selected floor and room.
- Track incidents through the response workflow and view incident details and event history.
- Show active incidents in the dashboard and on the corresponding floor map.
- Provide role-specific informational guidance for active incidents.
- Refresh incident data in the browser by polling the backend every five seconds.

### Multi-floor map

- Select a floor within the map section; only that floor's map is shown.
- Choose a room/location on the selected map when creating a report.
- Zoom the map from 50% to 300%, including Ctrl/Command + mouse-wheel zoom, and pan the enlarged map.
- Display incident markers for the selected floor and room.

The six floor images are in [`frontend/public/floors/`](frontend/public/floors/). They are enhanced versions of the available source image; upscaling cannot restore detail that was not present in the original.

### Crowd-risk estimate

The optional crowd-risk service accepts a building, hour, reported headcount, and emergency type. It returns a rule-based risk category and a capped estimate of people in the crowd. It does not read live occupancy data and is not a trained or validated prediction model.

## User workflow

1. Start the backend and web application; start the crowd-risk service to use crowd estimates.
2. Set up the first administrator, or sign in with an existing account.
3. A Student or Faculty user selects a floor in the map section, chooses a room, enters incident details, and submits the report.
4. The incident is saved with status `REPORTED`. Security staff or an administrator reviews it and marks it `ACTIVE` or `FALSE_ALARM`.
5. Active incidents appear in the dashboard. Guards can request resolution; Security or Admin can approve the request, returning it to `ACTIVE` if rejected. Security or Admin can also close an active incident directly with a note.
6. Users see updated incident information as the dashboard polls the API. Status changes and notes are retained in the incident event history.

### Incident status lifecycle

| Current status | Action | Result |
| --- | --- | --- |
| `REPORTED` | Security/Admin verifies the report | `ACTIVE` |
| `REPORTED` | Security/Admin marks it a false alarm | `FALSE_ALARM` |
| `ACTIVE` | Guard/Admin requests resolution | `RESOLUTION_REQUESTED` |
| `ACTIVE` | Security/Admin closes it with a note | `RESOLVED` |
| `RESOLUTION_REQUESTED` | Security/Admin approves | `RESOLVED` |
| `RESOLUTION_REQUESTED` | Security/Admin rejects | `ACTIVE` |

## Architecture

```mermaid
flowchart LR
    U[Campus users] --> B[React browser application]
    B -->|Session-authenticated REST and CSRF| API[Spring Boot API]
    API --> SEC[Spring Security and role checks]
    API --> SVC[Emergency and guidance services]
    SVC --> DB[(Spring Data JPA / H2)]
    B -->|Crowd estimate request| AI[FastAPI crowd-risk service]
    AI -->|Risk category and estimate| B
    B -.->|Incident refresh every 5 seconds| API
```

- **Frontend:** React renders the dashboard, maps, report form, review tools, and crowd-risk form. Vite provides the development server and production build.
- **Backend:** Spring Boot exposes REST endpoints, handles authentication and authorization, validates requests, manages emergency status transitions, and stores records through Spring Data JPA.
- **Database:** H2 is the default local database and the database configured by the Render blueprint, with a persistent disk for hosted data. The MySQL driver is also declared for alternative datasource configurations.
- **Crowd-risk service:** FastAPI accepts a separate estimate request and returns JSON. It is not required for reporting or reviewing emergencies.
- **Updates:** The dashboard uses five-second REST polling. The project declares a WebSocket dependency, but WebSocket broadcasts are not part of the current application behavior.

### Emergency API workflow

The backend returns emergency records with their status, floor/room location, timestamps, and event history. Access is role-aware: Security/Admin can review the full queue; other signed-in users see active incidents and incidents they reported.

The backend also contains a legacy static route graph. It does not correspond to the current six floor maps and is **not a verified route planner**. Do not rely on it for evacuation decisions.

## Outputs

- **Dashboard:** incident counts, active alerts, review items, and role-appropriate actions.
- **Map:** selected-floor view with incident locations and room selection for reports.
- **Incident record:** current status, reported location and details, timestamps, and a history of response events and notes.
- **Crowd estimate:** risk category (`LOW`, `MEDIUM`, or `HIGH`) and a reported crowd estimate capped at 250 people. The current thresholds are `LOW` for up to 100 people, `MEDIUM` for 101–200, and `HIGH` above 200.
- **API responses:** JSON for authentication, user administration, emergency workflows, guidance, and crowd estimates.

The crowd estimate uses only the submitted headcount. It is not live occupancy, medical advice, or a safety determination.

## Languages, technologies, and tools

| Area | Technologies |
| --- | --- |
| Frontend | JavaScript, JSX, CSS, React 19, Vite 8 |
| Backend | Java 25, Spring Boot 3.5, Spring MVC, Spring Security, Spring Data JPA, Bean Validation |
| Database | H2 by default; MySQL Connector/J dependency available for alternative configuration |
| Crowd-risk API | Python 3.10+, FastAPI, Pydantic, Uvicorn |
| Build and checks | Maven, npm, Oxlint, JUnit/Spring Boot Test |
| Deployment | Docker and Render Blueprint (`render.yaml`) |
| Version control | Git and GitHub |

The SQL files under [`database/`](database/) are reference/legacy scripts; the running application manages its schema through JPA. The crowd service currently uses simple rules, not machine learning. Its optional training-related files are not used to serve predictions.

## Project layout

```text
backend/                 Spring Boot API, security, persistence, and tests
frontend/                React/Vite client and floor-map assets
ai-service/              FastAPI crowd-risk service
database/                Reference/legacy SQL scripts
docs/                    Supporting documentation and assets
render.yaml              Render service and deployment configuration
```

## Run locally

### Requirements

- Java 25 and Maven
- Node.js and npm
- Python 3.10+ and pip (only needed for the crowd-risk service)

Run each service in its own terminal from the project root.

### 1. Start the backend

```powershell
Set-Location .\backend
mvn spring-boot:run
```

The API starts on `http://localhost:8080`. The default local configuration uses a file-backed H2 database. On first run, open the web application and complete the initial administrator setup.

### 2. Start the frontend

```powershell
Set-Location .\frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The frontend calls the backend directly at `http://localhost:8080` by default; configure `VITE_API_BASE_URL` when using a different backend URL. The backend CORS settings must allow the frontend's origin.

### 3. (Optional) Start the crowd-risk service

```powershell
Set-Location .\ai-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app:app --reload --host 0.0.0.0 --port 8000
```

The service listens on `http://localhost:8000`. Configure `VITE_AI_API_BASE_URL` when the crowd-risk service uses a different URL.

## API route groups

| Route group | Purpose |
| --- | --- |
| `/api/auth` | CSRF token, initial setup, registration, login, current session, and logout |
| `/api/emergencies` | List/create incidents, guidance, verification, false-alarm, resolution request, approval/rejection, and closure actions |
| `/api/admin/users` | Administrator-only user listing and account creation |
| `/predict/crowd` | Crowd-risk estimate on the separate FastAPI service |

Authentication uses an HTTP session cookie and CSRF tokens for state-changing requests. Exact request/response fields are defined by the controller and service implementations.

## Build and test

```powershell
Set-Location .\backend
mvn test
```

```powershell
Set-Location .\frontend
npm run lint
npm run build
```

## Deployment

[`render.yaml`](render.yaml) defines the frontend, Spring Boot backend, and crowd-risk service. The hosted backend is configured to use H2 on a persistent disk. Ensure the disk and environment settings are retained when changing the deployment; an ephemeral filesystem will not preserve the database across restarts. Configure production secrets and service URLs in the hosting environment rather than committing them to source control.

## Limitations and safety

- The application is a prototype and does not contact emergency services, campus dispatch, or first responders.
- No SMS, email, or push-notification delivery is implemented; the browser refreshes incident data by polling.
- Crowd-risk output is a simple headcount threshold, not a live sensor reading or validated prediction.
- Floor maps are for location selection only. Their room labels are not connected to a verified evacuation-routing system.
- The backend's legacy static route graph does not match the current maps; guidance must not be treated as an official evacuation route.
- Enhanced map images may still lack detail because their source image has limited resolution.
- Protect administrator credentials, production secrets, database storage, and the H2 console. Do not expose development settings or example credentials in a public deployment.
