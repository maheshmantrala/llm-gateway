# Authentication and RBAC Study Notes

> Based on the repository source inspected on 2026-12-16. Java 17, Spring Boot 3.5.16, Spring Security, Spring Data JPA, PostgreSQL, JJWT 0.12.6 and BCrypt are present. These notes describe code as it exists; recommendations are labeled **Improvement**.

## 1. Project Overview

The module registers users, verifies credentials at login, issues signed JWTs, and reads JWTs from bearer authorization headers on later requests. The JWT subject is the user's email. The filter loads the current user record from PostgreSQL and grants one authority based on the user's `role` field.

Relevant files: `entity/User`, `repository/UserRepository`, DTOs under `dto`, `AuthService`, `AuthController`, `PasswordConfig`, `JwtService`, `JwtAuthenticationFilter`, `SecurityConfig`, exception classes, `TestController`, `HealthController`, and `application.properties`.

Maven includes Spring Web, Validation, Security, Data JPA, PostgreSQL, Redis, Actuator, Lombok and JJWT API/implementation/Jackson modules. Redis is configured but is not used by the authentication code inspected.

**Implemented:** register, login, signed token creation and parsing, database-backed user lookup in filter, authenticated request enforcement, and an ADMIN method guard.

**Not implemented in inspected code:** refresh/revocation, logout/token denylist, account lockout, email verification, password reset, role administration, CORS policy, custom authentication entry point/access denied handler, and method-level data filtering.

## 2. Authentication vs Authorization

- **Definition:** Authentication establishes who the caller is. Authorization decides what that caller may do.
- **Why:** A known identity can still lack permission for a protected operation.
- **Project:** Login checks email/password and creates JWT. The filter establishes Spring authentication; `hasRole('ADMIN')` checks permission.
- **Example:** `@PreAuthorize("hasRole('ADMIN')")` protects `TestController.adminEndpoint()`.
- **Advantages:** Keeps identity verification distinct from permission decisions.
- **Trade-off:** Authentication alone does not guarantee a user has the needed role; every protected operation needs appropriate authorization rules.
- **Interview:** “Login authenticates credentials and returns a token. For each later request, the filter validates the token and loads the role; URL rules and method security authorize the operation.”
- Telugu: **Authentication ante meeru evaru ani gurthinchadam; authorization ante meeku emi permission undho nirnayinchadam.**

## 3. Registration Flow

`POST /api/v1/auth/register` accepts JSON mapped to `RegisterRequest`. `@Valid` invokes Bean Validation before the controller method proceeds. `name`, `email`, and `password` are `@NotBlank`; email also has `@Email`; password has `@Size(min=8)`. A validation failure is a `MethodArgumentNotValidException`, handled as HTTP 400.

`AuthService.register` calls `existsByEmail`. If true, it throws `EmailAlreadyExistsException`, mapped to 409. Otherwise it creates a `User`, copies name/email, stores `passwordEncoder.encode(rawPassword)`, and calls `userRepository.save`. The entity's role starts as `USER`; `@PrePersist` sets `createdAt`. The service copies id/name/email/role to `UserResponse`, intentionally omitting password. Controller returns 201 Created.

```java
if (userRepository.existsByEmail(request.getEmail())) {
    throw new EmailAlreadyExistsException("Email already registered");
}
user.setPassword(passwordEncoder.encode(request.getPassword()));
User savedUser = userRepository.save(user);
```

- **Advantage:** DTO validation and unique DB constraint provide useful input/data safeguards; response avoids exposing password hash.
- **Trade-off / Improvement:** `existsByEmail` then `save` has a race between concurrent requests. The database unique constraint remains essential; map its violation to 409 too. Email normalization/case policy is not present.
- Telugu: **Request valid ayyaka duplicate email check chesi, password hash chesi DB lo save chestundi.**

```mermaid
sequenceDiagram
  participant C as Client
  participant S as Spring MVC / validation
  participant A as AuthController
  participant V as AuthService
  participant R as UserRepository
  participant DB as PostgreSQL
  C->>S: POST /api/v1/auth/register JSON
  S->>S: @Valid DTO constraints
  S->>A: valid RegisterRequest
  A->>V: register(request)
  V->>R: existsByEmail(email)
  alt already exists
    V-->>C: 409 via exception advice
  else new email
    V->>V: BCrypt encode password
    V->>R: save(User)
    R->>DB: INSERT users
    V-->>A: UserResponse (no password)
    A-->>C: 201 Created
  end
```

