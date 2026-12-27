# LLM Gateway Frontend Requirements

## Requirement Status and Source of Truth

This document records product requirements and open decisions; it is not a feature-completion checklist. Implemented UI behavior is summarized in the repository [README](../../README.md) and [`project-overview.md`](project-overview.md). Backend endpoint and DTO details are recorded in the source-reviewed [`api-contract.md`](api-contract.md).

Backend capabilities are identified from current source. Source review does not equal runtime or deployed end-to-end verification; see the API contract's verification checklist for the remaining runtime checks.

Unresolved product decisions are marked **TBD**; those markers do not mean the backend endpoint/DTO contract is unknown. Use the API contract for source-established paths, fields, constraints, and authorization. Source review still requires runtime verification before release.

## 1. Introduction and Scope

LLM Gateway is a centralized AI gateway platform that allows applications to communicate with LLM providers through a managed backend. This frontend is a professional SaaS-style dashboard for account access, prompt submission, request and usage review, and monthly budget management.

The frontend uses React and TypeScript with Vite, Tailwind CSS, Material UI, Axios, React Router, and Recharts. The application currently includes account access, dashboard, Playground, usage history, and budget views; see the project overview for behavior and limits.

In scope are the Authentication, Dashboard, LLM Playground, Usage History, and Budget Management modules. The frontend presents information and collects user input; the Spring Boot backend remains responsible for authentication enforcement, role authorization, gateway rules, provider integration, budget validation, usage and cost processing, and persistence.

The backend capabilities include registration and login, JWT authentication and role-based authorization, password recovery/reset, OpenAI integration, LLM request/response handling, token usage tracking, estimated cost calculation, user-specific monthly budgets, budget validation before provider calls, and PostgreSQL persistence. Contract details and authorization boundaries are in [`api-contract.md`](api-contract.md).

Redis semantic caching, intelligent model routing, rate limiting, and backend monitoring/analytics are not evidenced as implemented capabilities. Dashboard summaries are currently calculated in the browser from the usage-history response and budget API; this does not imply a backend analytics service.

## 2. User Roles and Access

| Role or actor | Requirements |
|---|---|
| Unauthenticated visitor | May use the public registration, login, forgot-password, and reset-password routes. |
| Authenticated user | May use only features and data the backend authorizes for that user. Usage and budgets are user-specific according to the project overview. |
| `USER` | Default registration role; authenticated routes are still governed by backend authorization. |
| `ADMIN` | Can call the ADMIN-restricted budget update and admin test endpoint. The budget update currently targets the authenticated admin's own budget. |

| ID | Requirement | Basis |
|---|---|---|
| ACCESS-001 | The frontend shall treat backend authentication and authorization decisions as authoritative. Client-side route guards may support navigation but shall not be treated as access control. | Confirmed backend capability; frontend requirement |
| ACCESS-002 | The frontend shall not expose protected views or user-specific data as accessible when the backend reports that access is absent or denied. | Frontend requirement |
| ACCESS-003 | The frontend shall not infer a user's role or permissions from registration status. Role-specific UI is a convenience only; backend authorization remains authoritative. | Frontend requirement |
| ACCESS-004 | The frontend shall persist the login session in tab-scoped `sessionStorage`, transmit the JWT in the Authorization Bearer header, clear it on logout or authenticated 401 responses, and rely on backend validation for token expiry and authorization. | Confirmed backend JWT contract; frontend storage choice |

## 3. Functional Requirements

### Registration and Login

**Confirmed backend capability:** Registration and login are supported with JWT authentication and role-based authorization. The frontend stores the login response in tab-scoped `sessionStorage`; endpoint details are in [`api-contract.md`](api-contract.md).

