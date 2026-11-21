# I-ITSM — Intelligent IT Service Management & Incident Resolution System

## Project context
- OOP course project (CS F213 / MAC F212), BITS Pilani Hyderabad. Team of 2.
- Repo owner builds the **backend** (Java / Spring Boot). Teammate builds the **frontend** (React / Vite); owner is now also doing the frontend↔backend integration.
- Deadline: **Nov 22, 2026** (upload target Nov 21). Goal: maximum marks. Working software is mandatory ("if it doesn't run, it isn't evaluated"); AI-tool usage, design patterns, RBAC/security, testing, and third-party integration all score.
- Working style: owner must be able to **explain every line** (viva). Small, individually-tested steps. Explain concepts in plain words; give trade-offs + a recommendation, owner decides. Plan-first in Claude Code (review diffs before applying).

## Repo layout
- `backend/` — Java 21, Spring Boot 3.3.5, Maven, SQLite via plain JDBC.
- `frontend/` — React + Vite. Runs on `http://localhost:5173`.
- `CLAUDE.md` is gitignored (local only).

## Build & run
Backend (terminal 1): `cd backend && mvn spring-boot:run` → `http://localhost:8080`.
Frontend (terminal 2): `cd frontend && npm run dev` → open `http://localhost:5173`.
- **Both must run at once.** Restart the backend after any backend code change (watch for "Port 8080 already in use" → `lsof -ti:8080 | xargs kill -9`). Frontend hot-reloads.
- SQLite file `backend/iitsm.db` (auto-created). Incident IDs continue across restarts — don't delete it.

## Architecture (backend packages)
- `model/` — Incident, IncidentRequest, User→Employee/Technician/Administrator, Service, Category, SlaPolicy; enums Impact, Urgency, Priority, Role, BusinessCriticality. Incident has a `title` field.
- `state/` — **State pattern**: IncidentState (abstract) + 8 concrete states; `IncidentState.fromName(String)` for rehydration.
- `strategy/` — **Strategy**: RuleBasedPriorityStrategy; SkillBased/LoadBased AssignmentStrategy.
- `factory/` — **Factory**: IncidentFactory.
- `observer/` — **Observer**: IncidentEventPublisher + AuditObserver, NotificationObserver; NotificationChannel impls (Console, InApp, and **EmailNotificationChannel = Adapter** wrapping ExternalEmailClient).
- `repository/` — **Repository**: JDBC repos (Incident, Audit, Category, Service, Report); IncidentRow (read-model DTO); DbAuditObserver. `rehydrateFromRow` exists for single-query rebuilds.
- `service/` — IncidentService (**Facade**), TechnicianRecommender, DuplicateDetector.
- `api/` — Application, Backend (wiring + seed), IncidentController, ReportController, LoginController, SecurityConfig, JwtService, JwtAuthFilter, AuthService, ApiExceptionHandler, CreateIncidentRequest.

## Design patterns (6): State, Strategy, Factory, Observer, Repository, Adapter. (Also defensible: Facade = IncidentService, DTO = IncidentRow/IncidentRequest.)

## Core rules
- **Priority** = Impact × Urgency × BusinessCriticality (weights 1–4). ≥32→P1, ≥16→P2, ≥6→P3, else P4. Floor: critical service + impact HIGH/CRITICAL ⇒ ≥P2. ≥50 affected users ⇒ bump one level (P1 stays).
- **SLA** (minutes response/resolution): P1 5/30, P2 15/120, P3 60/480, P4 240/1440. Stamped at creation; uses `Instant` (UTC).

## Auth (Spring Security + JWT + BCrypt)
- `POST /login` {username or email, password} → `{token, username, role}`; bad creds → 401.
- Seeded users, all password **demo123**: asha (EMPLOYEE), ravi (TECHNICIAN), meera (ADMINISTRATOR); also by email e.g. meera@iitsm.com.
- Every endpoint except `/login` needs `Authorization: Bearer <token>`. `/reports/**` requires ADMINISTRATOR.
- JwtAuthFilter verifies the token → sets Spring Security context with `ROLE_<role>`. AuthService hides the account store (in-memory now; swappable to a DB users table later).
- **CORS is enabled inside Spring Security**: `SecurityConfig` has a `CorsConfigurationSource` bean allowing origin `http://localhost:5173` (methods GET/POST/PUT/DELETE/OPTIONS, all headers). The old `CorsConfig` WebMvcConfigurer was **deleted** (Security now owns CORS; keeping both caused duplicate-header errors).

