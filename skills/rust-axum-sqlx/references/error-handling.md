# Error Handling

## AppError (thiserror + IntoResponse)

```rust
use axum::response::{IntoResponse, Response};
use axum::http::StatusCode;
use axum::Json;
use thiserror::Error;

#[derive(Error, Debug)]
pub enum AppError {
    #[error("Database error: {0}")]
    Database(#[from] sqlx::Error),

    #[error("Internal server error: {0}")]
    Internal(String),

    #[error("Not found: {0}")]
    NotFound(String),

    #[error("Bad request: {0}")]
    BadRequest(String),

    #[error("Compatibility error: {0}")]
    Compatibility(String, Option<serde_json::Value>),
}

impl From<anyhow::Error> for AppError {
    fn from(err: anyhow::Error) -> Self {
        AppError::Internal(err.to_string())
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, code, details) = match &self {
            AppError::Database(_) => (StatusCode::INTERNAL_SERVER_ERROR, "DATABASE_ERROR", None),
            AppError::Internal(_) => (StatusCode::INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", None),
            AppError::NotFound(_) => (StatusCode::NOT_FOUND, "NOT_FOUND", None),
            AppError::BadRequest(_) => (StatusCode::BAD_REQUEST, "BAD_REQUEST", None),
            AppError::Compatibility(_, d) => (StatusCode::BAD_REQUEST, "COMPATIBILITY_ERROR", d.clone()),
        };

        // Never expose internal details to client
        let message = if status == StatusCode::INTERNAL_SERVER_ERROR {
            tracing::error!(error = ?self, "Unhandled error");
            "Internal Server Error".to_string()
        } else {
            self.to_string()
        };

        (status, Json(serde_json::json!({
            "error": { "code": code, "message": message, "details": details }
        }))).into_response()
    }
}
```

## ApiResponse Wrapper

```rust
#[derive(Debug, Serialize)]
pub struct ApiResponse<T: Serialize> {
    pub data: T,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub meta: Option<serde_json::Value>,
}

impl<T: Serialize> ApiResponse<T> {
    pub fn ok(data: T) -> Self {
        Self { data, meta: None }
    }
}

impl<T: Serialize> IntoResponse for ApiResponse<T> {
    fn into_response(self) -> Response {
        (StatusCode::OK, Json(self)).into_response()
    }
}
```

## Usage in Handlers

```rust
// Return success
Ok(ApiResponse::ok(result))

// Return domain error mapped to AppError
pricing::calculate_quote(&config, &catalog)
    .map_err(|e| match e {
        PricingError::VariantNotFound(msg) => AppError::NotFound(msg),
        PricingError::Incompatible(msg, details) => AppError::Compatibility(msg, details),
        _ => AppError::BadRequest(e.to_string()),
    })?;
```
