# LLM Gateway

LLM Gateway is a full-stack application for sending authenticated language-model requests through a Spring Boot backend and reviewing per-user usage and budget data in a React dashboard. Provider credentials and database access stay on the backend; the browser communicates only with the gateway API.

## Problem

Applications that call language-model providers directly must each implement provider integration, credential handling, usage tracking, cost estimation, and spending controls. LLM Gateway centralizes those concerns behind one service and provides a user interface for account access, prompt testing, and reviewing recorded usage and budget values.

## Implemented features

- Account registration, login, forgot-password, and reset-password flows.
- JWT-protected gateway API and protected frontend routes.
- Playground for generating responses through the backend. The frontend currently offers `gpt-4.1-mini` and a maximum-token setting.
- Per-user usage history with in-browser search, model/provider filtering, sorting, details, and derived summaries.
- Dashboard metrics and charts calculated from returned usage records, plus backend-supplied budget figures.
- Budget viewing for authenticated users; updating a budget is restricted to `ADMIN` and currently updates the authenticated admin's own budget.
- Backend request validation, budget reservation/settlement, usage persistence, and estimated-cost calculation.

The backend currently integrates with OpenAI. Redis is present as a dependency/configuration, but no active cache or Redis-backed feature is documented as implemented. Model routing, semantic caching, rate limiting, and a backend analytics service are not claimed as available.

## Technology stack

| Area | Technologies |
| --- | --- |
| Backend | Java 17, Spring Boot 3.5, Spring MVC, Spring Security, Spring Data JPA, Maven |
| Persistence | PostgreSQL |
| Provider and auth | OpenAI API, JWT (JJWT), Spring Mail/SMTP |
| Frontend | React, TypeScript, Vite, Tailwind CSS 4, Material UI, React Router, Axios, Recharts |

Dependency versions are recorded in [backend/pom.xml](backend/pom.xml) and [frontend/package.json](frontend/package.json).

## Architecture

```mermaid
flowchart LR
    U[User] -->|Browser| FE[React and TypeScript frontend]
    FE -->|HTTP/JSON; JWT Bearer for protected routes| API[Spring Boot REST API]
    API -->|LLM request| OA[OpenAI API]
    API -->|JPA persistence| DB[(PostgreSQL)]
    API -->|Password reset email| SMTP[Configured SMTP server]
```

### Responsibilities

- **Frontend (`frontend/`)**: authentication screens and tab-scoped session state; protected navigation; Playground; dashboard and usage presentation; client-side filtering/sorting; budget display and role-aware budget form. UI guards are not security controls.
- **Backend (`backend/`)**: REST endpoints, authentication and authorization, input validation, user budget enforcement, provider calls, usage/cost handling, password reset email, and PostgreSQL persistence.
- **PostgreSQL**: stores application data managed through Spring Data JPA.
- **OpenAI and SMTP**: external services called by the backend. The frontend never receives provider or mail credentials.

## Local setup

### Prerequisites

- JDK 17.
- PostgreSQL with a local database named `llm_gateway` (or configure another JDBC URL).
- Node.js `^20.19.0` or `>=22.12.0` and npm.
- OpenAI API credentials and SMTP account/app credentials for the backend flows that use them.

### 1. Configure and start the backend

Create the PostgreSQL database (default name: `llm_gateway`), then use [backend/.env.example](backend/.env.example) as a reference for the required variable names. Spring Boot does **not** load that file automatically: set values in your process environment or IDE run configuration. Never commit actual credentials.

Required environment variables:

| Variable | Purpose |
| --- | --- |
| `DB_PASSWORD` | PostgreSQL password |
| `JWT_SECRET` | Base64-encoded random signing key; configure at least 32 random bytes |
| `OPENAI_API_KEY` | OpenAI API key |
| `MAIL_USERNAME` | SMTP account and password-reset sender address |
| `MAIL_APP_PASSWORD` | SMTP app password |

Optional values, with application defaults:

| Variable | Default |
| --- | --- |
| `DB_URL` | `jdbc:postgresql://localhost:5432/llm_gateway` |
| `DB_USERNAME` | `postgres` |
| `JWT_EXPIRATION` | `86400000` milliseconds |
| `OPENAI_CONNECT_TIMEOUT` | `3s` |
| `OPENAI_RESPONSE_TIMEOUT` | `30s` |
| `FRONTEND_RESET_PASSWORD_URL` | `http://localhost:3000/reset-password` in source; set to `http://localhost:5173/reset-password` for local Vite |
| `SERVER_PORT` | `8080` |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` |

From the repository root:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

On macOS/Linux, use `./mvnw spring-boot:run`. The backend's simple health endpoint is `GET http://localhost:8080/api/v1/health`.

