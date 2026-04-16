---
name: rust-axum-sqlx
description: Build REST APIs with Rust Axum + SQLx + PostgreSQL. Supports DDD (Domain-Driven Design), hexagonal architecture (ports & adapters), clean architecture, or simpler layered approaches. Use when creating API endpoints, database queries, migrations, domain models, use cases, error handling, or auth middleware.
---

# Rust Axum + SQLx

Rust ≥ 1.75 · Axum 0.8 · SQLx 0.9 · PostgreSQL

Default approach: **layered 3-tier** (handlers → domain → repositories). Use DDD/hexagonal only when the project context warrants it (see Architecture section below).

## Dependencies

```toml
[dependencies]
axum = "0.8"
axum-extra = { version = "0.10", features = ["cookie"] }
sqlx = { version = "0.9", features = ["runtime-tokio", "tls-rustls-ring-webpki", "postgres", "macros", "migrate", "chrono", "uuid", "json"] }
serde = { version = "1", features = ["derive"] }
serde_json = "1"
tokio = { version = "1", features = ["full"] }
tower-http = { version = "0.6", features = ["cors", "trace", "fs"] }
tracing = "0.1"
tracing-subscriber = { version = "0.3", features = ["env-filter"] }
anyhow = "1"
argon2 = "0.5"
jsonwebtoken = "9"
ts-rs = "10"
uuid = { version = "1", features = ["v4"] }
thiserror = "2"

[dev-dependencies]
dotenvy = "0.15"
tower = { version = "0.5", features = ["util"] }
```

## Architecture

### Layered / 3-tier (default — CRUD, petits projets)

```
src/
├── main.rs
├── api/          # handlers, routes, error, response
├── domain/       # business logic (no HTTP, no SQL)
├── data/         # SQLx repositories
├── models/       # shared types
├── infra/        # DB pool, logging
└── logic/        # JWT, Argon2
```

### Hexagonal / DDD (logique métier complexe)

Utiliser **uniquement si** au moins une de ces conditions est vraie :
- Le CLAUDE.md du projet mentionne DDD, hexagonal, clean architecture, ports & adapters
- Le projet a déjà des dossiers `domain/`, `application/`, `infrastructure/`
- L'utilisateur demande explicitement DDD, hexagonal, ou clean architecture

```
src/
├── main.rs                      # Composition root: wire adapters to ports
├── domain/                      # DOMAIN: entities, value objects, port traits
│   ├── <aggregate>/
│   │   ├── entity.rs            # Domain entity + value objects
│   │   ├── repository.rs        # Repository trait = secondary port
│   │   └── service.rs           # Domain service (pure business logic)
│   └── error.rs                 # Domain-level errors
├── application/                 # APPLICATION: use cases orchestrate domain
│   └── <aggregate>/
│       └── create_foo.rs        # UseCase struct + execute()
├── infrastructure/              # INFRASTRUCTURE: secondary adapters
│   └── postgres/
│       └── foo_repository.rs    # Implements domain::foo::Repository trait
├── api/                         # PRIMARY ADAPTER: Axum handlers, routes
│   ├── mod.rs                   # AppState + create_router()
│   ├── routes/mod.rs
│   ├── error.rs                 # AppError + IntoResponse
│   └── response.rs              # ApiResponse<T>
└── config/                      # App config (DB pool, env vars)
```

### Layered / 3-tier (simple CRUD only)

```
src/
├── main.rs
├── api/          # handlers, routes, error, response
├── domain/       # business logic (no HTTP, no SQL)
├── data/         # SQLx repositories
├── models/       # shared types
├── infra/        # DB pool, logging
└── logic/        # JWT, Argon2
```

## Core Patterns

### Port (trait in domain)
```rust
// domain/user/repository.rs
#[async_trait::async_trait]
pub trait UserRepository: Send + Sync {
    async fn find_by_id(&self, id: &Uuid) -> Result<Option<User>, DomainError>;
    async fn save(&self, user: &User) -> Result<(), DomainError>;
}
```