## 4. Login Flow

`POST /api/v1/auth/login` is public and accepts validated `LoginRequest`. `AuthService.login` calls `findByEmail`; missing user throws `RuntimeException("Invalid email or password")`. If found, `PasswordEncoder.matches(raw, storedHash)` verifies the submitted password. Mismatch throws the same runtime exception. No handler for this generic exception is present, so a controlled 401 response is **not established by this code**; Spring's generic error handling may produce an error response, but should not be described as deliberate auth handling.

On success `jwtService.generateToken(user.getEmail())` creates the JWT. `LoginResponse` contains token, `tokenType` defaulting to `Bearer`, userId, name, email, and role. Controller returns 200.

```java
if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
    throw new RuntimeException("Invalid email or password");
}
```

- **Improvement:** Use a dedicated bad-credentials exception and explicitly return 401 with a consistent error body. Keep missing-user and wrong-password messages indistinguishable, as this implementation attempts to do.
- Telugu: **Email tho user fetch chesi, raw password ni stored hash tho compare chestundi; success ayite token istundi.**

```mermaid
sequenceDiagram
  participant C as Client
  participant A as AuthController
  participant V as AuthService
  participant R as UserRepository
  participant DB as PostgreSQL
  participant P as PasswordEncoder
  participant J as JwtService
  C->>A: POST /api/v1/auth/login
  A->>V: login(valid request)
  V->>R: findByEmail(email)
  R->>DB: SELECT user
  V->>P: matches(raw password, hash)
  alt credentials invalid
    V-->>C: RuntimeException (no dedicated 401 mapping)
  else credentials valid
    V->>J: generateToken(email)
    J-->>V: signed JWT
    V-->>C: 200 LoginResponse
  end
```

## 5. BCrypt Password Hashing

- **Definition:** BCrypt is a password hashing function designed to be computationally expensive and uses a salt.
- **Why:** Passwords should not be stored in plaintext; salt and cost make precomputed attacks harder.
- **Project:** `PasswordConfig` exposes `new BCryptPasswordEncoder()` as a `PasswordEncoder` bean. Registration calls `encode`; login calls `matches(raw, encoded)`.
- **How matches works:** It reads the salt and cost encoded in the stored BCrypt string, hashes the candidate under those parameters, then compares safely. Do not encode the raw value again and compare strings: random salts mean separately encoded values differ.
- **Example:** `passwordEncoder.matches(request.getPassword(), user.getPassword())`.
- **Advantages:** One-way, salted, widely supported, Spring abstraction permits encoder upgrades.
- **Trade-offs:** Deliberately consumes CPU; cost must balance attack resistance and service capacity. It is not encryption and cannot be decoded.
- **Interview:** “We store BCrypt output. On login Spring's encoder uses the parameters/salt embedded in that hash to verify the candidate; we never decrypt a password.”
- Telugu: **Password ni reverse cheyyaleni salted hash ga store chestam; login lo matches verify chestundi.**

## 6. JWT Concepts

- **Definition:** A JSON Web Token is a compact token format. This project uses a signed JWT (JWS) for integrity, not encryption.
- **Structure:** `header.payload.signature`, each Base64URL encoded. Header describes token/signing algorithm; payload has claims; signature detects changes. Anyone holding a normal signed JWT can decode its payload, so do not put secrets there.
- **Base64 secret:** `jwt.secret` is Base64 text. `Decoders.BASE64.decode(secret)` converts it to key bytes. Base64 is encoding, not encryption. `SecretGenerator` generates 32 random bytes with `SecureRandom`, then prints Base64.
- **HMAC-SHA256:** A symmetric MAC algorithm uses the same secret key to sign and verify. JJWT chooses a compatible HMAC algorithm via `signWith(key)` based on key strength. The verifier must protect the same secret.
- **Claims in project:** `sub` / subject = email, `iat` / issued-at = current time, `exp` / expiration = current time + configured `jwt.expiration` milliseconds. No roles or other custom claims are added.
- **Advantages:** Compact, signed, easy to send in Authorization header, no server session required.
- **Trade-offs:** Signed does not mean confidential; stolen token is usable until expiry; immediate revocation is absent; secret rotation and secure secret management matter.
- Telugu: **JWT payload readable; signature tampering ni detect chestundi, encrypt cheyyadu.**

