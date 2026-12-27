# LLM Gateway Backend

Spring Boot REST API for user authentication, LLM generation through OpenAI, per-user budget enforcement, usage persistence, and password reset email.

## Requirements

- JDK 17.
- PostgreSQL, with a database matching the configured JDBC URL.
- Maven Wrapper is included (`mvnw` / `mvnw.cmd`).
- OpenAI API key and SMTP account/app password for normal application startup.

The application expects the PostgreSQL database to be available. JPA schema handling is currently configured with `spring.jpa.hibernate.ddl-auto=update`; review the migration strategy before production use.

## Configuration

The backend reads configuration from the process environment. It does **not** load `.env` files automatically. [`.env.example`](.env.example) lists variable names and placeholder values only; set real values using your shell, IDE run configuration, or secret manager.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DB_PASSWORD` | Yes | PostgreSQL password |
| `JWT_SECRET` | Yes | Base64-encoded JWT signing key; generate at least 32 random bytes |
| `OPENAI_API_KEY` | Yes | OpenAI API key |
| `MAIL_USERNAME` | Yes | SMTP account name and password-reset sender address |
| `MAIL_APP_PASSWORD` | Yes | SMTP app password |
| `DB_URL` | No | JDBC URL; default `jdbc:postgresql://localhost:5432/llm_gateway` |
| `DB_USERNAME` | No | Database username; default `postgres` |
| `JWT_EXPIRATION` | No | JWT lifetime in milliseconds; default `86400000` |
| `OPENAI_CONNECT_TIMEOUT` | No | OpenAI connect timeout; default `3s` |
| `OPENAI_RESPONSE_TIMEOUT` | No | OpenAI response timeout; default `30s` |
| `FRONTEND_RESET_PASSWORD_URL` | No | Password reset route; default `http://localhost:3000/reset-password`. Set to `http://localhost:5173/reset-password` for local Vite development. |
| `SERVER_PORT` | No | HTTP port; default `8080` |
| `CORS_ALLOWED_ORIGINS` | No | Comma-separated exact browser origins; default `http://localhost:5173` |

The required values are validated during application startup. Never commit real values or use a development signing key in production.

## Run locally

1. Start PostgreSQL and create the configured database (default database name: `llm_gateway`).
2. Set the required environment variables above. On Windows, configure them in the current PowerShell process or your IDE run configuration; environment variables set in another process are not automatically inherited.
3. From the `backend` directory, run:

   ```powershell
   .\mvnw.cmd spring-boot:run
   ```

   On macOS/Linux, run `./mvnw spring-boot:run`.
4. Check `GET http://localhost:8080/api/v1/health`. This endpoint is a basic application response and does not check OpenAI or database readiness.

For the local frontend, set `FRONTEND_RESET_PASSWORD_URL=http://localhost:5173/reset-password` so reset links target the Vite app.

## Tests

From the `backend` directory:

```powershell
.\mvnw.cmd test
```

On macOS/Linux, use `./mvnw test`. Tests that start the Spring application or use PostgreSQL need the appropriate environment values and a reachable database. Some database integration tests are conditional on environment/database availability.

## API

Endpoints are rooted at `/api/v1`. See the repository's [source-reviewed API contract](../frontend/docs/api-contract.md) for endpoint inventory, DTO fields, access policy, and known runtime verification gaps.

## Security and provider behavior

- JWTs are sent in the `Authorization` Bearer header. CORS allows explicit origins only; `CORS_ALLOWED_ORIGINS` does not accept `*`.
- Keep API, database, SMTP, and JWT secrets in environment configuration or a secret manager.
- The backend currently has no refresh, logout, or token revocation endpoint.
- Generation requests are not automatically retried. Definite connection failures/provider rejections release budget reservations; uncertain provider outcomes remain reserved as `UNKNOWN` because the provider may have processed the request.
- Provider error responses are sanitized before being returned to clients. Avoid logging prompt or authorization data.
- Password reset email uses `MAIL_USERNAME` as its sender address; configure an approved product sender identity for the SMTP account.

See [authentication and authorization notes](docs/notion-notes/authentication-and-rbac.md) and [LLM integration and usage notes](docs/notion-notes/llm-integration-and-usage-tracking.md) for additional design context.