### Adapter (infrastructure implementing the port)
```rust
// infrastructure/postgres/user_repository.rs
pub struct PostgresUserRepository {
    pool: PgPool,
}

#[async_trait::async_trait]
impl UserRepository for PostgresUserRepository {
    async fn find_by_id(&self, id: &Uuid) -> Result<Option<User>, DomainError> {
        // SQLx query here — see repository-patterns.md
    }
    async fn save(&self, user: &User) -> Result<(), DomainError> { ... }
}
```

### Use Case (application layer)
```rust
// application/user/create_user.rs
pub struct CreateUserUseCase {
    pub repo: Arc<dyn UserRepository>,
}

impl CreateUserUseCase {
    pub async fn execute(&self, cmd: CreateUserCommand) -> Result<User, AppError> {
        let user = User::new(cmd.email, cmd.password_hash)?;
        self.repo.save(&user).await?;
        Ok(user)
    }
}
```

### AppState (composition root)
```rust
// api/mod.rs
pub struct AppState {
    pub create_user: CreateUserUseCase,
    pub pool: PgPool,
}

// main.rs — wire adapters to use cases
let user_repo: Arc<dyn UserRepository> = Arc::new(PostgresUserRepository { pool: pool.clone() });
let state = Arc::new(AppState {
    create_user: CreateUserUseCase { repo: user_repo },
    pool,
});
```

### Handler (primary adapter)
```rust
pub async fn create_user(
    State(state): State<Arc<AppState>>,
    Json(body): Json<CreateUserRequest>,
) -> Result<impl IntoResponse, AppError> {
    let cmd = CreateUserCommand { email: body.email, password_hash: hash_password(&body.password)? };
    let user = state.create_user.execute(cmd).await?;
    Ok(ApiResponse::ok(UserResponse::from(user)))
}
```

### Router
```rust
pub fn create_router(state: Arc<AppState>) -> Router {
    Router::new()
        .route("/users", post(user_handler::create_user))
        .route("/users/{id}", get(user_handler::get_user))
        .with_state(state)
}
```

### Middleware Stack
```rust
let app = create_router(state)
    .layer(cors)
    .layer(TraceLayer::new_for_http());
```

### ts-rs Type Generation
```rust
#[derive(Debug, Serialize, TS)]
#[ts(export, export_to = "../../../shared/types/User.ts")]
pub struct UserResponse { pub id: Uuid, pub email: String }
```
Run `cargo test` to generate `.ts` files.

## Key Conventions

- Prices: `i64` centimes (API), `f64` euros (DB). Convert: `(price * 100.0).round() as i64`
- IDs: `Uuid::new_v4()`
- Errors: Log 5xx with `tracing::error!`, return generic message to client
- Response: `ApiResponse::ok(data)` → `{ "data": ... }`
- Auth: `auth_token` cookie, HttpOnly, SameSite=Lax
- Migrations: raw SQL in `migrations/`, run with `sqlx::migrate!("./migrations")`

## Detailed References

- **[ddd-hexagonal.md](references/ddd-hexagonal.md)** — Lire UNIQUEMENT si le projet utilise DDD/hexagonal (CLAUDE.md le mentionne, ou dossier `domain/`+`application/`+`infrastructure/` existe, ou demande explicite) — entités, ports, adaptateurs SQLx, câblage
- **[repository-patterns.md](references/repository-patterns.md)** — SQLx CRUD, query_as, FromRow, JSONB — use inside infrastructure adapters
- **[error-handling.md](references/error-handling.md)** — AppError enum, thiserror, IntoResponse, ApiResponse wrapper
- **[auth-patterns.md](references/auth-patterns.md)** — Custom AuthUser extractor, JWT, Argon2, cookies
- **[testing-patterns.md](references/testing-patterns.md)** — Integration tests with tower::oneshot