### 2. Configure and start the frontend

In another terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Vite serves the frontend at `http://localhost:5173`. The API base defaults to `http://localhost:8080`. To override it, copy `frontend/.env.example` to `frontend/.env.local` and set `VITE_API_BASE_URL`. `VITE_*` values are shipped to the browser and must never contain secrets.

## Environment and secret handling

- Keep real values in local process/IDE configuration or a deployment secret manager, not in source files or committed `.env` files.
- The `.env.example` files contain local example values and obvious placeholders, not actual credentials; the backend does not automatically load its example file.
- Use a unique random `JWT_SECRET` and HTTPS in deployed environments.
- Configure exact frontend origins in `CORS_ALLOWED_ORIGINS`; wildcard origins are rejected.
- Configure `FRONTEND_RESET_PASSWORD_URL` to the frontend's actual reset-password route.
- Review [backend/README.md](backend/README.md) for backend-specific setup and provider failure behavior.

## API overview

All routes use the `/api/v1` prefix. Protected endpoints require `Authorization: Bearer <JWT>`.

| Method | Path | Access / purpose |
| --- | --- | --- |
| `GET` | `/health` | Public basic health response; does not prove provider/database readiness |
| `POST` | `/auth/register` | Public account registration |
| `POST` | `/auth/login` | Public login; returns JWT and user details |
| `POST` | `/auth/forgot-password` | Public password-reset request |
| `POST` | `/auth/reset-password` | Public reset using the reset token |
| `POST` | `/llm/generate` | Authenticated generation; validates the user's budget |
| `GET` | `/llm/usage` | Authenticated user's usage history |
| `GET` | `/llm/budget` | Authenticated user's budget |
| `POST` | `/llm/budget` | `ADMIN` only; updates the authenticated admin's own budget |
| `GET` | `/test/admin` | `ADMIN` test endpoint |

See the source-reviewed [API contract](frontend/docs/api-contract.md) for request/response fields, error mappings, and verification limits.

## Testing and quality checks

Backend tests:

```powershell
cd backend
.\mvnw.cmd test
```

Some backend context/integration tests require a configured PostgreSQL instance and `DB_PASSWORD`. Provide the other required environment values needed for Spring context startup as indicated by the test setup.

Frontend checks:

```powershell
cd frontend
npm ci
npm run lint
npm run build
```

The frontend package currently defines lint/build scripts but no automated frontend test script.

## Security considerations

- Never put OpenAI keys, database passwords, JWT signing keys, SMTP credentials, or other secrets in frontend code or `VITE_*` configuration.
- Frontend JWT state is stored in tab-scoped `sessionStorage`, which is accessible to JavaScript in the page; it is not equivalent to an HttpOnly cookie. Protect against XSS and use HTTPS in deployments.
- The backend currently has no token refresh, logout, or revocation endpoint. Frontend logout clears local state only; it cannot revoke an already-issued JWT.
- CORS is restricted to explicit configured origins, `GET`/`POST`/`OPTIONS`, and the `Authorization`/`Content-Type` headers.
- Password reset uses `MAIL_USERNAME` as both the SMTP account and sender address; configure it with the approved sender identity for the SMTP provider.
- JPA is configured with `ddl-auto=update`; review database migration and schema-change policy before production use.
- SQL statement logging is enabled by `spring.jpa.show-sql=true`; review/disable it for production as appropriate.
- A provider response timeout or server failure can leave a request outcome uncertain. The backend does not automatically retry such generation requests.

## Screenshots

Screenshots are not included yet. Add reviewed, non-sensitive captures before publication.

- **Dashboard:** _Screenshot placeholder — add `docs/images/dashboard.png` when available._
- **Playground:** _Screenshot placeholder — add `docs/images/playground.png` when available._
- **Usage history:** _Screenshot placeholder — add `docs/images/usage-history.png` when available._

## Documentation

- [Backend setup and configuration](backend/README.md)
- [Frontend setup](frontend/README.md)
- [Project overview](frontend/docs/project-overview.md)
- [Architecture](frontend/docs/architecture.md)
- [API contract](frontend/docs/api-contract.md)
- [Frontend requirements](frontend/docs/requirements.md)
- [Backend authentication notes](backend/docs/notion-notes/authentication-and-rbac.md)
- [Backend LLM and usage notes](backend/docs/notion-notes/llm-integration-and-usage-tracking.md)

## Publication status

Documentation preparation does not establish that the application is production-ready. Before a public release, review the open items called out in this README and the API contract, verify all flows against configured services, and add screenshots, a license, and any project-specific contribution/support policies as appropriate.