## REST API (all need Bearer token except /login)
- `POST /login`
- `GET /incidents` (filters: status, priority, categoryId, serviceId, technicianId)
- `GET /incidents/{id}`
- `POST /incidents` — body {description, title, serviceId, categoryId, impact, urgency, affectedUsers}; reporter = logged-in user (from JWT).
- `POST /incidents/{id}/{action}` — action ∈ classify, assign, acknowledge, start, resolve, verify, close. Rehydrates from DB if not in the in-memory `live` map (survives restart).
- `GET /incidents/{id}/recommendations` → ranked technicians [{id,name,activeIncidents}].
- `POST /incidents/check-duplicates` {description} → similar [{id,title,status}].
- `GET /reports/overview | /reports/technician-workload | /reports/service-analysis` (ADMINISTRATOR only).

## Frontend integration (approach)
- Base URL `http://localhost:8080`. Login stores `token` (+ role, username) in `localStorage`; every call sends `Authorization: Bearer ${token}`.
- Send `categoryId` (NET/HW/SW/ACC), valid `SVC-1..12`, impact/urgency incl. CRITICAL; keep `title`. Don't send reporterId. Display backend `priority` (P1–P4) — never compute it. Status lifecycle starts at NEW.
- Seeded/enum values: categories NET/HW/SW/ACC; services SVC-1..SVC-12; technicians T1/T2/T3; impact/urgency LOW/MEDIUM/HIGH/CRITICAL; priority P1–P4; status NEW→CLASSIFIED→ASSIGNED→ACKNOWLEDGED→IN_PROGRESS→RESOLVED→VERIFIED→CLOSED.

## Conventions & gotchas
- **Import discipline:** always `model.Category` / `model.Service`; never let the editor auto-import `java.util.Locale.Category` or `java.security.Provider.Service`. Fix-all if it happens:
  `find src/main/java -name "*.java" -exec sed -i '' 's/import java\.util\.Locale\.Category;/import model.Category;/' {} +`
  (`backend/.vscode/settings.json` disables auto-organize-imports to prevent this.)
- Restart backend after every backend change. Keep each change small and explainable. `Main.java` is a console test harness — keep it compiling. Commit messages: plain one-liners (no AI trailers).
- Local AI: **Ollama + llama3.2** is installed and runs on `http://localhost:11434` (free, no key) — for the optional AI auto-triage feature (not yet built; call it with graceful fallback). A deployed version would use a cloud LLM instead.

## Status (Nov 21, 2026 — upload day)
**Backend: done.** Full lifecycle + SQLite persistence + REST API + reports + SLA + exception handling; JWT auth + RBAC + BCrypt; title field; logged-in user as reporter; stable IDs across restarts; DB rehydration; email channel via Adapter (6th pattern); technician-recommendation + duplicate-detection endpoints.

**Integration (in progress):**
- ✅ CORS enabled in Spring Security (CorsConfig deleted).
- ✅ **Login** wired to `POST /login` (App.jsx) — real JWT stored.
- ✅ **Employee dashboard** wired: report → `POST /incidents`, list → `GET /incidents` (filtered to the logged-in reporter), details view. Priority shows P1–P4 (point 6), status tracker starts at NEW (point 7). **Verified end-to-end.**
- ⬜ **Technician dashboard** — still standalone; needs: view assigned incidents (GET /incidents?technicianId=…), advance status via transition endpoints.
- ⬜ **Admin dashboard** — still standalone; needs: view all incidents, reports from /reports/*. Fix: it currently uses `incident.impact` as priority and an impact-keyed SLA table — switch to backend `priority` + deadlines.

**Remaining required:** finish technician + admin integration; project report (incl. 9-question tech-selection, security, tech stack); 15+ test cases (drafted in `docs/test-cases.md`); demo video (3 workflows, both members on camera, named by group number).

**Deferred extras (parked on the task sheet, revisit after integration):**
- #28 Lifecycle loop-backs (reassign / reopen / reclassify) — backward State transitions. Additive.
- #29 Admin-configurable SLA times & priority thresholds — admin-only endpoints; applies to NEW incidents only. Additive.
- AI auto-triage via local Ollama (engine ready).
- Live deployment (frontend on Vercel/Netlify, backend on Render/Railway + Postgres, cloud LLM) — post-deadline / portfolio.

## Where things live
- Full coding task list with status: a Claude Sheet ("I-ITSM — Remaining Coding Tasks").
- API contract for the frontend: generated as `API_CONTRACT.md`.
- Git: `main` branch; owner commits and pushes (plain one-line messages).