| ID | Requirement | Basis |
|---|---|---|
| AUTH-001 | The frontend shall collect the registration fields required by the backend contract and display backend validation or registration errors. | Implemented; see API contract |
| AUTH-002 | The frontend shall provide a login experience and submit credentials only according to the verified backend contract. | Confirmed capability; frontend requirement |
| AUTH-003 | On successful login, the frontend shall persist the returned JWT in tab-scoped `sessionStorage`, send it as a Bearer token, and navigate to the requested or default protected view. | Implemented; frontend storage choice |
| AUTH-004 | The frontend shall show an actionable failure state for rejected registration or login without exposing secrets or internal implementation details. | Frontend requirement |
| AUTH-005 | The frontend shall not imply successful authentication until the backend confirms it. | Frontend requirement |
| AUTH-006 | Logout clears the frontend's local session. The backend currently has no logout/revocation endpoint, so an issued JWT is not revoked. | Implemented; backend limitation |

### Forgot and Reset Password

**Confirmed backend capability:** The public forgot-password endpoint sends a reset email when applicable; reset tokens expire after 15 minutes and are single-use. The frontend has matching request and reset pages. Runtime email delivery still requires verification.

| ID | Requirement | Basis |
|---|---|---|
| AUTH-007 | The frontend shall submit a validated email address to the backend forgot-password endpoint and show the backend's account-safe completion response. | Implemented; see API contract |
| AUTH-008 | The frontend shall accept the reset token and new password in the backend-supported reset flow. | Implemented; see API contract |
| AUTH-009 | The frontend shall communicate request completion without claiming that an account or password was changed unless the backend confirms the outcome. | Frontend requirement |
| AUTH-010 | Invalid, expired, or already-used reset tokens shall produce a clear recovery path. The frontend maps the backend's known invalid/expired-token failure; verify user-facing behavior with running services before release. | Implemented; runtime verification open |

### Dashboard

**Confirmed backend capability:** The backend tracks token usage, calculates estimated costs, and returns user-specific monthly budget values. The frontend derives summary metrics and date-grouped charts from the full usage-history response; there is no dashboard aggregation endpoint or backend analytics service.

| ID | Requirement | Basis |
|---|---|---|
| DASH-001 | The dashboard shall label request, token, and cost totals as derived from returned usage records and display budget values from the backend. | Implemented |
| DASH-002 | Usage and budget values shown on the dashboard shall match authoritative backend data. The frontend shall not silently replace missing or failed values with estimates. | Confirmed backend responsibility; frontend requirement |
| DASH-003 | Each displayed metric shall have a clear label and unit. Current dashboard totals cover all usage records returned by the API; a product-selected date range is not implemented. | Implemented / product decision open |
| DASH-004 | The dashboard shall not present planned monitoring or analytics capabilities as available. | Planned capability boundary |
| DASH-005 | Charts may use Recharts when appropriate, but shall visualize only verified data and shall include a readable non-chart representation or equivalent accessible summary. | Frontend vision; frontend requirement |

### LLM Playground

**Confirmed backend capability:** The backend handles LLM requests through OpenAI and validates the user's budget before a provider call. The frontend offers `gpt-4.1-mini`; the request accepts `maxTokens` from 1 through 1000, defaulting to 500 in the backend.

| ID | Requirement | Basis |
|---|---|---|
| PLAY-001 | The frontend shall provide a prompt submission experience that sends requests according to the verified backend contract. | Confirmed capability; frontend requirement |
| PLAY-002 | The frontend currently offers only `gpt-4.1-mini`; it shall not imply there is a backend model-list endpoint or intelligent model routing. | Implemented; planned capability boundary |
| PLAY-003 | The frontend shall display the response returned by the backend without presenting an unconfirmed provider response shape as guaranteed. | Confirmed capability; frontend requirement |
| PLAY-004 | The frontend shall communicate that a request is in progress and prevent accidental duplicate submissions while the same submission is pending, where practical. | Frontend requirement |
| PLAY-005 | If the backend rejects a request during budget validation, the frontend shall display the failure and shall not imply a provider response was generated. | Implemented; see API contract error mapping |
| PLAY-006 | The frontend shall display token usage and estimated cost returned by the generation endpoint and label request latency as client-measured. | Implemented |
| PLAY-007 | Prompt retention, editing after submission, response copying, and history behavior are TBD and shall not be assumed as backend capabilities. | TBD |

