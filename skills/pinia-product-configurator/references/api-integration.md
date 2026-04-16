# API Integration Patterns

Fetch patterns and error handling for backend sync with Rust/Axum or any REST API.

## Base API Client

Create `src/api/client.ts`:

```ts
import type { AuthToken, Catalog, Quote, Deck } from '@/types'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

async function apiCall<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const token = localStorage.getItem('auth_token')

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options?.headers
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  })

  if (!res.ok) {
    const error = await res.text()
    throw new Error(`API Error (${res.status}): ${error}`)
  }

  return res.json() as Promise<T>
}

export const api = {
  // Catalog
  getCatalog: (consoleType: string) =>
    apiCall<Catalog>(`/catalog?console=${consoleType}`),

  // Quote
  getQuote: (consoleType: string, selections: Record<string, string>) =>
    apiCall<Quote>('/quote', {
      method: 'POST',
      body: JSON.stringify({ console: consoleType, selections })
    }),

  // Auth
  login: (email: string, password: string) =>
    apiCall<AuthToken>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),

  getUser: () =>
    apiCall('/auth/me'),

  // Decks
  getDecks: () =>
    apiCall<Deck[]>('/decks'),

  saveDeck: (deck: Deck) =>
    apiCall<Deck>('/decks', {
      method: 'POST',
      body: JSON.stringify(deck)
    }),

  deleteDeck: (deckId: string) =>
    apiCall(`/decks/${deckId}`, { method: 'DELETE' })
}
```

## Error Handling

Wrap store actions with error boundaries:

```ts
export const useConfiguratorStore = defineStore('configurator', () => {
  const error = ref<string | null>(null)

  const fetchCatalog = async (consoleType: string) => {
    try {
      error.value = null
      const catalog = await api.getCatalog(consoleType)
      // ... update state
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Unknown error'
      console.error('Catalog fetch failed:', e)
      // Optionally: trigger user notification
    }
  }

  return { error, fetchCatalog, ... }
})
```

## Request/Response Examples

### Catalog Request/Response

**Request:**
```
GET /api/catalog?console=GBC
Authorization: Bearer <token>
```

**Response:**
```json
{
  "consoleType": "GBC",
  "parts": [
    {
      "id": "part-shell-gbc-001",
      "category": "shell",
      "name": "Game Boy Color Shell",
      "consoleType": "GBC",
      "variants": [
        {
          "id": "var-shell-001-black",
          "name": "Black",
          "color": "#000000",
          "basePrice": 15.00,
          "supplements": []
        },
        {
          "id": "var-shell-001-clear",
          "name": "Clear",
          "color": "#ffffff",
          "basePrice": 18.00,
          "supplements": [
            { "name": "Install Service", "price": 10.00 }
          ]
        }
      ]
    }
  ],
  "compatibilityRules": [
    {
      "id": "rule-001",
      "partA": "shell",
      "partB": "screen",
      "variantAId": "var-shell-001-clear",
      "variantBId": "var-screen-003-ips",
      "compatible": false,
      "reason": "IPS screen requires shell cutout, not available for clear shells",
      "additionalService": null
    }
  ]
}
```

### Quote Request/Response

**Request:**
```
POST /api/quote
Content-Type: application/json

{
  "console": "GBC",
  "selections": {
    "shell": "var-shell-001-clear",
    "screen": "var-screen-002-retro",
    "lens": "var-lens-001-glass",
    "buttons": "var-buttons-001-white"
  }
}
```

**Response:**
```json
{
  "id": "quote-abc123",
  "consoleType": "GBC",
  "selections": {
    "shell": "var-shell-001-clear",
    "screen": "var-screen-002-retro",
    "lens": "var-lens-001-glass",
    "buttons": "var-buttons-001-white"
  },
  "lineItems": [
    {
      "id": "item-001",
      "name": "Clear Shell",
      "quantity": 1,
      "unitPrice": 18.00,
      "subtotal": 18.00,
      "variantId": "var-shell-001-clear",
      "category": "shell"
    },
    {
      "id": "item-002",
      "name": "Retro Screen",
      "quantity": 1,
      "unitPrice": 45.00,
      "subtotal": 45.00,
      "variantId": "var-screen-002-retro",
      "category": "screen"
    },
    {
      "id": "item-003",
      "name": "Shell Installation",
      "quantity": 1,
      "unitPrice": 10.00,
      "subtotal": 10.00
    }
  ],
  "subtotal": 73.00,
  "total": 73.00,
  "createdAt": "2025-03-21T10:30:00Z"
}
```

## Axum Backend Example (Rust)

Quick patterns if you're implementing the backend:

```rust
// GET /api/catalog?console=GBC
#[get("/catalog")]
async fn get_catalog(
    Query(params): Query<CatalogQuery>,
    db: web::Data<Database>
) -> Result<web::Json<Catalog>> {
    let catalog = db.get_catalog(&params.console).await?;
    Ok(web::Json(catalog))
}

// POST /api/quote
#[post("/quote")]
async fn post_quote(
    req: web::Json<QuoteRequest>,
    db: web::Data<Database>
) -> Result<web::Json<Quote>> {
    let quote = db.calculate_quote(&req).await?;
    Ok(web::Json(quote))
}

// POST /api/auth/login
#[post("/auth/login")]
async fn login(
    req: web::Json<LoginRequest>,
    db: web::Data<Database>
) -> Result<web::Json<AuthToken>> {
    let user = db.find_user(&req.email).await?;
    if !verify_password(&req.password, &user.password_hash) {
        return Err("Invalid credentials".into());
    }
    let token = generate_jwt(&user.id);
    Ok(web::Json(AuthToken {
        access_token: token,
        token_type: "Bearer".to_string(),
        expires_in: 86400,
    }))
}
```
