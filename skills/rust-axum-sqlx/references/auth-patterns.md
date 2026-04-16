# Auth Patterns (JWT + Argon2)

## Custom AuthUser Extractor

Automatically extracts user from JWT cookie on protected routes:

```rust
#[derive(Debug, Clone)]
pub struct AuthUser {
    pub user_id: String,
    pub email: String,
}

// No #[async_trait] needed — Rust 1.75+ has native async trait support
impl<S: Send + Sync> axum::extract::FromRequestParts<S> for AuthUser {
    type Rejection = (StatusCode, &'static str);

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        let jar = CookieJar::from_headers(&parts.headers);
        let token = jar
            .get("auth_token")
            .map(|c| c.value().to_string())
            .ok_or((StatusCode::UNAUTHORIZED, "Cookie auth_token absent"))?;

        let claims = verify_jwt(&token)
            .map_err(|_| (StatusCode::UNAUTHORIZED, "JWT invalide ou expiré"))?;

        Ok(AuthUser { user_id: claims.sub, email: claims.email })
    }
}
```

Usage — just add `AuthUser` to handler params:
```rust
pub async fn me(AuthUser { user_id, email }: AuthUser) -> impl IntoResponse {
    ApiResponse::ok(UserInfo { id: user_id, email })
}
```

## JWT (jsonwebtoken crate)

```rust
#[derive(Debug, Serialize, Deserialize)]
pub struct JwtClaims {
    pub sub: String,     // user_id
    pub email: String,
    pub exp: i64,
    pub iat: i64,
}

pub fn generate_jwt(user_id: &str, email: &str) -> Result<String, String> {
    let secret = std::env::var("JWT_SECRET").map_err(|_| "JWT_SECRET not set")?;
    let now = SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_secs() as i64;

    let claims = JwtClaims {
        sub: user_id.to_string(),
        email: email.to_string(),
        exp: now + 7 * 24 * 3600,  // 7 days
        iat: now,
    };

    encode(&Header::default(), &claims, &EncodingKey::from_secret(secret.as_bytes()))
        .map_err(|e| e.to_string())
}

pub fn verify_jwt(token: &str) -> Result<JwtClaims, String> {
    let secret = std::env::var("JWT_SECRET").map_err(|_| "JWT_SECRET not set")?;
    let mut validation = Validation::default();
    validation.validate_exp = true;

    decode::<JwtClaims>(token, &DecodingKey::from_secret(secret.as_bytes()), &validation)
        .map(|td| td.claims)
        .map_err(|e| format!("JWT verification failed: {}", e))
}
```

## Password Hashing (Argon2)

```rust
use argon2::{Argon2, PasswordHash, PasswordHasher, PasswordVerifier};
use argon2::password_hash::{rand_core::OsRng, SaltString};

pub fn hash_password(password: &str) -> Result<String, argon2::password_hash::Error> {
    let salt = SaltString::generate(&mut OsRng);
    Argon2::default().hash_password(password.as_bytes(), &salt).map(|h| h.to_string())
}

pub fn verify_password(password: &str, hash: &str) -> Result<bool, argon2::password_hash::Error> {
    let parsed = PasswordHash::new(hash)?;
    Ok(Argon2::default().verify_password(password.as_bytes(), &parsed).is_ok())
}
```

## Login Handler (Cookie Pattern)

```rust
pub async fn login(
    State(state): State<Arc<AppState>>,
    jar: CookieJar,
    Json(body): Json<LoginRequest>,
) -> Result<(CookieJar, (StatusCode, Json<ApiResponse<UserResponse>>)), ...> {
    let user = auth_repo::find_user_by_email(&state.pool, &body.email).await??;
    let ok = verify_password(&body.password, &user.password_hash)??;
    if !ok { return Err((...)); }

    let token = generate_jwt(&user.id, &user.email)??;

    let mut cookie = Cookie::new("auth_token", token);
    cookie.set_path("/");
    cookie.set_http_only(true);
    cookie.set_secure(std::env::var("COOKIE_SECURE").map(|v| v == "true").unwrap_or(false));
    cookie.set_same_site(SameSite::Lax);

    Ok((jar.add(cookie), (StatusCode::OK, Json(ApiResponse::ok(...)))))
}
```

## Logout (Cookie Removal)

```rust
pub async fn logout(jar: CookieJar) -> (CookieJar, StatusCode) {
    let mut removal = Cookie::build(("auth_token", "")).path("/").build();
    removal.make_removal();
    (jar.remove(removal), StatusCode::NO_CONTENT)
}
```