### Usage History

**Confirmed backend capability:** Token usage is tracked and the authenticated user's history endpoint returns records newest first. The frontend filters and sorts the loaded records locally; the endpoint does not expose pagination or query filters.

| ID | Requirement | Basis |
|---|---|---|
| USAGE-001 | The frontend shall show the authenticated user's returned usage records and the fields in the API contract. | Implemented |
| USAGE-002 | The frontend shall present usage data only for the authenticated user's authorized scope as enforced by the backend. | Confirmed user-specific capability; frontend requirement |
| USAGE-003 | Token counts and estimated costs shall be displayed with labels and units consistent with backend meanings. | Confirmed capability; formatting TBD |
| USAGE-004 | The frontend supports client-side search by model/provider, model and provider filters, and date/cost sorting over the loaded response. Server-side pagination, date-range filters, and export are not implemented. | Implemented / out of current scope |
| USAGE-005 | If no records are returned, the view shall distinguish a confirmed empty history from a failed or unavailable request. | Frontend requirement |

### Budget Management

**Confirmed backend capability:** Authenticated users can read their own monthly budget. `ADMIN` can post a monthly limit, but the current endpoint updates the authenticated admin's own budget; the backend enforces budget checks before provider calls.

| ID | Requirement | Basis |
|---|---|---|
| BUDGET-001 | The frontend shall show the authenticated user's budget; only ADMIN accounts may submit an update through the current endpoint. | Implemented; see API contract |
| BUDGET-002 | The frontend shall display the user's budget status and related values from authoritative backend data. | Confirmed capability; frontend requirement |
| BUDGET-003 | The frontend shall not treat a client-side budget check as authoritative; the backend decision before provider calls is final. | Confirmed backend capability; frontend requirement |
| BUDGET-004 | Budget edits shall show success only after backend confirmation and shall communicate rejected or failed changes clearly. | Frontend requirement |
| BUDGET-005 | Currency, budget period boundaries, precision, and any threshold or warning behavior are TBD and must follow verified product and backend rules. | TBD |

## 4. Non-Functional Requirements

### Security

| ID | Requirement | Basis |
|---|---|---|
| NFR-SEC-001 | The frontend shall send the backend-issued JWT in the Authorization Bearer header for protected API requests. | Implemented; see API contract |
| NFR-SEC-002 | Authorization shall be enforced by the backend. Frontend visibility controls shall not be relied on to protect data or operations. | Confirmed backend capability |
| NFR-SEC-003 | Provider credentials, backend secrets, and private credentials shall not be embedded in frontend source or browser-delivered assets. | Frontend requirement |
| NFR-SEC-004 | The frontend shall avoid exposing sensitive values in user-facing errors, URLs, or logs. Data minimization and logging policy details are TBD. | Frontend requirement; TBD |
| NFR-SEC-005 | The frontend shall keep the JWT in tab-scoped `sessionStorage`, never log it, clear it on logout or authenticated 401 responses, and use HTTPS in deployed environments. | Frontend storage decision; backend validates JWT |

### Performance

| ID | Requirement | Basis |
|---|---|---|
| NFR-PERF-001 | The frontend shall provide visible feedback during operations whose completion depends on backend or provider response time. | Frontend requirement |
| NFR-PERF-002 | Frontend bundle-size, initial-render, and interaction performance targets are TBD and shall be established before release. | TBD |
| NFR-PERF-003 | The frontend shall not claim that semantic caching or model routing improves response time; these capabilities are planned, not current. | Planned capability boundary |

### Responsiveness

| ID | Requirement | Basis |
|---|---|---|
| NFR-RESP-001 | Core authentication, dashboard, playground, history, and budget experiences shall adapt to supported screen sizes without loss of essential function. | Frontend requirement |
| NFR-RESP-002 | Supported viewport breakpoints and device/browser matrix are TBD. | TBD |

