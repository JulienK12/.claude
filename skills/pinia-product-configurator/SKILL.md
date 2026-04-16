---
name: pinia-product-configurator
description: Build Pinia stores for product configurators (category → variants → pricing → compatibility rules). Use when implementing dynamic product configuration UI with category-based selection, price calculation, validation rules, and backend sync.
---

# Pinia Product Configurator

## Overview

Patterns and templates for multi-category product configurators: shell/screen/buttons selection, variant pricing, compatibility validation, and backend quote integration. Handles complex state (per-category variants with granular selection like individual button colors), derived getters (total price, labels, 3D colors), and async actions (catalog fetch, quote calculation, order submission).

Use when building Vue 3 configurators where:
- Products have **categories** (shell, screen, lens, buttons)
- Each category has **variants** with color/material options
- Variants have **pricing** (base + supplements)
- **Compatibility rules** restrict certain combinations (e.g., shell + screen incompatibility)
- **Backend calculates** final quote (Axum, FastAPI, etc.)
- Auth (JWT) and **saved configurations** (deck) required

## Quick Start

### 1. Copy Base Store Types

See [types.ts](assets/types.ts) — defines Console, Part, Variant, Quote, AuthUser. Copy into your `shared/types/` or `src/types/`.

### 2. Setup Persistence (pinia-plugin-persistedstate)

```bash
npm install pinia-plugin-persistedstate
```

```ts
// main.ts
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'

const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)

app.use(pinia)
```

### 3. Create useConfiguratorStore

```ts
// src/stores/configurator.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useConfiguratorStore = defineStore('configurator', () => {
  const selectedConsole = ref<string>('GBC')
  const selections = ref<Record<string, string>>({})
  const catalog = ref<Catalog | null>(null)
  const quote = ref<Quote | null>(null)

  const fetchCatalog = async () => {
    const res = await fetch(`/api/catalog?console=${selectedConsole.value}`)
    catalog.value = await res.json()
  }

  const fetchQuote = async () => {
    const res = await fetch('/api/quote', {
      method: 'POST',
      body: JSON.stringify({ console: selectedConsole.value, selections: selections.value })
    })
    quote.value = await res.json()
  }

  const totalPrice = computed(() => quote.value?.total ?? 0)

  return { selectedConsole, selections, catalog, quote, fetchCatalog, fetchQuote, totalPrice }
}, {
  persist: {
    paths: ['selectedConsole', 'selections'] // Auto-persist selections
  }
})
```

### 3. Use Composables in Components

```vue
<script setup lang="ts">
import { useConfiguratorStore } from '@/stores/configurator'
import { useQuoteCalculation } from '@/composables/useQuoteCalculation'

const store = useConfiguratorStore()
const { totalWithTax, formattedFinalTotal, savingsSummary } = useQuoteCalculation()

onMounted(() => store.fetchCatalog())

const selectVariant = (category: string, variantId: string) => {
  store.selections[category] = variantId
  store.fetchQuote()
}
</script>

<template>
  <div>
    <p>Total with tax: {{ formattedFinalTotal }}</p>
    <p v-if="savingsSummary">💰 {{ savingsSummary }}</p>
  </div>
</template>
```

### 4. Monitor Actions (Optional)

```ts
// main.ts - Setup global action logger
pinia.use(({ store }) => {
  store.$onAction(({ name, args, after, onError }) => {
    console.log(`🔵 ${store.$id}.${name}(${JSON.stringify(args)})`)

    after((result) => {
      console.log(`✅ ${name} completed`, result)
    })

    onError((error) => {
      console.error(`❌ ${name} failed`, error)
    })
  })
})
```

See [action-listeners-monitoring.md](references/action-listeners-monitoring.md) for analytics & error tracking patterns.

## Detailed Guides

- **[store-structure.md](references/store-structure.md)** — Complete useConfiguratorStore, useAuthStore, useDeckStore architecture with getters for labels, colors, validation
- **[api-integration.md](references/api-integration.md)** — TypeScript types + fetch patterns for backend sync (catalog, quote, auth)
- **[compatibility-rules.md](references/compatibility-rules.md)** — Implement compatibility getters that validate shell/screen combos from database rules
- **[action-listeners-monitoring.md](references/action-listeners-monitoring.md)** — Subscribe to store actions for logging, analytics, error tracking with Pinia $onAction
- **[examples.md](references/examples.md)** — Full store implementations for Game Boy, Guitar, Sneaker configurators

## Bundle Contents

### scripts/
- `api-client-generator.ts` — Generate typed API client from backend schema

### references/
- `store-structure.md` — Full store architecture
- `api-integration.md` — Fetch patterns + Axum examples
- `compatibility-rules.md` — Validation logic
- `action-listeners-monitoring.md` — Logging, analytics, error tracking
- `examples.md` — Complete implementations

### assets/
- `types.ts` — TypeScript interfaces (Catalog, Quote, Variant, etc.)
- `template-stores/` — Store templates (configurator, auth, deck) with persistence plugin setup
- `template-composables/` — Reusable composables like useQuoteCalculation
