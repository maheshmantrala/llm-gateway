# LLM Integration and Usage Tracking Study Notes

> Repository-based notes reviewed on 2026-12-23. Package root: `com.llmgateway`. The chapter describes the current code. **Implemented** means present in source; **tested** means covered by a checked-in test; **pending** means suggested or explicitly unverified. Pricing values below are temporary illustrative values, not verified OpenAI production rates.

## Overview

This chapter follows the project after authentication: an authenticated client submits a prompt, the gateway calls OpenAI Chat Completions, returns answer and token usage, estimates cost, persists a usage record in PostgreSQL, and allows the same authenticated user to retrieve their history.

**Implemented:** OpenAI-backed generation, prompt validation, token extraction, estimated cost, usage persistence and user-scoped history endpoint. `OpenAiProvider` is the `@Primary` implementation; `MockLlmProvider` exists as another component but is not the selected production provider in this documented flow. **Not implemented:** Gemini/Anthropic, semantic Redis caching, model routing, budget management, or provider failover. The successful real OpenAI call and PostgreSQL persistence check were reported as performed during development, but are not reproducible from the checked-in unit tests. Reset-password end-to-end testing remains pending per the project's overall status.

## Learning objectives

- Trace an HTTP prompt through controller, provider, service, cost calculation and persistence.
- Explain token usage, pricing arithmetic and the boundary between provider data and application data.
- Explain how a JWT-authenticated `User` scopes usage history.
- Distinguish mock-based unit tests from a real external integration check.

## Concepts

### LLM provider abstraction

An LLM provider is an external service that accepts model input and produces generated content. `provider.LlmProvider` declares `generateResponse(String prompt, String model)`, returning `LlmProviderResponse`. `service.LlmService` depends on that interface, not directly on an HTTP implementation. This is dependency inversion: provider-specific transport is behind a stable Java contract, making another implementation possible without changing the service contract. Spring injects `OpenAiProvider`, marked `@Primary`, when multiple `LlmProvider` beans exist.

**Telugu:** LLM provider ante prompt teesukoni AI response iche external service. Interface valla service provider implementation meeda direct ga depend avvadu.

### OpenAI HTTP integration

`provider.impl.OpenAiProvider` builds a Spring `RestClient` from injected `RestClient.Builder`, sets `baseUrl(apiUrl)` and the `Authorization: Bearer <key>` default header, then POSTs to `/chat/completions` with JSON containing `model` and a one-element user `messages` array. A blank/null model uses configured `defaultModel`; a nonblank requested model is passed through. `retrieve().body(JsonNode.class)` uses Jackson tree parsing to read response content, actual model and usage.

The key is injected from property `openai.api.key`, whose `application.properties` value is `${OPENAI_API_KEY}`. The base URL and default model properties are `openai.api.url` and `openai.model` (currently `https://api.openai.com/v1` and `gpt-6-luna` in the checked-in file). Keep credentials in environment/secret management in deployed environments. **Pending risk:** the checked-in default model is not in `ModelPricingConfig`, so a successful completion using it will then fail pricing lookup unless the request chooses a priced model or config is updated.

`RestClient` is Spring's synchronous fluent HTTP client. `.post()`, `.uri()`, `.contentType()`, `.body()`, `.retrieve()` describe the request and response. HTTP/transport failures are not specially mapped in `OpenAiProvider` here.

### Request/response DTOs

- `dto.LlmRequest`: `prompt` (must be nonblank via `@NotBlank`) and optional `model`.
- `dto.LlmProviderResponse`: internal provider result fields `model`, `content`, `usage`.
- `dto.LlmResponse`: outward fields `model`, `response`, `provider`, `usage`, `estimatedCost`.
- `dto.LlmUsage`: `promptTokens`, `completionTokens`, `totalTokens` integers. The application names align with OpenAI's `prompt_tokens`, `completion_tokens`, and `total_tokens` fields.

A DTO is a transport shape, not a persistence mapping. Provider content is called `content`; the API response exposes it as `response`.

**Telugu:** DTO ante request/response data shape. Provider DTO internal integration result; client DTO lo API field names untayi.

### Token usage