### Accessibility

| ID | Requirement | Basis |
|---|---|---|
| NFR-A11Y-001 | Forms and interactive controls shall have programmatically associated labels, keyboard operation, and visible focus indication. | Frontend requirement |
| NFR-A11Y-002 | Status and validation feedback shall be perceivable without relying on color alone. | Frontend requirement |
| NFR-A11Y-003 | Charts and visual summaries shall provide an accessible text or tabular equivalent for the information they convey. | Frontend requirement |
| NFR-A11Y-004 | Accessibility conformance target and testing approach are TBD. | TBD |

### Maintainability

| ID | Requirement | Basis |
|---|---|---|
| NFR-MAINT-001 | The frontend shall use the stated React and TypeScript direction and follow documented project conventions as they are established. | Frontend vision |
| NFR-MAINT-002 | API communication shall use the stated Axios direction and be based on the reviewed backend contract; endpoint and data definitions shall not be duplicated as guesses across UI modules. | Frontend vision; frontend requirement |
| NFR-MAINT-003 | Routing shall use the stated React Router direction, with access behavior aligned to backend authorization. | Frontend vision |
| NFR-MAINT-004 | Tailwind CSS shall be the styling direction; Material UI may be used where appropriate, with a documented approach to avoid inconsistent or conflicting UI patterns. | Frontend vision; decision TBD |
| NFR-MAINT-005 | Dependencies shall be limited to those needed for approved requirements. Recharts use shall be limited to appropriate verified-data visualizations. | Frontend vision; frontend requirement |

### Error Handling

| ID | Requirement | Basis |
|---|---|---|
| NFR-ERR-001 | The frontend shall distinguish validation feedback, authentication failure, provider/request failure, and unexpected failure where the backend response provides enough information. | Implemented; runtime verification open |
| NFR-ERR-002 | Error messages shall be clear and actionable while avoiding secrets, stack traces, and unsupported claims about the cause. | Frontend requirement |
| NFR-ERR-003 | A failed request shall not be presented as successful or cause stale data to appear as newly confirmed data. | Frontend requirement |
| NFR-ERR-004 | Retry behavior shall be offered only when safe for the operation and consistent with the verified contract. | Frontend requirement; TBD |

## 5. Validation Requirements

Validation shall prevent avoidable malformed submissions while preserving backend authority. Backend DTO constraints are listed in [`api-contract.md`](api-contract.md); any additional client-side limits must be explicit product decisions, not guesses.

| ID | Requirement | Applies to |
|---|---|---|
| VAL-001 | The frontend shall validate required input presence and basic input format when those rules are confirmed by the backend contract. | Registration, login, password recovery/reset |
| VAL-002 | The frontend shall validate prompt input according to confirmed backend requirements and shall not invent model or prompt constraints. | Playground |
| VAL-003 | The frontend shall validate budget values according to confirmed backend constraints, including supported numeric format and boundaries. | Budget Management |
| VAL-004 | The frontend shall show validation feedback adjacent to the relevant input and make it accessible to assistive technology. | All forms |
| VAL-005 | Backend validation errors shall be handled and displayed according to the verified error contract; client validation shall not replace server validation. | All API-backed forms |
| VAL-006 | The frontend shall avoid discarding valid user input after a recoverable submission failure unless security or product requirements require clearing it. | Forms and Playground |

## 6. Loading, Empty, Success, and Failure States

