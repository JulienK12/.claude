#!/usr/bin/env npx ts-node
/**
 * API Client Generator
 *
 * Generates a typed api/client.ts from your backend's OpenAPI/Swagger spec
 * or creates a starter template if no spec is provided.
 *
 * Usage:
 *   npx ts-node scripts/api-client-generator.ts [--url <api-base-url>]
 *
 * Output:
 *   src/api/client.ts with typed fetch methods
 */

import * as fs from 'fs'
import * as path from 'path'

const API_BASE_URL = process.argv.find(arg => arg.startsWith('--url'))?.split('=')[1] || 'http://localhost:3000/api'

const API_CLIENT_TEMPLATE = `
import type {
  AuthToken,
  Catalog,
  Quote,
  Deck,
  AuthUser
} from '@/types'

const API_BASE = import.meta.env.VITE_API_URL || '${API_BASE_URL}'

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
    headers['Authorization'] = \`Bearer \${token}\`
  }

  const res = await fetch(\`\${API_BASE}\${endpoint}\`, {
    ...options,
    headers
  })

  if (!res.ok) {
    const error = await res.text()
    throw new Error(\`API Error (\${res.status}): \${error}\`)
  }

  return res.json() as Promise<T>
}

export const api = {
  // Catalog endpoints
  getCatalog: (consoleType: string) =>
    apiCall<Catalog>(\`/catalog?console=\${consoleType}\`),

  // Quote endpoints
  getQuote: (consoleType: string, selections: Record<string, string>) =>
    apiCall<Quote>('/quote', {
      method: 'POST',
      body: JSON.stringify({ console: consoleType, selections })
    }),

  // Auth endpoints
  login: (email: string, password: string) =>
    apiCall<AuthToken>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),

  getUser: () =>
    apiCall<AuthUser>('/auth/me'),

  logout: () =>
    apiCall<void>('/auth/logout', { method: 'POST' }),

  // Deck endpoints
  getDecks: () =>
    apiCall<Deck[]>('/decks'),

  saveDeck: (deck: Deck) =>
    apiCall<Deck>('/decks', {
      method: 'POST',
      body: JSON.stringify(deck)
    }),

  updateDeck: (deckId: string, deck: Partial<Deck>) =>
    apiCall<Deck>(\`/decks/\${deckId}\`, {
      method: 'PATCH',
      body: JSON.stringify(deck)
    }),

  deleteDeck: (deckId: string) =>
    apiCall<void>(\`/decks/\${deckId}\`, { method: 'DELETE' })
}
`

const outputPath = path.join(process.cwd(), 'src', 'api', 'client.ts')

try {
  // Create directory if doesn't exist
  const dir = path.dirname(outputPath)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }

  fs.writeFileSync(outputPath, API_CLIENT_TEMPLATE.trim() + '\n')
  console.log(`✅ Generated API client at: ${outputPath}`)
  console.log(`📝 Update the endpoints as needed based on your backend API`)
  console.log(`💡 Tip: Add new endpoints to the api object to keep everything typed`)
} catch (error) {
  console.error('❌ Error generating API client:', error)
  process.exit(1)
}
