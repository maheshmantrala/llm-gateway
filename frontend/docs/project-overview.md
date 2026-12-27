# LLM Gateway: Project Overview

## Purpose and problem

LLM Gateway is a full-stack application that centralizes authenticated language-model requests and provides a dashboard for reviewing usage and budgets. Without a gateway, each calling application must separately manage provider communication, credentials, usage/cost reporting, and spending controls. This repository places those shared responsibilities behind a Spring Boot API and offers a browser interface for account access, prompt testing, and usage review.

The gateway does not implement customer-support, document-processing, or other downstream application workflows. Those are illustrative use cases for a managed LLM API, not features of this repository.

## Implemented capabilities

### Backend (`backend/`)

- Registration and login, JWT authentication, and role-based authorization.
- Forgot-password and reset-password flows using SMTP.
- LLM generation through the configured OpenAI provider.
- Prompt and token-limit validation, user budget checks and reservations, usage recording, and estimated-cost calculation.
- User-specific monthly budget lookup and an ADMIN-only budget update operation.
- PostgreSQL persistence through Spring Data JPA.

The current configured provider model is `gpt-4.1-mini`; the frontend offers that one model. Redis is included as a dependency and has local host/port properties, but no active Redis-backed gateway feature is evidenced in current service code. Semantic caching, intelligent model routing, rate limiting, and a backend analytics service are not implemented features claimed here.

### Frontend (`frontend/`)

- Registration, login, forgot-password, and reset-password pages connected to backend auth endpoints.
- Protected dashboard, Playground, usage, and budget routes.
- Playground generation request form with `gpt-4.1-mini` and a `maxTokens` setting; displays the backend response, usage/cost fields, and client-measured request latency.
- Dashboard summary metrics and usage charts derived in the browser from the usage-history response; budget values come from the backend budget endpoint.
- Usage history with client-side search, model/provider filtering, sorting, details, and derived totals. These controls operate on the loaded response; they are not server-side filtering or pagination.
- Budget viewing for the signed-in user and an update form for `ADMIN` accounts.

The current backend budget update endpoint uses the authenticated principal's ID and has no target-user field. Therefore, its ADMIN-only update operation updates that admin's own budget. Frontend route protection improves navigation but does not replace server-side authorization.

## Technology

- **Backend:** Java 17, Spring Boot 3.5, Spring MVC, Spring Security, Spring Data JPA, Maven, JJWT, Spring Mail.
- **Database:** PostgreSQL.
- **Provider:** OpenAI API.
- **Frontend:** React, TypeScript, Vite, Tailwind CSS 4, Material UI, React Router, Axios, and Recharts.

See the root [README](../../README.md) for setup, scripts, API overview, and release notes.

## Architecture and responsibilities

```mermaid
flowchart LR
    U[User] -->|Browser| FE[React frontend]
    FE -->|JSON API; JWT Bearer on protected routes| BE[Spring Boot backend]
    BE -->|Generation| OA[OpenAI]
    BE -->|Persistence| PG[(PostgreSQL)]
    BE -->|Password reset email| SMTP[SMTP server]
```

- **Frontend:** renders routes and views, performs presentation-only validation/aggregation/filtering, holds the current tab's auth session, and calls the gateway API.
- **Backend:** owns authentication, authorization, authoritative validation and budget enforcement, provider calls, usage/cost handling, reset email, and persistence.
- **External services:** OpenAI and SMTP are accessed by the backend; the browser does not connect to either directly.

## Request flow

1. A signed-in user submits a prompt from the Playground.
2. The frontend sends `POST /api/v1/llm/generate` with the JWT Bearer header.
3. The backend validates the request and reserves budget before calling the configured provider.
4. On success, the backend calculates the cost from configured model pricing, records usage, settles the reservation, and returns a response.
5. The frontend displays the response. Usage and budget views load the corresponding authenticated APIs.

Provider response timeouts and some provider/server failures are treated as uncertain outcomes; generation calls are not automatically retried. See the [API contract](api-contract.md) for source-based endpoint, authorization, DTO, error, and verification details.

## Boundaries and verification

- API paths and request/response behavior are documented in [API contract](api-contract.md), based on checked-in backend source. That source review is not the same as runtime or deployed end-to-end verification.
- The frontend stores the JWT in tab-scoped `sessionStorage`. The backend currently provides no refresh, logout, or revocation endpoint.
- Budget update authorization and target-user behavior are limited as described above; do not imply that admins can update another user's budget.
- The README and implementation describe current functionality. [Requirements](requirements.md), [UI design guidelines](ui-design-guidelines.md), and [development plan](development-plan.md) also retain forward-looking product/planning items; those items are not proof that a feature exists.