| ID | Requirement | State expectations |
|---|---|---|
| STATE-001 | Each asynchronous screen or action shall expose a loading state and prevent confusing duplicate actions while the request is pending where practical. | Loading |
| STATE-002 | A successful response shall be presented only after backend confirmation; displayed values shall reflect the response or verified contract. | Success |
| STATE-003 | A confirmed absence of data shall be presented as an empty state with an appropriate next step where one is known. | Empty |
| STATE-004 | An unavailable, unauthorized, or failed data request shall not be presented as an empty result. | Failure / Empty distinction |
| STATE-005 | Failure states shall explain the result in user-facing language and provide a safe next action when one is supported. | Failure |
| STATE-006 | Authentication, dashboard, playground, usage history, and budget flows shall each define relevant loading, empty, success, and failure states before release. | All modules |
| STATE-007 | Exact state copy, retry policy, and treatment of partially available dashboard data are TBD. | TBD |

## 7. Acceptance Criteria for Each Module

Acceptance criteria below apply once the corresponding API contract and module scope are confirmed. They do not define unverified endpoint behavior.

### Authentication

- Registration and login provide the input and submission flow required by the verified contract.
- A successful backend authentication result is handled according to the confirmed JWT lifecycle; protected navigation is not based on an assumed token format or role.
- Invalid submissions and backend rejections are clearly surfaced without exposing sensitive details.
- Forgot-password and reset-password flows reflect the verified backend process and show completion only when supported by the backend result.
- Access restrictions are enforced by the backend; no admin access is assumed for every registered user.

### Dashboard

- The dashboard displays only metrics backed by confirmed data sources.
- Usage and budget values match authoritative backend results and use verified units and periods.
- Missing or failed dashboard data is not shown as zero or as a confirmed empty state unless the backend confirms that interpretation.
- No UI labels or charts imply implemented analytics, semantic caching, routing, or rate limiting.

### LLM Playground

- A user can submit a prompt using the verified request contract and see pending feedback while it is processed.
- Model choices, if presented, are limited to those confirmed as supported for selection.
- A successful backend response is displayed, with usage or cost only where contract-supported.
- Backend budget rejection or another failure is communicated as a failure and not as a generated response.
- Repeated clicks while a request is pending do not unintentionally create duplicate submissions where practical.

### Usage History

- The view renders only contract-supported history data for the authorized user.
- Token usage and estimated cost use backend meanings, units, and formatting rules.
- A confirmed empty history is distinguishable from loading, authorization denial, and request failure.
- Any filtering, sorting, pagination, or export behavior is included only if its implementation and data behavior are confirmed.

### Budget Management

- The user can view and configure budgets only to the extent supported by the verified backend contract.
- Displayed budget status is sourced from backend data.
- Budget changes show success only after backend confirmation; rejected or failed changes are communicated clearly.
- The UI does not substitute its own budget decision for backend validation before provider calls.

## 8. Dependencies and Open Questions

### Dependencies

- The source-reviewed backend API contract covering authentication, password recovery/reset, LLM requests, usage data, and budget operations. Runtime verification remains open.
- A confirmed API base URL and environment configuration for local and deployed frontend environments.
- Production security policy, including XSS protections and the JWT lifecycle beyond the current no-refresh/no-revocation behavior.
- Frontend toolchain and project conventions consistent with the implemented React, TypeScript, Vite, Tailwind CSS, Material UI, Axios, React Router, and Recharts stack.
- Backend availability and configuration for PostgreSQL-backed capabilities; PostgreSQL remains a backend responsibility.

### Open Questions (TBD)

- When will each API flow be verified against a running backend and actual configured provider/mail services?
- Will the backend expose a model list or support models beyond the current configured `gpt-4.1-mini` option?
- What product time range should dashboard summaries represent? Current summaries use all records returned by the usage endpoint.
- Should budget administration target other users? The current update endpoint only targets the authenticated ADMIN's own budget.
- What production XSS protections and token lifecycle monitoring will accompany the chosen `sessionStorage` strategy? The backend currently has no refresh or revocation endpoint.
- What are the supported browsers, responsive breakpoints, accessibility conformance target, and localization needs?
- What performance targets and release verification checks should be adopted?
- Which planned capabilities—Redis semantic caching, intelligent model routing, rate limiting, monitoring, and analytics—will be implemented, and how will their availability be exposed when they are ready?
