# LLM Gateway Frontend

React and TypeScript web application for the LLM Gateway. It provides public account-access and password-reset screens, plus an authenticated dashboard, Playground, usage history, and budget view.

## Requirements

- Node.js `^20.19.0` or `>=22.12.0`.
- npm.
- The backend running at `http://localhost:8080` for API-backed workflows.
- Backend PostgreSQL, OpenAI, JWT, and SMTP configuration for the corresponding end-to-end flows.

## Install and run

```bash
npm ci
npm run dev
```

Vite serves the app at `http://localhost:5173` by default. The shared Axios client uses `http://localhost:8080` unless `VITE_API_BASE_URL` is set. To override it, copy `.env.example` to `.env.local` and set the public backend base URL. Vite exposes `VITE_*` values to browser code; do not put secrets in them.

For local password reset emails, configure the backend's `FRONTEND_RESET_PASSWORD_URL` as `http://localhost:5173/reset-password`.

## Implemented screens and behavior

- **Login and registration:** Call backend auth endpoints. Authenticated state is stored in tab-scoped `sessionStorage`; the shared API client attaches the Bearer token and clears local state after an authenticated `401`.
- **Forgot/reset password:** Submit email and reset-token/password requests to the backend.
- **Dashboard:** Summarizes data derived in the browser from the usage-history and budget APIs. Charts are client-side grouping, not a backend analytics service.
- **Playground:** Submits prompts to the backend, supports the configured `gpt-4.1-mini` model and `maxTokens`, and displays gateway results and request insights. The browser does not call OpenAI directly.
- **Usage history:** Loads the authenticated user's returned records and supports client-side search, model/provider filters, sorting, details, and derived totals. The API does not provide pagination or server-side filters.
- **Budget:** Displays the authenticated user's backend-reported budget. Updating it is shown only for `ADMIN`; the current backend operation updates that admin's own budget.

Frontend route guards are navigation UX only; backend authorization is authoritative. The backend has no refresh/logout/revocation endpoint, so signing out clears browser state but does not revoke a JWT.

## Scripts

```bash
npm run dev      # Start Vite development server
npm run build    # TypeScript project build and Vite production build
npm run preview  # Preview production assets locally
npm run lint     # Run ESLint
```

There is currently no frontend automated test script or configured test runner.

## Project structure

- `src/pages/` contains the implemented account, dashboard, Playground, usage, and budget screens.
- `src/routes/` defines public and authenticated frontend routes.
- `src/contexts/` and `src/services/authSession.ts` manage tab-scoped authentication state.
- `src/services/` contains shared Axios setup and API operations.
- `src/types/` contains frontend request/response types.
- `docs/` contains the project overview, architecture, API contract, requirements, design guidance, and development plan.

See the [architecture](docs/architecture.md), [API contract](docs/api-contract.md), and [requirements](docs/requirements.md). Never place backend or provider secrets in frontend files or `VITE_*` variables.