## 7. JWT Generation

`JwtService.generateToken(email)` builds claims with subject, issuedAt and expiration, signs with `getSigningKey()`, and calls `compact()`. `getSigningKey()` Base64-decodes configured secret and builds an HMAC key through `Keys.hmacShaKeyFor`.

```java
return Jwts.builder()
    .subject(email)
    .issuedAt(new Date())
    .expiration(new Date(System.currentTimeMillis() + expiration))
    .signWith(getSigningKey())
    .compact();
```

`jwt.expiration=86400000` means 86,400,000 milliseconds (24 hours). The actual response token is a string; `LoginResponse.tokenType` says clients should present it as `Bearer`.

- **Improvement:** The configured secret is checked into `application.properties` in this repository. Keep deployment secrets outside source control, rotate if exposed, and use environment/secret management. Production DB password is also in the properties file.
- Telugu: **Email subject ga token build chesi, configured secret tho sign chestundi.**

## 8. JWT Validation

`extractEmail` creates a parser configured with `verifyWith(getSigningKey())`, parses signed claims, and returns payload subject. Signature mismatch, malformed token, or expired claim can throw a parsing exception. JJWT parsing checks the signed claims and expiration. `isTokenValid(token,email)` additionally checks subject equality and calls `isTokenExpired`; the filter currently calls `extractEmail`, not `isTokenValid`.

- **Important actual behavior:** Since `parseSignedClaims` validates the signature and rejects expired JWTs, the filter's extraction path rejects those tokens. The explicit `isTokenValid` method exists but is unused in the inspected filter.
- **Improvement:** Remove redundant expiration parsing or use a single validation method; consider issuer/audience checks and key rotation when the system needs those guarantees.
- Telugu: **Signature verify ayyaka subject/email vastundi; expired token parse failure istundi.**

## 9. JWT Authentication Filter

`JwtAuthenticationFilter extends OncePerRequestFilter`; Spring invokes its filter logic once per request within a request dispatch. It reads `Authorization`, requires prefix `Bearer `, and takes the remainder with `substring(7)`. Missing/wrong-prefix header proceeds down the chain as anonymous. With a token, it extracts email; if no authentication is already set, it queries PostgreSQL by email.

It creates `SimpleGrantedAuthority("ROLE_" + user.getRole())`, then a `UsernamePasswordAuthenticationToken` with email principal, null credentials, and that authority. Request details are attached and authentication is stored in `SecurityContextHolder`. That context is where Spring Security reads the current request's authenticated principal and authorities.

Any exception inside the token block is swallowed, context cleared, and the filter writes status 401 JSON `{"status":401,"message":"Invalid or expired token"}` directly. This catches more than token parse errors, including database lookup failures. A missing user therefore becomes 401. A request with no bearer token proceeds; protected-route enforcement later denies it.

```java
String authHeader = request.getHeader("Authorization");
if (authHeader == null || !authHeader.startsWith("Bearer ")) {
    filterChain.doFilter(request, response);
    return;
}
String token = authHeader.substring(7);
```

- **Bearer:** Means the presented holder possesses the credential; protect it in transit and storage. Clients send `Authorization: Bearer <token>`.
- **Advantages:** Centralizes token parsing/context setup for requests.
- **Trade-offs / Improvement:** Broad empty catch hides operational causes; differentiate invalid token from database/service errors and use Spring's entry point. It hits DB on each valid-token request, so this is not fully self-contained JWT identity resolution. It trusts current DB role, which lets role changes take effect on subsequent requests. No explicit issuer/audience validation.
- Telugu: **Filter header nundi token teesukoni user/role load chesi SecurityContext lo pettundi.**

