# Frontend

The web client is built with React and Vite. It provides the emergency dashboard, reporting workflow, floor-map location selection, and optional crowd-risk form.

## Run locally

From the repository root, install dependencies and start the Vite development server:

```powershell
Set-Location .\frontend
npm install
npm run dev
```

Open the local address printed by Vite (usually `http://localhost:5173`). Start the Spring Boot backend separately at `http://localhost:8080`; start the FastAPI crowd-risk service at `http://localhost:8000` to use crowd estimates.

## Service URLs

The client uses these environment variables to configure its backend services:

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8080` | Spring Boot API |
| `VITE_AI_API_BASE_URL` | `http://localhost:8000` | Crowd-risk API |

Set variables in the frontend environment before starting Vite or building. The backend must allow the frontend's origin through its CORS configuration. The Vite configuration does not proxy API requests.

## Commands

```powershell
npm run dev
npm run lint
npm run build
npm run preview
```

## Map assets

Floor plans are served from `public/floors/`. They are used to select and display incident locations, not as verified evacuation routes.
