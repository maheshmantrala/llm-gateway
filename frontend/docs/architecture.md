# LLM Gateway Architecture

## Current architecture

The repository contains both the React frontend and Spring Boot backend. The browser calls the backend API; only the backend communicates with OpenAI, SMTP, and PostgreSQL.

```mermaid
flowchart LR
    User[User] -->|Browser| UI[React + TypeScript frontend]
    UI -->|HTTP/JSON; Bearer JWT for protected operations| API[Spring Boot REST API]
    API -->|Chat completion| OpenAI[OpenAI API]
    API -->|Spring Mail| SMTP[SMTP server]
    API -->|Spring Data JPA| DB[(PostgreSQL)]
```

The source configuration also includes Spring Data Redis and local Redis host/port properties. Current application code does not establish an active Redis feature, so Redis is not shown as a live runtime dependency in the diagram.

## Responsibilities

### Frontend

- Public routes: login, registration, forgot password, and reset password.
- Protected routes: dashboard, Playground, usage history, and budget view.
- Client-side presentation, validation, aggregation, charting, usage filtering/sorting, and interaction state.
- Shared Axios client reads `VITE_API_BASE_URL` (defaults to `http://localhost:8080`), attaches the current Bearer token, and dispatches an auth event for authenticated `401` responses.
- Authentication state is shared through React Context and stored in tab-scoped `sessionStorage`.

Client-side role checks and protected routes are navigation behavior only. Backend authorization is authoritative.

### Backend

- REST controllers under `/api/v1` with stateless JWT authentication.
- Account access and password reset, including SMTP email delivery.
- LLM request validation and OpenAI provider integration.
- Budget validation/reservation/settlement, usage and estimated-cost persistence, and user-specific API responses.
- PostgreSQL persistence using Spring Data JPA.

## Frontend structure

```text
frontend/src/
├── common/                 # Shared authentication shell and fields
├── components/             # Sidebar and top bar
├── contexts/               # Authentication context
├── layout/                 # Authenticated application layout
├── pages/
│   ├── Budget/
│   ├── Dashboard/
│   ├── ForgotPassword/
│   ├── Login/
│   ├── Playground/
│   ├── Register/
│   ├── ResetPassword/
│   └── Usage/
├── routes/                 # Public and protected route composition
├── services/               # Axios, auth, dashboard, and Playground API calls
├── types/                  # API-facing frontend types
└── utils/                  # Auth validation and route redirect helpers
```

The page areas are implemented and call the API; they are not placeholder routes. Dashboard metrics and charts are derived client-side from the loaded usage records, not from a backend analytics endpoint. Usage search/filter/sort is also client-side over the returned collection; the current API has no paging or query filters.

## Authentication and authorization

- Public auth endpoints return JWT data in the login response. The frontend stores the response in `sessionStorage` for the current browser tab and sends `Authorization: Bearer <JWT>` for protected API requests.
- Authenticated `401` responses clear local session state and navigate to login. Frontend logout clears local state only.
- No token refresh, logout, or revocation endpoint is currently mapped in the backend.
- `POST /api/v1/llm/budget` is ADMIN-only; `GET /api/v1/llm/budget` and the generation/usage routes require authentication. The update controller derives the budget owner from the caller's principal, so an admin can only update their own budget with the current API.
- The security filter is stateless and CORS is configured for explicit origins, `GET`/`POST`/`OPTIONS`, and `Authorization`/`Content-Type` headers. Credentials are disabled.

See the [API contract](api-contract.md) for full endpoint authorization and source-level response details.

## Data and provider flow

For generation, the frontend sends a prompt, model, and maximum-token setting. The backend validates the request and budget, reserves funds, calls OpenAI, records token usage and estimated cost, settles the reservation, and returns the result. Uncertain provider outcomes may retain a reservation as `UNKNOWN`; requests are not automatically retried.

The frontend currently offers only `gpt-4.1-mini`. There is no model-list endpoint. Cost pricing is configured on the backend, so provider keys and pricing authority stay server-side.

## Configuration and security

- `VITE_API_BASE_URL` is public browser configuration; it must not contain credentials.
- Backend secrets (`DB_PASSWORD`, `JWT_SECRET`, `OPENAI_API_KEY`, `MAIL_USERNAME`, and `MAIL_APP_PASSWORD`) are supplied through process environment or a secret manager. Backend `.env.example` is a reference and is not automatically loaded.
- Configure exact local/deployed origins through `CORS_ALLOWED_ORIGINS`; wildcard origins are rejected.
- `sessionStorage` is accessible to JavaScript and therefore vulnerable to token theft if the page has an XSS issue. It does not provide HttpOnly-cookie protection.
- Password reset email uses `MAIL_USERNAME` as its sender address; configure an approved product sender identity for the SMTP account.
- JPA uses `ddl-auto=update`; a production schema migration policy remains to be established.

## Validation and testing

The frontend package provides `npm run lint` and `npm run build`; no frontend test runner is currently configured. Backend tests run with `./mvnw test` (Windows: `mvnw.cmd test`); tests that start Spring or use persistence require appropriate environment configuration and, where applicable, PostgreSQL.

This architecture is source-reviewed, not a deployment diagram. No hosting platform, production URL, or deployed end-to-end verification is implied.

## Not currently represented as implemented

The presence of Redis dependencies/configuration does not establish semantic caching. Intelligent model routing, rate limiting, and backend analytics are not evidenced as implemented capabilities. Any future integration must remain backend-owned and be documented only after implementation and contract review.