```mermaid
sequenceDiagram
  participant C as Client
  participant F as JwtAuthenticationFilter
  participant J as JwtService
  participant R as UserRepository
  participant SC as SecurityContextHolder
  participant S as Security rules
  C->>F: Request + Authorization: Bearer token
  F->>J: extractEmail(token)
  J->>J: verify signature and expiry
  J-->>F: email subject
  F->>R: findByEmail(email)
  R-->>F: User + role
  F->>SC: set Authentication(principal, ROLE_...)
  F->>S: continue filter chain
  S-->>C: authorized response or 403
```

## 10. Spring Security Configuration

`SecurityConfig` defines a `SecurityFilterChain` bean. It disables CSRF, sets `SessionCreationPolicy.STATELESS`, permits `/api/v1/health`, register and login, requires authentication for every other request, and inserts the JWT filter before `UsernamePasswordAuthenticationFilter`.

- **SecurityFilterChain:** Defines request security behavior and filters.
- **CSRF disabled:** Suitable for this API's header bearer-token approach when credentials are not automatically attached by browsers. Revisit if using cookie-based authentication; disabling CSRF is not universally safe.
- **STATELESS:** Spring Security does not create/use an HTTP session to persist authentication; each request must carry credentials and filter rebuilds context.
- **permitAll:** These paths do not require authentication; filter still runs in chain, but absence of token is allowed.
- **authenticated:** Requires authenticated security context.
- **addFilterBefore:** Places custom JWT filter before the named username/password filter so token identity is established before downstream authorization.
- **Advantages:** Clear centralized URL policy; stateless API scales without session affinity.
- **Trade-off:** Token lifecycle/revocation is harder; stateless does not mean no database calls, and this filter queries DB.
- Telugu: **Prathi request token tho authenticate avvali; server session lo login state save cheyyadu.**

## 11. Role-Based Access Control

`@EnableMethodSecurity` activates method annotations such as `@PreAuthorize`. The test endpoint has `@PreAuthorize("hasRole('ADMIN')")`. Spring's `hasRole('ADMIN')` checks for authority `ROLE_ADMIN`; filter builds that prefix from DB role. Default new users have role `USER`, so they authenticate but should fail the ADMIN check.

The request-level `.anyRequest().authenticated()` only requires authentication. The method annotation adds role authorization. An authenticated USER reaching this method normally gets 403. No code to create/promote admins is shown; an ADMIN must exist through external DB/admin process.

- **Improvement:** Do not allow user-supplied role during public registration (current DTO does not expose it, good); define controlled role management and audit changes.
- **Authentication vs authorization:** A valid JWT/user establishes identity; role decides access.
- Telugu: **USER login avvachu; kani ADMIN endpoint ki ROLE_ADMIN authority kavali.**

```mermaid
flowchart TD
  A[Request arrives] --> B{Valid JWT and user found?}
  B -- No token --> C{Path permitAll?}
  C -- Yes --> D[Allow public endpoint]
  C -- No --> E[401 authentication required]
  B -- Yes --> F{Path/method role rule?}
  F -- No additional role --> G[authenticated() allows]
  F -- hasRole ADMIN --> H{Authority ROLE_ADMIN?}
  H -- Yes --> I[Allow admin method]
  H -- No --> J[403 forbidden]
```

## 12. Global Exception Handling

`@RestControllerAdvice` applies exception handlers across controller requests and serializes returned bodies. `@ExceptionHandler` maps selected exception types. Duplicate email returns HTTP 409 with plain text message. Bean validation failures return 400 `ErrorResponse` with status, message, and field messages.

It does **not** currently handle generic login `RuntimeException`, persistence constraint failures, or Spring Security authorization failures. Filter's invalid-token 401 is written directly and does not go through this advice.

- **401:** Missing/invalid authentication. Protected request without token is handled by Spring Security's default behavior; invalid bearer token explicitly returns 401 in filter.
- **403:** Authenticated identity lacks permission, such as USER at ADMIN method.
- **400:** Invalid request DTO.
- **409:** Duplicate email.
- **201:** Registration succeeded and resource created.
- **Improvement:** Add deliberate consistent 401 handling for login and configure authentication entry point/access denied handler; avoid assuming advice catches filter-chain exceptions.
- Telugu: **Advice selected exceptions ni common response ga map chestundi; filter error direct ga write chestundi.**