Input/prompt tokens measure tokens submitted to the model; output/completion tokens measure generated tokens; total tokens are the provider-reported combined count. Tokenization is model-dependent and is not simply a word count. `OpenAiProvider` reads `usage.prompt_tokens`, `usage.completion_tokens`, `usage.total_tokens` from the JSON tree and puts them into `LlmUsage`. The service forwards that usage unchanged to `LlmResponse` and copies the counts into `LlmUsageEntity`.

### Cost calculation

`config.ModelPricing` holds `inputPricePerMillionTokens` and `outputPricePerMillionTokens`. `config.ModelPricingConfig` exposes a `Map<String, ModelPricing>` bean with one `gpt-4.1-mini` entry: input `0.40`, output `1.60` per million tokens. These are temporary illustrative values only, not verified or production pricing.

`service.CostCalculationService.calculateCost` computes:

```text
(promptTokens × inputPricePerMillionTokens / 1,000,000)
+ (completionTokens × outputPricePerMillionTokens / 1,000,000)
```

Total tokens are informational and are not multiplied by one blended price. `LlmService` first looks up the exact provider-returned model. If absent and it starts with `gpt-4.1-mini-`, it falls back to `gpt-4.1-mini` (dated/suffixed identifiers). Other unknown models raise `IllegalArgumentException`; no usage row is saved after that exception.

Example matching the checked-in unit test: 14 prompt tokens at 0.40/M and 159 completion tokens at 1.60/M yields `14*0.40/1,000,000 + 159*1.60/1,000,000 = 0.0002600` illustrative currency units.

**Telugu:** Input/output rates veru. Tokens ni million rate tho multiply chesi add chestam. Ivi sample rates matrame.

## Architecture

### 1. OpenAI request flow

```mermaid
sequenceDiagram
  participant Client
  participant LC as LlmController
  participant LS as LlmService
  participant LP as LlmProvider
  participant OAI as OpenAiProvider
  participant API as OpenAI Chat Completions
  Client->>LC: POST /api/v1/llm/generate (LlmRequest)
  LC->>LS: generateResponse(request)
  LS->>LP: generateResponse(prompt, model)
  LP->>OAI: injected @Primary implementation
  OAI->>API: POST /chat/completions + Bearer key
  API-->>OAI: JSON choices/model/usage
  OAI-->>LS: LlmProviderResponse
  LS-->>LC: LlmResponse
  LC-->>Client: 200 JSON
```

### 2. Token usage and cost calculation flow

```mermaid
flowchart LR
  API[OpenAI JSON usage] --> OAI[OpenAiProvider]
  OAI --> U[LlmUsage: prompt/completion/total]
  U --> PR[LlmProviderResponse]
  PR --> LS[LlmService]
  LS --> MAP[modelPricingMap lookup]
  MAP --> CC[CostCalculationService]
  U --> CC
  CC --> COST[estimatedCost]
  U --> RESP[LlmResponse]
  COST --> RESP
  RESP --> CLIENT[Client]
```

### 3. Usage persistence flow

```mermaid
sequenceDiagram
  participant LS as LlmService
  participant SC as SecurityContextHolder
  participant U as User principal
  participant US as LlmUsageService
  participant R as LlmUsageRepository
  participant DB as PostgreSQL llm_usage
  LS->>SC: getContext().getAuthentication()
  SC-->>LS: Authentication
  LS->>U: getPrincipal() cast to User
  LS->>LS: populate LlmUsageEntity with userId/usage/cost
  LS->>US: saveUsage(entity)
  US->>R: save(entity)
  R->>DB: INSERT (createdAt via @PrePersist)
```

### 4. Usage History API flow

```mermaid
sequenceDiagram
  participant Client
  participant JWT as JwtAuthenticationFilter
  participant SC as SecurityContextHolder
  participant C as LlmUsageController
  participant S as LlmUsageService
  participant R as LlmUsageRepository
  participant DB as PostgreSQL
  Client->>JWT: GET /api/v1/llm/usage + Bearer JWT
  JWT->>SC: authenticate with complete User principal
  Client->>C: continue request
  C->>SC: current Authentication principal
  C->>S: getUsageHistory(user.id)
  S->>R: findByUserIdOrderByCreatedAtDesc(userId)
  R->>DB: SELECT rows for that user, newest first
  DB-->>Client: user's usage rows via controller response
```

## Implementation walkthrough

### Generate request

