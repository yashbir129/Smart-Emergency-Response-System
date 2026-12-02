# Smart Emergency Response System - Technical Requirements

## 1. Objective
Build a campus emergency management system that allows users to report incidents, view danger zones, calculate the safest evacuation route, and monitor emergency events in real time.

## 2. Functional requirements
- Registration and login
- User roles: STUDENT, FACULTY, GUARD, SECURITY, ADMIN
- Emergency reporting by type and severity
- Emergency lifecycle: REPORTED, ACTIVE, RESOLUTION_REQUESTED, RESOLVED, FALSE_ALARM
- Campus map with buildings and exits
- Danger zone detection
- Safe route calculation using graph algorithms
- Admin dashboard
- In-app emergency alerts with five-second dashboard refresh
- AI-based crowd risk prediction

## 3. Non-functional requirements
- Session authentication, BCrypt password hashes, CSRF protection, and server-enforced roles
- REST API for all system operations
- Database-backed persistence
- Responsive UI
- Fast route calculation under emergency conditions

## Emergency response workflow
- Any signed-in user can report an incident; a report remains pending until security verifies it.
- Only verified incidents are published as active alerts with role-specific instructions.
- Guards submit resolution requests with a response note.
- Security verifies or rejects the request; verified closure removes the active alert while preserving the audit history.
- Email, SMS, push messaging, dispatch integration, and live occupancy sensors are outside the current prototype.
- Sample floor-plan paths and crowd-risk rules are illustrative and are not validated for real emergency use.

## 4. Core algorithm
Use weighted graph shortest-path logic with additional risk penalties:
route_cost = distance + dangerWeight + crowdWeight + blockageWeight

This supports Dijkstra/A* route planning.

## 5. Architecture
- Frontend: React + Vite
- Backend: Spring Boot + Java
- Database: MySQL
- Real-time layer: WebSocket
- AI layer: Python FastAPI + scikit-learn

## 6. Milestones
1. Foundation and project setup
2. Authentication and roles
3. Campus map and nodes
4. Emergency reporting and dashboard
5. Route engine and danger zones
6. Alerts and WebSockets
7. AI crowd prediction
8. Documentation and testing