## 13. API Endpoints and HTTP Status Codes

| Method and path | Access | Behavior | Status in code / expected security behavior |
|---|---|---|---|
| `POST /api/v1/auth/register` | `permitAll` | Validate, duplicate check, hash and save; return `UserResponse` | 201; validation 400; duplicate 409 |
| `POST /api/v1/auth/login` | `permitAll` | Validate, find user, verify password, return token/user fields | 200 on success; invalid credentials lack explicit mapped status |
| `GET /api/v1/health` | `permitAll` | Returns health string | 200 |
| `GET /api/v1/test/admin` | Authenticated plus ADMIN method rule | Returns welcome string | 200 for ADMIN; 403 for authenticated non-ADMIN; unauthenticated requires authentication |

A 401 response means valid authentication is absent or rejected. A 403 means caller is authenticated but lacks permission. The exact default response body for Spring-generated authorization failures is not customized here.

## 14. Database Tables and Important Fields

`User` maps to table `users`.

| Field | Mapping/meaning |
|---|---|
| `id` | Long primary key, identity-generated |
| `name` | Non-null |
| `email` | Non-null and unique |
| `password` | Non-null; stores BCrypt output after registration |
| `role` | Non-null; Java default `USER` |
| `createdAt` | LocalDateTime set in `@PrePersist` |

`UserRepository extends JpaRepository<User,Long>` provides CRUD plus derived methods `findByEmail` and `existsByEmail`. `spring.jpa.hibernate.ddl-auto=update` lets Hibernate update schema; `show-sql=true` logs SQL. **Improvement:** use migrations and safer production schema management; avoid logging sensitive SQL/data configurations. The project properties contain local PostgreSQL credentials and JWT secret in plaintext, which should be externalized for deployed environments.

## 15. Complete Request Flow Diagram

```mermaid
flowchart LR
  C[Client] -->|register/login JSON| MVC[Spring MVC + @Valid]
  MVC --> AC[AuthController]
  AC --> AS[AuthService]
  AS --> UR[UserRepository]
  UR <--> DB[(PostgreSQL users)]
  AS -->|register hash / login matches| PE[BCrypt PasswordEncoder]
  AS -->|login success| JS[JwtService]
  JS -->|signed token| C
  C -->|later request + Bearer token| JWT[JwtAuthenticationFilter]
  JWT --> JS
  JWT --> UR
  JWT --> CTX[SecurityContextHolder]
  CTX --> SEC[URL rules + @PreAuthorize]
  SEC --> CTRL[Controller response]
```

## 16. Important Java and Spring Boot Annotations

| Annotation | Purpose in this repository |
|---|---|
| `@SpringBootApplication` | Boot application/configuration/component scan entry point |
| `@Entity`, `@Table`, `@Id`, `@GeneratedValue`, `@Column` | JPA entity and column mapping |
| `@PrePersist` | Set `createdAt` before insert |
| Lombok `@Getter`, `@Setter` | Generate accessors during compilation |
| `@Repository` (Spring Data proxy) | Repository interface is discovered and implemented by Spring Data |
| `@Service` | Register `AuthService` / `JwtService` as beans |
| `@Configuration`, `@Bean` | Register configuration and PasswordEncoder/SecurityFilterChain beans |
| `@RestController`, `@RequestMapping`, `@PostMapping`, `@GetMapping` | Define JSON/API controller routes |
| `@RequestBody`, `@Valid` | Bind JSON and validate request DTO |
| `@EnableMethodSecurity`, `@PreAuthorize` | Enable/enforce method authorization expressions |
| `@RestControllerAdvice`, `@ExceptionHandler` | Centralize selected controller exception mappings |
| `@Value` | Inject JWT secret and expiration properties |
| `@Component` | Register JWT filter as bean |

## 17. Important Methods and Their Purpose