`controller.LlmController` is rooted at `/api/v1/llm`; its `@PostMapping("/generate")` validates the JSON `LlmRequest`, calls `LlmService.generateResponse`, and returns HTTP 200 with `LlmResponse`. Security configuration requires authentication for this route.

`LlmService` coordinates provider invocation, output mapping, pricing lookup and calculation, authenticated principal lookup, entity construction, and `LlmUsageService.saveUsage`. The response provider label is currently hard-coded to `OpenAI`. The interface abstraction is present, but this service currently labels usage as OpenAI and pricing lookup is tied to the OpenAI model map; this is not complete multi-provider routing.

### User identity and persistence

`JwtAuthenticationFilter` loads the `User` entity by JWT subject/email and passes that complete entity as principal in `UsernamePasswordAuthenticationToken`. Consequently `SecurityContextHolder` exposes `User`, including its database id, to `LlmService` and `LlmUsageController`. Both cast `authentication.getPrincipal()` to `User`; generation stores `user.getId()`, while history queries that ID. This is why the complete `User` principal is useful: the code needs more than the email string to associate and filter records.

`LlmUsageEntity` is a JPA entity mapped with `@Entity` and `@Table(name="llm_usage")`. It is distinct from `LlmUsage`: the DTO carries provider token counts in memory; the entity carries database identity, user association, model/provider, cost, and timestamp. The entity stores `userId` as a `Long` scalar; it does not declare a JPA `@ManyToOne User` relationship or foreign key mapping in this class.

`LlmUsageRepository extends JpaRepository<LlmUsageEntity, Long>`. Its derived method `findByUserIdOrderByCreatedAtDesc(Long userId)` expresses filter-by-user and descending creation time. `LlmUsageService` wraps save and history queries. With `spring.jpa.hibernate.ddl-auto=update`, Hibernate can create/update the `llm_usage` table from entity mappings when the application starts; this is schema auto-update, not a migration history. `@PrePersist onCreate()` sets `createdAt = LocalDateTime.now()` before insert; `updatable=false` prevents Hibernate updates to that column.

### Actual table structure

Based on entity annotations (exact physical identifier types/default syntax are dialect-generated):

| Column | Java type | Constraint / meaning |
|---|---|---|
| `id` | `Long` | Primary key, `GenerationType.IDENTITY` |
| `user_id` | `Long` | Non-null user ID scalar |
| `model` | `String` | Non-null model identifier |
| `provider` | `String` | Non-null provider label |
| `prompt_tokens` | `int` | Non-null input token count |
| `completion_tokens` | `int` | Non-null output token count |
| `total_tokens` | `int` | Non-null provider total |
| `estimated_cost` | `double` | Non-null estimated cost |
| `created_at` | `LocalDateTime` | Non-null; set before insert, non-updatable |

Physical snake_case naming follows Hibernate naming strategy. No explicit column lengths, indexes, `@ManyToOne`, or database migration are defined in this entity.

### Usage history API

`GET /api/v1/llm/usage` has no user ID request parameter. `LlmUsageController.getUsageHistory()` reads the current authenticated `User`, then calls `LlmUsageService.getUsageHistory(user.getId())`. The repository query is therefore scoped to the caller. This prevents a caller from selecting another user's ID through this API; authorization and data isolation depend on deriving the ID server-side. This is essential privacy and tenant isolation behavior.

## Important code snippets

### OpenAI request and parsing (`OpenAiProvider`)

```java
JsonNode apiResponse = restClient.post()
    .uri("/chat/completions")
    .contentType(MediaType.APPLICATION_JSON)
    .body(Map.of(
        "model", selectedModel,
        "messages", new Object[]{Map.of("role", "user", "content", prompt)}
    ))
    .retrieve()
    .body(JsonNode.class);

String answer = apiResponse.path("choices").path(0)
    .path("message").path("content").asText();
JsonNode usageNode = apiResponse.path("usage");
```

### Cost formula (`CostCalculationService`)

```java
double inputCost = usage.getPromptTokens()
        * pricing.getInputPricePerMillionTokens() / 1_000_000.0;
double outputCost = usage.getCompletionTokens()
        * pricing.getOutputPricePerMillionTokens() / 1_000_000.0;
return inputCost + outputCost;
```

### User scoping (`LlmUsageController`)

