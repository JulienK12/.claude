# Integration Testing Patterns

## Test Setup

```rust
#[cfg(test)]
use axum::{body::Body, http::{Request, StatusCode}};
use tower::util::ServiceExt;

async fn setup_app() -> Option<axum::Router> {
    dotenvy::dotenv().ok();
    if std::env::var("DATABASE_URL_TEST").is_err() && std::env::var("DATABASE_URL").is_err() {
        return None;  // Skip if no DB available
    }
    if std::env::var("JWT_SECRET").is_err() {
        std::env::set_var("JWT_SECRET", "test-secret-min-32-chars-required!!");
    }
    let pool = data::create_pool_for_tests().await.ok()?;
    let _ = sqlx::migrate!("./migrations").run(&pool).await.ok()?;
    let catalog = data::load_catalog_from_db(&pool).await.ok()?;
    let state = Arc::new(AppState { catalog: Arc::new(catalog), pool });
    Some(api::create_router(state))
}
```

## Request Helpers

```rust
fn json_request(method: &str, uri: &str, body: serde_json::Value) -> Request<Body> {
    Request::builder()
        .method(method)
        .uri(uri)
        .header("content-type", "application/json")
        .body(Body::from(serde_json::to_vec(&body).unwrap()))
        .unwrap()
}
```

## Test Pattern (oneshot)

```rust
#[tokio::test]
#[ignore = "requires DATABASE_URL (PostgreSQL)"]
async fn test_register_and_login() {
    let app = match setup_app().await {
        Some(a) => a,
        None => return,
    };

    let email = format!("test-{}@example.com",
        SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_secs());
    let body = json!({ "email": email, "password": "password123" });

    // Register
    let res = app.clone()
        .oneshot(json_request("POST", "/auth/register", body.clone()))
        .await.unwrap();
    assert_eq!(res.status(), StatusCode::CREATED);

    // Login
    let res = app.clone()
        .oneshot(json_request("POST", "/auth/login", body))
        .await.unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    assert!(res.headers().get("set-cookie").is_some());
}
```

## Key Points

- Use `app.clone().oneshot(req)` — each oneshot consumes the router
- `#[ignore]` tests that need a real database
- Generate unique emails with timestamp to avoid conflicts
- Extract cookies from response headers for authenticated follow-up requests