- `AuthService.register`: duplicate lookup, entity construction, password encoding, persistence, response mapping.
- `AuthService.login`: email lookup, password verification, token creation and login response mapping.
- `UserRepository.findByEmail`: derived SELECT returning `Optional<User>`.
- `UserRepository.existsByEmail`: derived existence query.
- `PasswordEncoder.encode`: one-way password hash creation.
- `PasswordEncoder.matches`: candidate verification against encoded password.
- `JwtService.getSigningKey`: Base64 decode secret and make HMAC key.
- `JwtService.generateToken`: issue signed subject/iat/exp JWT.
- `JwtService.extractEmail`: verify/parse token and return subject.
- `JwtService.isTokenValid`: compare subject and expiry; currently not called by filter.
- `JwtAuthenticationFilter.doFilterInternal`: inspect bearer header, establish authentication or write 401 on token processing error.
- `SecurityFilterChain` bean method: define CSRF/session/path/filter configuration.
- `GlobalExceptionHandler` methods: map duplicate and DTO validation exceptions.

## 18. Common Errors and How We Fixed Them

No source history or prior fixes were inspected, so this section does not claim specific past fixes. Current failure cases and their present behavior:

- Blank/malformed registration or login fields → DTO validation returns 400.
- Duplicate email → custom exception returns 409; concurrent DB uniqueness race is not specially mapped.
- Wrong email/password → generic `RuntimeException`; explicit 401 handler is missing (**improvement**).
- Missing bearer token on public route → filter continues; on protected route authorization rejects.
- Malformed, bad-signature, expired token → filter catches exception and returns fixed 401 JSON.
- Token subject has no matching database user → runtime exception is caught by filter and also becomes 401.
- USER calling ADMIN endpoint → method rule denies access (403 behavior); response body is Spring default because custom handler is absent.
- Invalid Base64/weak JWT secret can prevent signing key construction; ensure configured Base64 key is valid and sufficiently strong.
- Production secrets in properties → move to environment/secret manager (**improvement**).

## 19. Interview Questions and Answers

