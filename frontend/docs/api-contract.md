# LLM Gateway API Contract

## Status and Evidence

This document describes the backend source checked into this repository under `backend/`, including controllers, request/response DTOs, security configuration, services, exception handlers, application properties, and checked-in tests. Source findings below do not by themselves prove runtime or deployed HTTP behavior.

Evidence is separated into:

- **Source finding:** behavior directly established by current source. This does not by itself prove an end-to-end HTTP result.
- **Automated test evidence:** backend test source and existing Surefire reports were inspected. This task did not execute the test suite. The existing reports are evidence of a prior run, but do not by themselves prove that the run used the exact current source snapshot.
- **Postman / end-to-end evidence:** no Postman run or browser/API end-to-end result was available in the inspected project. None is claimed below.

Where exact JSON serialization, a Spring Security default response, or runtime behavior is not established by source or available report evidence, it is marked **NOT VERIFIED**. This document records source-level behavior; complete the open runtime checks before treating the API as release-verified.

## Base URL and Common Headers

- Backend listens on `${SERVER_PORT:8080}` in current `application.properties`; local default origin is `http://localhost:8080`.
- JSON request bodies use `Content-Type: application/json` for controller methods accepting `@RequestBody`.
- Protected requests use `Authorization: Bearer <JWT>`. No particular `Accept` header is required by controller source.
- CORS is configured by Spring Security. See [CORS Configuration](#cors-configuration).

## Authentication and Authorization

`SecurityConfig` disables CSRF, configures stateless sessions, permits `GET /api/v1/health` and the four `/api/v1/auth/...` routes, permits `OPTIONS /**`, and requires authentication for other requests. `JwtAuthenticationFilter` reads the `Authorization` Bearer header, extracts the email subject from the JWT, loads the user, and assigns `ROLE_` plus the stored role. The filter skips CORS preflight requests.

`JwtService` generates a signed token with email subject, issued-at, and expiration claims. The current default expiration is `${JWT_EXPIRATION:86400000}` milliseconds. No refresh, logout, or revocation endpoint is mapped in the inspected controllers. The backend contract does not define browser storage; the frontend currently uses tab-scoped `sessionStorage` for reload persistence and sends the token in the Authorization Bearer header.

Method security is enabled. Explicit role restrictions found:

- `GET /api/v1/test/admin`: `ADMIN` only.
- `POST /api/v1/llm/budget`: `ADMIN` only.

`GET /api/v1/llm/budget` and the LLM usage/generation routes have no specific role annotation; they require authentication. These controllers derive the user ID from the authenticated principal.

### Request and Response DTO Fields

Types below describe Java DTO fields and their JSON-level primitive/object categories. Exact number precision and date/time serialization require runtime verification.

| DTO | Fields and types | Source constraints/defaults |
|---|---|---|
| `RegisterRequest` | `name: string`, `email: string`, `password: string` | All nonblank; email format; password minimum 8 characters. |
| `LoginRequest` | `email: string`, `password: string` | Both nonblank; email format. |
| `LoginResponse` | `token: string`, `tokenType: string`, `userId: integer (Long)`, `name: string`, `email: string`, `role: string` | `tokenType` defaults to `Bearer`; login populates remaining fields. |
| `UserResponse` | `id: integer (Long)`, `name: string`, `email: string`, `role: string` | Registration response. Role comes from the entity default; request has no role field. |
| `ForgotPasswordRequest` | `email: string` | Nonblank; email format. |
| `ResetPasswordRequest` | `token: string`, `newPassword: string` | Both nonblank; new password minimum 8 characters. |
| `LlmRequest` | `prompt: string`, `model: string`, `maxTokens: integer (Integer)` | Prompt nonblank. `maxTokens` nonnull and 1–1000; Java field initializer is 500 if omitted. `model` has no bean validation constraint and may be omitted. |
| `LlmResponse` | `model: string`, `response: string`, `provider: string`, `usage: LlmUsage`, `estimatedCost: number (double)` | Generation result. |
| `LlmUsage` | `promptTokens: integer`, `completionTokens: integer`, `totalTokens: integer` | Provider-reported usage mapped by backend. |
| `BudgetRequest` | `monthlyLimit: number (BigDecimal)` | Nonnull and minimum `0.01`; no max/scale annotation. |
| `BudgetResponse` | `userId: integer (Long)`, `monthlyLimit: number (BigDecimal)`, `usedAmount: number (BigDecimal)`, `remainingAmount: number (BigDecimal)`, `currency: string` | Returned by budget service. |
| `ErrorResponse` | `status: integer`, `message: string`, `errors: array of string` | Used by validation and mapped application exceptions. |

`GET /api/v1/llm/usage` returns a JSON array of `LlmUsageEntity`, not a dedicated response DTO. Current source fields are `id: Long`, `userId: Long`, `model: String`, `provider: String`, `promptTokens: int`, `completionTokens: int`, `totalTokens: int`, `estimatedCost: BigDecimal`, and `createdAt: LocalDateTime`. `reservationId: UUID` is annotated `@JsonIgnore` and is not intended to appear in JSON. The exact `createdAt` JSON representation is **NOT VERIFIED**.

## Endpoint Inventory

### `POST /api/v1/auth/register`

- **Source:** `AuthController.register`, `RegisterRequest`, `AuthService.register`.
- **Authentication / role:** Public (`permitAll`); no role required.
- **Request headers:** `Content-Type: application/json`.
- **Request body:** `name: string`, `email: string`, `password: string`.
- **Success:** `201 Created`; `UserResponse` with `id`, `name`, `email`, `role`.
- **Errors:** Validation failure is `400` with `ErrorResponse`. Duplicate email is `409 Conflict` with a plain string body (`Email already registered`). Other persistence failures: **NOT VERIFIED**.
- **Limitations:** Request cannot set a role. Source default role is `USER`. No Postman/E2E result available.

### `POST /api/v1/auth/login`

- **Source:** `AuthController.login`, `LoginRequest`, `LoginResponse`, `AuthService.login`.
- **Authentication / role:** Public (`permitAll`); no role required.
- **Request headers:** `Content-Type: application/json`.
- **Request body:** `email: string`, `password: string`.
- **Success:** `200 OK`; `LoginResponse`: `token`, `tokenType`, `userId`, `name`, `email`, `role`.
- **Errors:** Validation failure is `400` with `ErrorResponse`. Invalid credentials throw `InvalidCredentialsException`; `GlobalExceptionHandler` maps it to `401 Unauthorized` with `ErrorResponse` and empty `errors`.
- **Limitations:** JWT delivery is in the JSON response body. Expiration/refresh behavior and deployed token policy still need runtime/security verification. No Postman/E2E result available.

### `POST /api/v1/auth/forgot-password`

- **Source:** `AuthController.forgotPassword`, `ForgotPasswordRequest`, `PasswordResetService`.
- **Authentication / role:** Public (`permitAll`); no role required.
- **Request headers:** `Content-Type: application/json`.
- **Request body:** `email: string`.
- **Success:** `200 OK`; plain string body: `If the email is registered, a password reset link will be sent.` The controller returns this same message when the email is not registered.
- **Errors:** DTO validation failure is `400` with `ErrorResponse`. Email, persistence, and other runtime failures have no specific handler established for this operation; resulting response is **NOT VERIFIED**.
- **Limitations:** Source generates a reset link and sends it through email; token expiry is 15 minutes and prior tokens for the user are deleted. Email delivery and full browser flow are not E2E verified.

### `POST /api/v1/auth/reset-password`

- **Source:** `AuthController.resetPassword`, `ResetPasswordRequest`, `PasswordResetService`.
- **Authentication / role:** Public (`permitAll`); reset token is supplied in body.
- **Request headers:** `Content-Type: application/json`.
- **Request body:** `token: string`, `newPassword: string`.
- **Success:** `200 OK`; plain string body: `Password reset successfully`.
- **Errors:** Validation failure is `400` with `ErrorResponse`. Invalid, expired, or already-used token throws `InvalidResetTokenException`, mapped to `400 Bad Request` with `ErrorResponse` and empty `errors`.
- **Limitations:** Reset token is marked used after password update. End-to-end email-link-to-reset behavior is not verified.

### `GET /api/v1/health`

- **Source:** `HealthController.health`, `SecurityConfig`.
- **Authentication / role:** Public (`permitAll`); no role required.
- **Request headers/body:** No request body or required application header.
- **Success:** `200 OK` by controller default; string body `llm gateway project is running successfully`.
- **Errors:** No endpoint-specific error mapping; other outcomes **NOT VERIFIED**.
- **Limitations:** Source returns a simple string; this is not evidence that provider/database dependencies are healthy.

### `POST /api/v1/llm/generate`

- **Source:** `LlmController.generateResponse`, `LlmRequest`, `LlmService`, provider and exception classes.
- **Authentication / role:** Authenticated JWT required; no specific role annotation.
- **Request headers:** `Content-Type: application/json`, `Authorization: Bearer <JWT>`.
- **Request body:** `prompt: string` (nonblank), `model: string` (optional), `maxTokens: integer` (required after validation, 1–1000; default 500 when omitted).
- **Success:** `200 OK`; `LlmResponse` with `model: string`, `response: string`, `provider: string`, `usage: { promptTokens: integer, completionTokens: integer, totalTokens: integer }`, `estimatedCost: number`.
- **Errors:**
  - DTO validation and `InvalidLlmRequestException`: `400` `ErrorResponse`.
  - Missing configured budget: `404` `ErrorResponse` (`Budget is not configured for this user`).
  - Insufficient available monthly budget: `403` `ErrorResponse` with safe application message and empty `errors`.
  - Model pricing unavailable before reservation/provider call: `503` `ErrorResponse`.
  - Provider failures use the safe messages and API statuses below. Provider response bodies are not used as client error messages.
- **Reservation behavior (source finding):** Before calling OpenAI, backend creates a reservation under the user's budget lock, based on estimated cost. Available budget subtracts committed usage plus active `RESERVED` and `UNKNOWN` reservations. Definite provider failures release the reservation. Uncertain provider outcomes mark it `UNKNOWN`, which remains counted against available budget. Successful provider results are settled with actual usage and actual cost. Settlement/usage persistence failures after a provider success are also marked uncertain to avoid releasing potentially spent budget. Reservation IDs/states are not API response fields.
- **Limitations:** No model-list endpoint is mapped. Provider calls use configured OpenAI integration. Provider timeout defaults in properties are 3 seconds connect and 30 seconds response, configurable by environment. End-to-end provider behavior remains unverified.

Provider mapping from `OpenAiProvider` and `ProviderFailureType`:

| Provider/transport condition | Classification | API status | Safe `ErrorResponse.message` |
|---|---|---:|---|
| Connection failure | Definite; reservation released | `503 Service Unavailable` | `Unable to connect to the LLM provider.` |
| Connection timeout | Definite; reservation released | `503 Service Unavailable` | `Timed out while connecting to the LLM provider.` |
| Provider HTTP 400 or other unhandled 4xx | Definite; reservation released | `400 Bad Request` | `The LLM provider rejected the request as invalid.` |
| Provider HTTP 401 or 403 | Definite; reservation released | `502 Bad Gateway` | `The LLM provider authentication or permissions are not configured correctly.` |
| Provider HTTP 429 | Definite; reservation released | `429 Too Many Requests` | `The LLM provider rate limit or quota was exceeded. Try again later.` |
| Provider HTTP 5xx | Uncertain; reservation marked `UNKNOWN` | `502 Bad Gateway` | `The LLM provider reported a server failure; request outcome may be uncertain.` |
| Provider HTTP 408 or response/read timeout | Uncertain; reservation marked `UNKNOWN` | `504 Gateway Timeout` | `The LLM provider response timed out; request outcome may be uncertain.` |
| Unexpected provider status, malformed response, or other uncertain runtime failure | Uncertain; reservation marked `UNKNOWN` | `502 Bad Gateway` | `The LLM provider returned an unexpected response; request outcome may be uncertain.` |

The provider's internal `failureType` and provider HTTP status are not fields in `ErrorResponse`; source maps the exception's safe message and API status to `{status, message, errors: []}`. No reservation identifier or status is included in the public generation response/error schema.

### `GET /api/v1/llm/usage`

- **Source:** `LlmUsageController`, `LlmUsageEntity`, `LlmUsageService`.
- **Authentication / role:** Authenticated JWT required; no specific role annotation. Query is scoped to authenticated user's ID.
- **Request headers:** `Authorization: Bearer <JWT>`; no body.
- **Success:** `200 OK`; array of `LlmUsageEntity` values, ordered newest first. Fields and types are listed above; `reservationId` is ignored for JSON.
- **Errors:** Invalid Bearer token is handled by JWT filter as `401`. Missing authentication is rejected by Spring Security, but exact default body/status is **NOT VERIFIED**. Repository/runtime failures have no endpoint-specific mapping.
- **Limitations:** No query parameters, pagination, filtering, or date range in controller. Date serialization requires runtime verification.

### `POST /api/v1/llm/budget`

- **Source:** `UserBudgetController.setBudget`, `@PreAuthorize`, `BudgetRequest`, `UserBudgetService`.
- **Authentication / role:** Authenticated JWT and `ADMIN` role required (`@PreAuthorize("hasRole('ADMIN')")`). Regular authenticated users are forbidden by method security.
- **Request headers:** `Content-Type: application/json`, `Authorization: Bearer <JWT>`.
- **Request body:** `{ "monthlyLimit": number }`, Java `BigDecimal`, nonnull and at least `0.01`.
- **Success:** `200 OK`; `BudgetResponse` with `userId`, `monthlyLimit`, `usedAmount`, `remainingAmount`, `currency`. Source sets currency to `USD`.
- **Errors:** Validation is `400` `ErrorResponse`; unauthenticated or non-ADMIN requests are expected to be denied by security. Checked-in MockMvc test source asserts `403` for both; execution status is not established here. Other persistence failures **NOT VERIFIED**.
- **Limitations:** Although ADMIN-only, controller derives the target `userId` from the caller's authenticated principal and accepts no target user ID. Source therefore changes the authenticated admin's own budget, not an arbitrary user's budget. This may be a backend/product limitation; do not invent a target-user request field.

### `GET /api/v1/llm/budget`

- **Source:** `UserBudgetController.getBudget`, `BudgetResponse`, `UserBudgetService`.
- **Authentication / role:** Authenticated JWT required; no specific role annotation. Returns the caller's budget.
- **Request headers:** `Authorization: Bearer <JWT>`; no body.
- **Success:** `200 OK`; `BudgetResponse` with `userId`, `monthlyLimit`, `usedAmount`, `remainingAmount`, `currency`.
- **Errors:** No budget configured maps to `404 Not Found` with `ErrorResponse` (`Budget is not configured for this user`). Invalid Bearer handling as above.
- **Limitations:** Budget values include committed usage and active reservations for the current month; `remainingAmount` is clamped at zero. Month/clock timezone behavior needs runtime/product confirmation.

### `GET /api/v1/test/admin`

- **Source:** `TestController.adminEndpoint`, method security.
- **Authentication / role:** Authenticated JWT and `ADMIN` required.
- **Request headers:** `Authorization: Bearer <JWT>`; no body.
- **Success:** `200 OK` by controller default; string body `Welcome Admin! You have admin access.`
- **Errors:** Invalid Bearer token returns the JWT filter's fixed `401` JSON. Missing authentication/insufficient role are denied by Spring Security; exact default response semantics are **NOT VERIFIED** by this contract.
- **Limitations:** Test/admin endpoint; not necessarily a frontend product feature. No Postman/E2E result available.

## Error Response Formats

### `ErrorResponse`

Mapped application errors use this structure:

```json
{
  "status": 400,
  "message": "Validation failed",
  "errors": ["Prompt is required"]
}
```

This is a shape example based on `ErrorResponse`, not a complete list of possible messages. Validation errors populate `errors` with field default messages. The shared exception helper sets an empty list for mapped non-validation errors. Exact messages are noted above and may depend on the exception type.

### Other Error Shapes

- Duplicate registration email is mapped to `409` with a plain string body, not `ErrorResponse`.
- Invalid/expired JWT caught in `JwtAuthenticationFilter` writes JSON text with `status` and `message` only: `{"status":401,"message":"Invalid or expired token"}`. It has no `errors` property.
- Forgot/reset success bodies and the health/admin responses are plain strings.
- Spring Security's response for a missing token or role denial has no custom entry point/access-denied handler in the inspected source. Exact body and status remain **NOT VERIFIED**, except the checked-in budget security test asserts 403 for unauthenticated/non-ADMIN budget POST.

## CORS Configuration

**Source finding:** `SecurityConfig` defines a `CorsConfigurationSource` and enables CORS via `http.cors(...)` in the Spring Security filter chain. The `JwtAuthenticationFilter` skips CORS preflight and security permits `OPTIONS /**`.

| Setting | Current source configuration |
|---|---|
| Allowed origin property | `app.cors.allowed-origins`, configured by `CORS_ALLOWED_ORIGINS` |
| Default frontend origin | `http://localhost:5173` |
| Allowed methods | `GET`, `POST`, `OPTIONS` |
| Allowed headers | `Authorization`, `Content-Type` |
| Allow credentials | `false` |
| Max age | `3600` seconds |
| Wildcard origins | Rejected at startup; explicit origins are required |
| Mapping | `/**` |

The current backend does **not** allow `PUT`, `PATCH`, or `DELETE` in the configured methods list. Production must supply its explicit origins through `CORS_ALLOWED_ORIGINS`; the source default is the local Vite origin. Configuration values active in a deployed environment are **NOT VERIFIED** without inspecting that environment.

## Environment-Based Secrets and Provider Timeouts

Current properties require `DB_PASSWORD`, `JWT_SECRET`, `OPENAI_API_KEY`, `MAIL_USERNAME`, and `MAIL_APP_PASSWORD` from environment configuration. `DB_URL` and `DB_USERNAME` have local defaults; `JWT_EXPIRATION`, `FRONTEND_RESET_PASSWORD_URL`, `OPENAI_CONNECT_TIMEOUT`, `OPENAI_RESPONSE_TIMEOUT`, `SERVER_PORT`, and `CORS_ALLOWED_ORIGINS` are configurable with source defaults. `RequiredSecretsConfiguration` fails startup when required secrets are blank. No secret values are documented here.

OpenAI connection and response timeouts are configured from `OPENAI_CONNECT_TIMEOUT` (default `3s`) and `OPENAI_RESPONSE_TIMEOUT` (default `30s`). These are server-side provider settings and do not define frontend request timeout expectations.

## Automated Test Evidence (Separate from Postman / End-to-End)

The backend has Surefire XML and text report artifacts under `target/surefire-reports`, last written on 2026-12-24 at 21:05 local workspace time. Across the available reports, 55 test cases are listed, with 0 failures, 0 errors, and 3 skipped (52 non-skipped tests). These are report results from a prior backend run; this task did not execute them, and the report timestamps do not establish that the run used the exact current source snapshot. They are automated test evidence, not Postman or deployed browser/API evidence.

The corresponding test source covers:

- `UserBudgetControllerSecurityTest`: 7 reported, 0 failures/errors/skips. Assertions cover unauthenticated and regular-user POST denial, ADMIN POST success, regular-user own-budget GET behavior, configured-origin response, unapproved-origin rejection, and OPTIONS preflight with Authorization/Content-Type headers.
- `OpenAiProviderTest`: 9 reported, 0 failures/errors/skips. Tests successful completion parsing; definite connection failure/connect timeout; uncertain response timeout; provider 400, 401/403, 429, and 5xx classification; safe messages that omit provider body; malformed response as uncertain and no retry.
- `BudgetReservationServiceTest`: 7 reported, 0 failures/errors/skips. Tests reservation against usage plus both active statuses, insufficient funds, actual-cost settlement, idempotent repeat settlement, release vs UNKNOWN state, and pessimistic budget lock annotation.
- `LlmProviderReservationLifecycleTest`: 9 reported, 0 failures/errors/skips. Parameterized test source covers routing provider failures to reservation states.
- `BudgetReservationConcurrencyIntegrationTest`: 2 reported, both skipped. Source tests simultaneous reservations and actual settlement overrun; it is conditional on `DB_PASSWORD` and needs a configured database test environment.
- `AuthServiceErrorTest`: 1 reported, 0 failures/errors/skips; service-level invalid-credential exception.
- `PasswordResetServiceErrorTest`: 3 reported, 0 failures/errors/skips; invalid, expired, and used reset tokens.
- `RequiredSecretsConfigurationTest`: 6 reported, 0 failures/errors/skips; startup with required secrets and clear failures for missing/blank required secrets.
- Other available reports include `LlmServiceTest` (6), `LlmUsageHistoryTest` (1), `LlmUsageServiceTest` (1), `CostCalculationServiceTest` (1), and `ModelPricingConfigTest` (1), each with 0 reported failures/errors/skips; `LlmGatewayApplicationTests` lists 1 skipped test.

The `UserBudgetControllerSecurityTest` report is particularly relevant: its MockMvc assertions cover ADMIN-only budget POST and CORS behavior. It does not constitute Postman or deployed browser verification. No Postman collection/run result was found.

## Unresolved API Contract Questions and Runtime Verification Checklist

All items below still require runtime verification. Existing automated report results provide useful backend evidence, but MockMvc/provider mock tests do not replace deployed end-to-end checks.

- [ ] Register: confirm serialized success body/content type, validation error serialization, and duplicate-email string response over HTTP.
- [ ] Login: confirm HTTP 401 `ErrorResponse` for invalid credentials and actual successful JWT claims/expiration in the configured runtime.
- [ ] Forgot password: verify registered and unregistered email behavior, mail delivery, reset URL origin, and operational failure response.
- [ ] Reset password: verify HTTP 400 `ErrorResponse` for invalid/expired/used token and complete email-to-browser reset flow.
- [ ] Health: confirm status, content type, and string serialization from the deployed service.
- [ ] Generate: verify real request/response serialization, model selection/default behavior, all validation outcomes, provider status mappings, safe error bodies, and frontend-visible outcomes for definite versus uncertain failures.
- [ ] Reservations: verify persisted state transitions through successful settlement, definite provider failure/release, response timeout/UNKNOWN, unexpected provider result, and settlement persistence failure. Verify UNKNOWN continues to reduce reported remaining budget.
- [ ] Usage history: verify actual array fields, BigDecimal output, `createdAt` format, ordering, user isolation, and empty history behavior.
- [ ] Budget POST: verify ADMIN succeeds and USER/unauthenticated caller is denied in a running backend; resolve the source limitation that the admin can only set their own budget because there is no target-user field.
- [ ] Budget GET: verify configured and missing-budget HTTP behavior, returned amounts with active reservations, and current month/timezone semantics.
- [ ] Admin test route: verify ADMIN success and runtime missing-auth/non-ADMIN responses if this route remains relevant to the product.
- [ ] CORS: test browser preflight and actual authenticated calls from each environment origin; confirm production `CORS_ALLOWED_ORIGINS` and note that only GET/POST/OPTIONS are currently allowed.
- [ ] Secrets/timeouts: verify deployment environment values and effective OpenAI timeout configuration without exposing secret values.