```java
Authentication authentication =
    SecurityContextHolder.getContext().getAuthentication();
User user = (User) authentication.getPrincipal();
return ResponseEntity.ok(llmUsageService.getUsageHistory(user.getId()));
```

## API documentation

| Method/path | Authentication | Request | Success response |
|---|---|---|---|
| `POST /api/v1/llm/generate` | Required | `{"prompt":"Explain dependency injection","model":"gpt-4.1-mini"}`; model optional | `LlmResponse`: `model`, `response`, `provider`, `usage` (`promptTokens`, `completionTokens`, `totalTokens`), `estimatedCost` |
| `GET /api/v1/llm/usage` | Required | No body or user ID | JSON array of `LlmUsageEntity` rows for authenticated user, newest first |

`LlmRequest.prompt` blank validation is active through `@Valid`. No endpoint-specific error contract for upstream OpenAI errors or unknown pricing is defined in these classes; do not assume a custom status/body mapping.

## Testing

**Checked-in tests and exact methods:**

- `CostCalculationServiceTest.shouldCalculateCostCorrectly()` creates pricing and usage values, calls the real service directly, and asserts `0.0002600` with tolerance `1e-9`. This is a unit test without Spring or network.
- `LlmUsageServiceTest.shouldSaveUsageSuccessfully()` uses Mockito to stub repository `save`, asserts returned fields, and verifies save invocation.
- `LlmUsageHistoryTest.shouldReturnUsageHistoryForSpecificUser()` stubs the derived repository query, checks returned rows and user ID, and verifies the exact user-scoped method call.
- `LlmGatewayApplicationTests.contextLoads()` is a `@SpringBootTest` context-start test; it is not an OpenAI or persistence flow assertion.

JUnit 5 provides `@Test` and assertions. Mockito provides isolated collaborators: `@Mock` creates the repository double, `@InjectMocks` constructs `LlmUsageService` with it, and `@ExtendWith(MockitoExtension.class)` initializes Mockito for the JUnit Jupiter test. These tests are unit tests: repository behavior, database schema, JWT principal behavior and actual provider HTTP are not exercised by them. No checked-in test calls OpenAI; avoiding real calls makes tests deterministic and avoids network/key/cost dependency. A successful real OpenAI API test and PostgreSQL persistence verification were performed during development according to project notes/context, but are not represented by a checked-in integration test and should be repeated with controlled credentials when needed.

**Telugu:** Unit test lo dependency ni mock chesi mana service logic matrame test chestam. Real API test ki network/key/cost untayi; checked-in tests OpenAI ni call cheyyavu.

## Interview questions

For each answer, **Definition**, **Why**, **Project**, Telugu and **Follow-up** are included.

