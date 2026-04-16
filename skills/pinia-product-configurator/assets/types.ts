/**
 * Reusable TypeScript types for product configurators
 * Copy into your shared/types/ or src/types/
 */

// Console/Product Type
export type ConsoleType = 'GBC' | 'DMG' | 'GBA' | 'GBA_SP' | 'POCKET'

// Part Categories
export type PartCategory = 'shell' | 'screen' | 'lens' | 'buttons'

// A single variant (color/material option)
export interface Variant {
  id: string
  name: string
  color?: string // hex for 3D rendering
  material?: string
  basePrice: number
  supplements?: {
    name: string
    price: number
  }[]
}

// A part category with its variants
export interface Part {
  id: string
  category: PartCategory
  name: string
  consoleType: ConsoleType
  variants: Variant[]
}

// Catalog: all parts for a console
export interface Catalog {
  consoleType: ConsoleType
  parts: Part[]
  compatibilityRules: CompatibilityRule[]
}

// Compatibility constraint between parts
export interface CompatibilityRule {
  id: string
  partA: PartCategory
  partB: PartCategory
  variantAId?: string // if null, rule applies to all variants of partA
  variantBId?: string
  compatible: boolean // true = allowed, false = forbidden
  reason?: string // e.g. "requires screen cutout"
  additionalService?: {
    name: string
    price: number
  }
}

// Line item in a quote
export interface QuoteLineItem {
  id: string
  name: string
  quantity: number
  unitPrice: number
  subtotal: number
  variantId?: string
  category?: PartCategory
}

// Quote returned from backend
export interface Quote {
  id: string
  consoleType: ConsoleType
  selections: Record<PartCategory, string> // { shell: 'variant-id-1', screen: 'variant-id-2', ... }
  lineItems: QuoteLineItem[]
  subtotal: number
  total: number
  createdAt: string
}

// Saved configuration (deck)
export interface Deck {
  id: string
  userId?: string // null for guest
  name: string
  consoleType: ConsoleType
  selections: Record<PartCategory, string>
  quote: Quote
  createdAt: string
  updatedAt: string
}

// Auth user
export interface AuthUser {
  id: string
  email: string
  name?: string
  createdAt: string
}

// Auth token payload
export interface AuthToken {
  access_token: string
  token_type: string
  expires_in: number
}

// Button-level selection (for granular button colors like D-pad, A, B, Start, Select)
export interface ButtonSelection {
  [key: string]: string // { dpad: 'variant-id-1', a: 'variant-id-2', ... }
}
