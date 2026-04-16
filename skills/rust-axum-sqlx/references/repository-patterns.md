# Repository Patterns (SQLx)

## `query!` vs `query_as!` vs `query_as::<_, T>`

SQLx offers three approaches for queries:

### `query!` — Compile-time checked, anonymous type
Checks the SQL query at compile-time via `DATABASE_URL`. Returns an anonymous type with fields named after columns.
```rust
let rec = sqlx::query!(
    "INSERT INTO todos (description) VALUES ($1) RETURNING id",
    description
)
.fetch_one(pool)
.await?;
// rec.id is directly accessible
```
**Advantage:** Catches SQL errors at compile-time. **Constraint:** Requires `DATABASE_URL` at build time.

### `query_as!` — Compile-time checked, named struct
Like `query!` but maps directly to an existing struct.
```rust
struct Todo { id: i64, description: String, done: bool }

let todos = sqlx::query_as!(
    Todo,
    "SELECT id, description, done FROM todos ORDER BY id"
)
.fetch_all(pool)
.await?;
```
**Advantage:** No manual mapping. **Constraint:** Struct must match columns exactly.

### `query_as::<_, T>` with `#[derive(FromRow)]` — Runtime, struct mapping
No compile-time checking. Use when `DATABASE_URL` is not available at build time.
```rust
#[derive(Debug, sqlx::FromRow, Serialize)]
struct Entity {
    id: String,
    user_id: String,
    name: String,
    created_at: NaiveDateTime,
}

let entities = sqlx::query_as::<_, Entity>(
    "SELECT id, user_id, name, created_at FROM entities WHERE user_id = $1"
)
.bind(user_id)
.fetch_all(pool)
.await?;
```
**Advantage:** No `DATABASE_URL` needed at build time, clean struct mapping. **Constraint:** Errors caught at runtime only.

### `query_as::<_, (T1, T2)>` — Runtime, tuple unpacking
Same as above but maps to a tuple instead of a struct. Useful for quick one-off queries.
```rust
let row = sqlx::query_as::<_, (String, String)>(
    "SELECT id, name FROM entities WHERE id = $1"
)
.bind(id)
.fetch_one(pool)
.await?;
// Access via row.0, row.1
```

> **Recommendation:** Prefer `query!`/`query_as!` when possible for compile-time safety. Use `query_as::<_, T>` with `FromRow` as fallback. Reserve tuple unpacking for simple scalar/pair queries.

---

## CRUD with FromRow

Derive `FromRow` on your model struct, then use `query_as::<_, T>` for clean mapping:

### Create
```rust
pub async fn create(pool: &PgPool, user_id: &str, req: &CreateRequest) -> Result<Entity, sqlx::Error> {
    let id = uuid::Uuid::new_v4().to_string();
    sqlx::query_as::<_, Entity>(
        r#"
        INSERT INTO entities (id, user_id, name, created_at)
        VALUES ($1, $2, $3, NOW())
        RETURNING id, user_id, name, created_at
        "#,
    )
    .bind(&id)
    .bind(user_id)
    .bind(&req.name)
    .fetch_one(pool)
    .await
}
```

### Read (single)
```rust
pub async fn find_by_id(pool: &PgPool, id: &str) -> Result<Option<Entity>, sqlx::Error> {
    sqlx::query_as::<_, Entity>(
        "SELECT id, user_id, name, created_at FROM entities WHERE id = $1",
    )
    .bind(id)
    .fetch_optional(pool)
    .await
}
```

### Read (list with owner filter)
```rust
pub async fn list_by_user(pool: &PgPool, user_id: &str) -> Result<Vec<Entity>, sqlx::Error> {
    sqlx::query_as::<_, Entity>(
        "SELECT id, user_id, name, created_at FROM entities WHERE user_id = $1 ORDER BY created_at ASC",
    )
    .bind(user_id)
    .fetch_all(pool)
    .await
}
```

### Update (with owner check, returns Option)
```rust
pub async fn update_name(pool: &PgPool, id: &str, user_id: &str, name: &str) -> Result<Option<Entity>, sqlx::Error> {
    sqlx::query_as::<_, Entity>(
        r#"
        UPDATE entities SET name = $1, updated_at = NOW()
        WHERE id = $2 AND user_id = $3
        RETURNING id, user_id, name, updated_at
        "#,
    )
    .bind(name)
    .bind(id)
    .bind(user_id)
    .fetch_optional(pool)
    .await
}
```

### Delete (returns bool)
```rust
pub async fn delete(pool: &PgPool, id: &str, user_id: &str) -> Result<bool, sqlx::Error> {
    let result = sqlx::query("DELETE FROM entities WHERE id = $1 AND user_id = $2")
        .bind(id)
        .bind(user_id)
        .execute(pool)
        .await?;
    Ok(result.rows_affected() > 0)
}
```

## Scalar Queries
```rust
pub async fn get_blob(pool: &PgPool, id: &str) -> Result<Option<Vec<u8>>, sqlx::Error> {
    sqlx::query_scalar::<_, Option<Vec<u8>>>(
        "SELECT image_data FROM entities WHERE id = $1",
    )
    .bind(id)
    .fetch_optional(pool)
    .await?
    .flatten()
}
```

## JSONB Columns

Use `sqlx::types::Json<T>` for type-safe JSON handling:
```rust
use sqlx::types::Json;

// In your struct (with FromRow)
#[derive(Debug, sqlx::FromRow, Serialize)]
struct EntityWithConfig {
    id: String,
    config: Json<MyConfig>,
}

// Insert — wrap value in Json()
sqlx::query("INSERT INTO entities (id, config) VALUES ($1, $2)")
    .bind(&id)
    .bind(Json(&config))
    .execute(pool)
    .await?;

// Read — automatic deserialization via FromRow
let entity = sqlx::query_as::<_, EntityWithConfig>(
    "SELECT id, config FROM entities WHERE id = $1"
)
.bind(&id)
.fetch_one(pool)
.await?;
// entity.config.0 is MyConfig
```

## Price Conversion Pattern
```rust
// DB stores f64 euros, API uses i64 centimes
total_price: (row.price * 100.0).round() as i64,
// Reverse when inserting
let price_f64 = total_price as f64 / 100.0;
```

## Connection Pool Setup
```rust
pub async fn create_pool(database_url: &str) -> Result<PgPool, sqlx::Error> {
    PgPoolOptions::new()
        .max_connections(std::env::var("DATABASE_MAX_CONNECTIONS")
            .ok().and_then(|s| s.parse().ok()).unwrap_or(5))
        .acquire_timeout(Duration::from_secs(3))
        .connect(database_url)
        .await
}
```