1. **What is a Java interface?** Definition: A contract of methods a type promises to implement. Why: It separates callers from concrete implementations. Project: `LlmProvider.generateResponse` is implemented by `OpenAiProvider` and `MockLlmProvider`. Telugu: Interface common contract istundi. Follow-up: How do default and static interface methods differ?
2. **Why inject `LlmProvider` instead of `OpenAiProvider`?** Definition: Depend on an abstraction. Why: Reduce coupling and permit replacement/testing. Project: `LlmService` constructor takes `LlmProvider`; `OpenAiProvider` is `@Primary`. Telugu: Service implementation details ki lock avvadu. Follow-up: What happens when two beans match?
3. **What does `@Primary` do?** Definition: Marks preferred bean for ambiguous type injection. Why: Resolve multiple candidates. Project: OpenAI is preferred when both provider components implement `LlmProvider`. Telugu: Multiple beans unte default candidate select chestundi. Follow-up: When would `@Qualifier` be preferable?
4. **What is dependency injection?** Definition: A container supplies an object's collaborators. Why: Makes lifecycle and wiring consistent and supports substitution. Project: Spring injects provider, pricing map, cost and usage services into `LlmService`. Telugu: Object dependencies ni Spring provide chestundi. Follow-up: Constructor vs field injection?
5. **Why use a service layer?** Definition: A layer for application operations and coordination. Why: Keep controllers focused on HTTP. Project: `LlmService` composes provider output, pricing, identity and persistence. Telugu: Business flow service lo organize avutundi. Follow-up: Where should transaction boundaries live?
6. **What is Spring `RestClient`?** Definition: Synchronous fluent HTTP client. Why: Make outbound HTTP requests with Spring integration. Project: `OpenAiProvider` posts JSON to `/chat/completions`. Telugu: Java nundi HTTP request pampadaniki client. Follow-up: When might `WebClient` be chosen?
7. **What is a REST endpoint?** Definition: An HTTP method/path exposing a resource or operation. Why: Gives clients a standard interface. Project: `POST /api/v1/llm/generate` accepts prompt JSON. Telugu: Method/path dwara API operation expose chestam. Follow-up: Why use POST for generation?
8. **Why use DTOs?** Definition: Data transfer objects define boundary data shapes. Why: Decouple API/provider representations from persistence/domain details. Project: `LlmRequest`, `LlmProviderResponse`, `LlmResponse`, `LlmUsage`. Telugu: Boundary data ni clear ga represent chestayi. Follow-up: Why not return JPA entities from every endpoint?
9. **How does Jackson `JsonNode` help?** Definition: Tree representation of JSON. Why: Read dynamic response fields without defining full provider response classes. Project: OpenAI choices/message/content and usage are accessed with `.path()`. Telugu: JSON tree nundi fields access cheyyachu. Follow-up: Trade-offs vs typed response records?
10. **What are prompt and completion tokens?** Definition: Counts for submitted and generated tokens. Why: Providers meter usage and pricing can differ by direction. Project: `LlmUsage` stores both counts. Telugu: Input tokens prompt; output tokens generated answer. Follow-up: Are tokens equivalent to words?
11. **Why retain total tokens?** Definition: Provider's aggregate usage count. Why: Reporting and consistency checks. Project: `total_tokens` is copied into response and entity. Telugu: Combined count reporting kosam. Follow-up: Should the application recompute it?
12. **How does usage move through the app?** Definition: Data propagation between layers. Why: Preserve provider metering for client and records. Project: JSON → `LlmUsage` → `LlmProviderResponse` → `LlmResponse` and `LlmUsageEntity`. Telugu: Provider usage response, DB rendu flows ki velthundi. Follow-up: How handle absent usage fields?
13. **How is estimated cost calculated?** Definition: Sum of input and output token charges. Why: Estimate per-request spend. Project: `CostCalculationService` divides token-rate products by one million. Telugu: Input cost plus output cost. Follow-up: Why use decimal arithmetic for money?
14. **Why separate `ModelPricing` from calculation logic?** Definition: Configuration data separated from algorithm. Why: Change rates without rewriting formula. Project: map entry stores separate per-million rates; service calculates. Telugu: Rate data, calculation logic separate. Follow-up: How would you load rates dynamically?
15. **Why handle dated model identifiers?** Definition: Normalize versioned model names to a configured pricing key. Why: Returned model may include a suffix. Project: `gpt-4.1-mini-*` falls back to `gpt-4.1-mini`. Telugu: Suffix unna model ki base rate lookup. Follow-up: What risks come with broad prefix matching?
16. **Why label rates illustrative?** Definition: Values are examples rather than verified current provider prices. Why: Prices can change and affect estimates. Project: `ModelPricingConfig` contains 0.40/1.60 sample rates. Telugu: Production billing mundu rates verify cheyyali. Follow-up: How would you version pricing?
17. **What is a JPA entity?** Definition: Java class mapped to a database table. Why: Let ORM persist object state. Project: `LlmUsageEntity` maps to `llm_usage`. Telugu: Java object table row ga map avutundi. Follow-up: What is the persistence context?
18. **DTO vs entity?** Definition: DTO is transport shape; entity is persistence mapping. Why: Different lifecycle and concerns. Project: `LlmUsage` has token counts; entity adds ID, userId, provider, cost and timestamp. Telugu: API data vs DB data model. Follow-up: Why avoid binding request DTO directly to entity?
19. **What does Spring Data JPA provide?** Definition: Repository abstraction with generated implementations. Why: Reduce repetitive persistence code. Project: `LlmUsageRepository extends JpaRepository`. Telugu: CRUD/query implementation Spring generate chestundi. Follow-up: How does query derivation parse method names?
20. **Explain the derived history method.** Definition: Repository query generated from method name. Why: Express filter and sort declaratively. Project: `findByUserIdOrderByCreatedAtDesc` returns one user's newest rows first. Telugu: User ID filter, created time descending. Follow-up: When should use `@Query`?
21. **What is `@PrePersist`?** Definition: JPA lifecycle callback before first insert. Why: Set creation metadata. Project: `LlmUsageEntity.onCreate()` sets `createdAt`. Telugu: Insert mundu timestamp set chestundi. Follow-up: How does it differ from `@PreUpdate`?
22. **How does Hibernate create the table here?** Definition: ORM schema generation/update from entity metadata. Why: Convenient local development. Project: `ddl-auto=update` and `@Entity` mapping. Telugu: Entity mapping batti schema update. Follow-up: Why use Flyway/Liquibase in production?
23. **How is current user identified?** Definition: Authentication principal established for request. Why: Scope operations to authenticated identity. Project: `JwtAuthenticationFilter` puts the complete `User` entity in the token's principal. Telugu: JWT filter principal lo User pettundi. Follow-up: What data should a principal contain?
24. **Why store full `User` principal?** Definition: Principal is authenticated identity object. Why: This flow needs database ID as well as identity. Project: generation and history cast principal to `User` and use `getId()`. Telugu: User ID direct ga dorukutundi. Follow-up: What are risks of storing an entity as principal?
25. **How does history prevent cross-user access?** Definition: Server derives owner ID from authentication rather than client input. Why: Enforce row-level isolation. Project: controller sends `user.getId()` to service/repository. Telugu: Client vere ID pampalekunda server own ID use chestundi. Follow-up: How would you test authorization at controller level?
26. **What is `SecurityContextHolder`?** Definition: Spring Security holder for current authentication. Why: Access principal/authorities during request processing. Project: `LlmUsageController` reads current `User`. Telugu: Current request authentication context. Follow-up: How is context cleared/managed across threads?
27. **What is Mockito `@Mock`?** Definition: Creates a test double. Why: Isolate a unit from external collaborators. Project: usage tests mock `LlmUsageRepository`. Telugu: Dependency fake create chesi isolate chestam. Follow-up: Mock vs stub?
28. **What does `@InjectMocks` do?** Definition: Creates target and injects available mocks. Why: Set up unit under test. Project: injects repository mock into `LlmUsageService`. Telugu: Mocks ni service lo inject chestundi. Follow-up: Does it start the Spring container?
29. **Unit vs integration test?** Definition: Unit tests isolate a component; integration tests exercise connected components. Why: Different tests locate different failure classes. Project: service tests mock repositories; reported real OpenAI/PostgreSQL check is external integration verification, not checked-in. Telugu: Unit isolate; integration parts kalipi test. Follow-up: What should a repository integration test use?
30. **Is this a complete multi-provider gateway?** Definition: Multi-provider design allows multiple model vendors behind a shared contract. Why: Portability and extensibility. Project: interface and mock bean exist, but `OpenAiProvider` is primary and service hard-codes provider label/pricing assumptions; no Gemini/Anthropic integration or routing is implemented. Telugu: Interface foundation undi, kani vendors/routing complete kaadu. Follow-up: How would you design provider capability and pricing selection?

## Key takeaways

- OpenAI transport lives in `OpenAiProvider`; orchestration lives in `LlmService`.
- Provider token usage is surfaced to clients and copied into a user-associated persistence record.
- Estimated cost uses separate input/output rates; current rates are illustrative only.
- History is scoped using the JWT-authenticated `User` ID and sorted newest-first.
- Checked-in tests cover cost arithmetic and mocked usage service behavior, not live provider/database behavior.

## Pending improvements

- Verify and externalize model pricing before presenting costs as billing-grade; consider `BigDecimal`, currency, pricing effective dates and unknown-model handling.
- Align configured default model with a pricing entry and handle provider failures/invalid response bodies with a deliberate API error contract.
- Add integration tests for HTTP request serialization, JWT user scoping, JPA schema/persistence, and controller behavior; keep live OpenAI checks opt-in.
- Consider a `User` relationship/foreign key, indexes for user/time history queries, pagination, retention policy and schema migrations.
- Add other provider implementations and explicit provider/model selection only when implemented; current abstraction alone is not multi-provider routing.
- Keep Redis caching, budgets, rate limits and reset-password end-to-end testing as separate future work; they are not delivered by this module.
