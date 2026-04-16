# DDD & Hexagonal en Rust/Axum/SQLx

> **Théorie complète** : voir skill `clean-ddd-hexagonal` (structure des couches, anti-patterns, arbres de décision).
> Ce fichier couvre uniquement la **traduction en Rust** des patterns hexagonaux.

## Structure de dossiers (Rust)

```
src/
├── main.rs                      # Composition root : branche les adaptateurs sur les ports
├── domain/                      # DOMAINE : entités, value objects, traits de port
│   ├── <aggregate>/
│   │   ├── entity.rs            # Entité + value objects
│   │   ├── repository.rs        # Trait = port secondaire (driven)
│   │   └── service.rs           # Service domaine (logique pure, sans I/O)
│   └── error.rs                 # DomainError (thiserror)
├── application/                 # APPLICATION : cas d'utilisation
│   └── <aggregate>/
│       └── create_foo.rs        # Struct UseCase + méthode execute()
├── infrastructure/              # INFRASTRUCTURE : adaptateurs secondaires
│   └── postgres/
│       └── foo_repository.rs    # Implémente le trait domain::foo::repository
└── api/                         # ADAPTATEUR PRIMAIRE : handlers Axum
    ├── mod.rs                   # AppState + create_router()
    ├── routes/
    ├── error.rs                 # AppError + IntoResponse
    └── response.rs              # ApiResponse<T>
```

## Port (trait dans le domaine)

```rust
// domain/user/repository.rs
use async_trait::async_trait;

#[async_trait]
pub trait UserRepository: Send + Sync {
    async fn find_by_id(&self, id: &Uuid) -> Result<Option<User>, DomainError>;
    async fn find_by_email(&self, email: &str) -> Result<Option<User>, DomainError>;
    async fn save(&self, user: &User) -> Result<(), DomainError>;
}
```

> Ajouter `async-trait = "0.1"` dans `Cargo.toml`.

## Entité + Value Object

```rust
// domain/user/entity.rs
#[derive(Debug, Clone)]
pub struct User {
    pub id: Uuid,
    pub email: Email,           // Value object : validé à la construction
    pub password_hash: String,
}

impl User {
    pub fn new(email: Email, password_hash: String) -> Self {
        Self { id: Uuid::new_v4(), email, password_hash }
    }
}

#[derive(Debug, Clone)]
pub struct Email(String);

impl Email {
    pub fn new(value: String) -> Result<Self, DomainError> {
        if value.contains('@') { Ok(Self(value)) }
        else { Err(DomainError::InvalidEmail(value)) }
    }
    pub fn as_str(&self) -> &str { &self.0 }
}
```

## Adaptateur SQLx (infrastructure)

La row (ligne) SQL est séparée de l'entité domaine — mapper entre les deux dans l'adaptateur.

```rust
// infrastructure/postgres/user_repository.rs
pub struct PostgresUserRepository { pool: PgPool }

#[derive(sqlx::FromRow)]
struct UserRow { id: Uuid, email: String, password_hash: String }

impl TryFrom<UserRow> for User {
    type Error = DomainError;
    fn try_from(row: UserRow) -> Result<Self, DomainError> {
        Ok(User { id: row.id, email: Email::new(row.email)?, password_hash: row.password_hash })
    }
}

#[async_trait]
impl UserRepository for PostgresUserRepository {
    async fn find_by_id(&self, id: &Uuid) -> Result<Option<User>, DomainError> {
        sqlx::query_as::<_, UserRow>("SELECT id, email, password_hash FROM users WHERE id = $1")
            .bind(id)
            .fetch_optional(&self.pool)
            .await
            .map_err(|e| DomainError::Repository(e.to_string()))?
            .map(User::try_from)
            .transpose()
    }

    async fn save(&self, user: &User) -> Result<(), DomainError> {
        sqlx::query(
            "INSERT INTO users (id, email, password_hash) VALUES ($1, $2, $3)
             ON CONFLICT (id) DO UPDATE SET email = $2, password_hash = $3"
        )
        .bind(user.id)
        .bind(user.email.as_str())
        .bind(&user.password_hash)
        .execute(&self.pool)
        .await
        .map_err(|e| DomainError::Repository(e.to_string()))?;
        Ok(())
    }
}
```

## Cas d'utilisation (application)

```rust
// application/user/create_user.rs
pub struct CreateUserCommand { pub email: String, pub password: String }

pub struct CreateUserUseCase {
    pub repo: Arc<dyn UserRepository>,
}

impl CreateUserUseCase {
    pub async fn execute(&self, cmd: CreateUserCommand) -> Result<User, DomainError> {
        let email = Email::new(cmd.email)?;
        if self.repo.find_by_email(email.as_str()).await?.is_some() {
            return Err(DomainError::AlreadyExists("Email déjà utilisé".into()));
        }
        let password_hash = hash_password(&cmd.password)
            .map_err(|e| DomainError::Repository(e.to_string()))?;
        let user = User::new(email, password_hash);
        self.repo.save(&user).await?;
        Ok(user)
    }
}
```

## AppState : câblage dans le composition root

```rust
// api/mod.rs
pub struct AppState {
    pub create_user: CreateUserUseCase,
    pub pool: PgPool,       // migrations + requêtes directes si nécessaire
}

// main.rs — seul endroit qui connaît les types concrets
let user_repo: Arc<dyn UserRepository> = Arc::new(PostgresUserRepository { pool: pool.clone() });
let state = Arc::new(AppState {
    create_user: CreateUserUseCase { repo: user_repo },
    pool,
});
```

## Handler Axum (adaptateur primaire)

```rust
pub async fn create_user(
    State(state): State<Arc<AppState>>,
    Json(body): Json<CreateUserRequest>,
) -> Result<impl IntoResponse, AppError> {
    let cmd = CreateUserCommand { email: body.email, password: body.password };
    let user = state.create_user.execute(cmd).await?;   // DomainError → AppError via From
    Ok((StatusCode::CREATED, ApiResponse::ok(UserResponse::from(user))))
}
```

## Mapping d'erreurs (domaine → API)

La conversion se fait **à la frontière API uniquement**, jamais dans le domaine ni l'application.

```rust
// api/error.rs
impl From<DomainError> for AppError {
    fn from(e: DomainError) -> Self {
        match e {
            DomainError::NotFound(msg)      => AppError::NotFound(msg),
            DomainError::InvalidEmail(msg)  => AppError::BadRequest(msg),
            DomainError::AlreadyExists(msg) => AppError::BadRequest(msg),
            DomainError::Repository(msg)    => AppError::Internal(msg),
        }
    }
}
```

## Règle des dépendances (rappel Rust)

```
api/             → application/ → domain/
infrastructure/  → domain/      (implémente ses traits)
```

`domain/` n'importe **jamais** `axum`, `sqlx`, `serde`, ni aucune crate d'infrastructure.