1. **How does JWT authentication work in this Spring Security project?** Login verifies BCrypt credentials and returns a signed token. Later the filter reads `Bearer`, verifies/parses the token, loads the user from DB, builds authorities and sets the security context. **Telugu:** Login token istundi; next requests lo filter token verify chestundi.
2. **Authentication vs authorization?** Authentication identifies the user; authorization checks permissions. Login is authentication; ADMIN method guard is authorization. **Telugu:** Evaru vs emi access.
3. **How does BCrypt work?** It hashes with a salt and configurable work factor; the result is one-way. We store its output. **Telugu:** Salt tho slow one-way hash.
4. **Why `PasswordEncoder.matches()`?** BCrypt uses random salts, so re-encoding does not yield a directly comparable string. `matches(raw, stored)` verifies correctly. **Telugu:** Hash strings compare cheyyakunda matches vadali.
5. **What is `OncePerRequestFilter`?** A servlet filter base class intended to run its filter logic once per request dispatch. Here it processes JWT headers. **Telugu:** Request dispatch ki filter logic okasari.
6. **What is `SecurityContextHolder`?** Spring Security's holder for current execution's authentication and authorities. This filter sets it after validation. **Telugu:** Current request identity/roles store chese context.
7. **What is stateless authentication?** Server does not persist login state in HTTP session; each request carries credentials. Here session policy is STATELESS, though user lookup still queries DB. **Telugu:** Session ledu; prathi request token pampali.
8. **How does RBAC work?** Roles map users to permissions. Filter emits `ROLE_` plus DB role; `hasRole('ADMIN')` requires `ROLE_ADMIN`. **Telugu:** Role batti access decide chestam.
9. **401 vs 403?** 401 means authentication is missing/invalid; 403 means authenticated but forbidden. **Telugu:** 401 identity ledu; 403 permission ledu.
10. **How do you handle exceptions globally?** `@RestControllerAdvice` and `@ExceptionHandler` map selected exceptions; here validation is 400 and duplicate email is 409. Filter writes its own invalid-token response. **Telugu:** Advice common exception response istundi.
11. **What claims does this JWT contain?** Subject email, issued-at, expiration; no roles/custom claims. **Telugu:** Email subject, issue time, expiry.
12. **Is JWT payload encrypted?** No, it is Base64URL encoded and readable; signature protects integrity. Do not put secrets there. **Telugu:** Read cheyyachu, tamper detect avutundi.
13. **What is HMAC-SHA256?** A keyed message authentication code using a shared secret to sign and verify integrity/authenticity. **Telugu:** Same secret tho sign/verify.
14. **Why use Bearer prefix?** It identifies the Authorization scheme and tells server the following value is a bearer credential. Code strips seven characters. **Telugu:** Header format lo token scheme.
15. **What does `permitAll()` do?** It allows the selected route without authentication; register/login/health are configured this way. **Telugu:** Aa path ki login avasaram ledu.
16. **What does `authenticated()` do?** It requires an authenticated principal for matching requests. It does not require ADMIN role. **Telugu:** Login identity chalu; special role kaadu.
17. **What does `addFilterBefore` do?** Inserts our JWT filter before a selected standard filter so authentication can be established before authorization. **Telugu:** Security chain lo mundu place chestundi.
18. **What is `@EnableMethodSecurity`?** It enables method-level security annotations such as `@PreAuthorize`. **Telugu:** Method annotations security activate chestundi.
19. **How does `hasRole('ADMIN')` map to authority?** Spring's role helper conventionally checks `ROLE_ADMIN`; filter explicitly prefixes the DB value. **Telugu:** ADMIN role ante ROLE_ADMIN authority.
20. **Why validate DTOs?** Reject malformed input near the HTTP boundary and produce field-level errors before service logic. **Telugu:** Invalid input mundhe aapestundi.
21. **Why keep a unique constraint if service checks duplicate email?** Two concurrent requests can both pass `existsByEmail`; database constraint is the final integrity guard. **Telugu:** Race condition ni DB constraint aaputundi.
22. **What is the role of `UserRepository`?** Spring Data generates persistence methods for the entity and derived email queries. **Telugu:** JPA database operations abstraction.
23. **What happens if token is expired?** JJWT signed-claims parsing rejects it; filter catches the exception and responds 401. **Telugu:** Expired token accept kaadu.
24. **Does this project support logout/revocation?** No token denylist or revocation store is present; a token remains usable until expiry unless other underlying data/key changes affect it. **Telugu:** Logout/revoke mechanism ledu.
25. **Does the filter use `isTokenValid`?** No. It calls `extractEmail`; parsing verifies signature/expiry, but `isTokenValid` itself is unused. **Telugu:** Method undi, filter call cheyyatledu.
26. **Why fetch the user from DB on every authenticated request?** This implementation gets current existence and role from DB; it also adds database load and means token is not enough alone. **Telugu:** Current role kosam DB lookup; cost kuda untundi.
27. **What is the difference between 400 and 409 here?** 400 indicates DTO constraint failure; 409 indicates email already registered. **Telugu:** Input invalid vs state conflict.
28. **What security improvements would you make first?** Externalize secrets, map bad credentials to explicit 401, map DB uniqueness races, narrow filter exception handling, configure entry point/access denied responses, and consider issuer/audience/key rotation. These are suggestions, not current features. **Telugu:** Secrets protect chesi, errors ni explicit ga handle cheyyali.
29. **Can a client choose ADMIN during registration?** No: `RegisterRequest` has no role field; new entity default is USER. However no controlled admin provisioning path is shown. **Telugu:** Registration role accept cheyyadu.
30. **Why is CSRF disabled here?** The intended API credential is an explicit Authorization bearer header, not an automatically attached session cookie. If auth moves to cookies, reassess CSRF protection. **Telugu:** Cookie auth ayite CSRF malli consider cheyyali.

## 20. Revision Checklist

- [ ] Explain registration validation, duplicate check, BCrypt encoding, persistence and response mapping.
- [ ] Explain why BCrypt hashes are verified with `matches`.
- [ ] Describe JWT header/payload/signature and explain Base64 is not encryption.
- [ ] Name the implemented claims: email subject, issued-at and expiration.
- [ ] Trace `Authorization: Bearer ...` through filter, DB lookup, authority and context.
- [ ] Explain stateless session policy while acknowledging per-request DB lookup.
- [ ] Distinguish `authenticated()` from `hasRole('ADMIN')` and 401 from 403.
- [ ] Identify current exception mappings and missing explicit login 401 handler.
- [ ] Identify secrets in properties and list externalization as an improvement.
- [ ] Separate shipped behavior from future ideas such as refresh, revocation and password reset.
