# Compatibility Rules

Validation logic for enforcing part compatibility constraints.

## Overview

Compatibility rules are stored in the database (`Catalog.compatibilityRules`) and define:
- Which parts can/cannot be combined
- Optional additional services triggered by certain combinations
- User-friendly explanations

Example: "IPS screen requires shell cutout" → if user selects clear shell + IPS screen, this combo is forbidden.

## Store Implementation

### Getter: compatibilityWarnings

Returns array of warning messages for current selections:

```ts
const compatibilityWarnings = computed(() => {
  const warnings: string[] = []
  if (!catalog.value) return warnings

  const { rules } = catalog.value
  const { shell, screen, lens, buttons } = selections.value

  for (const rule of rules) {
    // Skip if rule doesn't apply to current selection
    if (!shell && rule.partA === 'shell') continue
    if (!screen && rule.partB === 'screen') continue

    // Check if variants match
    const variantASelected = selections.value[rule.partA]
    const variantBSelected = selections.value[rule.partB]

    if (!variantASelected || !variantBSelected) continue

    // Apply variant-specific rules
    if (rule.variantAId && rule.variantAId !== variantASelected) continue
    if (rule.variantBId && rule.variantBId !== variantBSelected) continue

    // Rule matches current selection
    if (!rule.compatible) {
      warnings.push(rule.reason ?? `Incompatible combination: ${rule.partA} + ${rule.partB}`)
    }
  }

  return warnings
})
```

### Getter: isValidSelection

Returns boolean; used to disable checkout button:

```ts
const isValidSelection = computed(() => {
  return compatibilityWarnings.value.length === 0
})
```

### Getter: suggestedServices

Returns auto-triggered services (e.g., "Screen installation + shell cutout"):

```ts
const suggestedServices = computed(() => {
  const services: { name: string; price: number }[] = []
  if (!catalog.value) return services

  const rules = catalog.value.compatibilityRules

  for (const rule of rules) {
    const variantAId = selections.value[rule.partA]
    const variantBId = selections.value[rule.partB]

    if (!variantAId || !variantBId) continue
    if (rule.variantAId && rule.variantAId !== variantAId) continue
    if (rule.variantBId && rule.variantBId !== variantBId) continue

    // Rule matches and has optional service
    if (rule.compatible && rule.additionalService) {
      // Avoid duplicates
      if (!services.find(s => s.name === rule.additionalService!.name)) {
        services.push(rule.additionalService)
      }
    }
  }

  return services
})
```

## Database Schema (Rust/Axum Example)

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CompatibilityRule {
    pub id: String,
    pub part_a: String,           // "shell" | "screen" | "lens" | "buttons"
    pub part_b: String,
    pub variant_a_id: Option<String>,  // null = rule applies to all variants
    pub variant_b_id: Option<String>,
    pub compatible: bool,
    pub reason: Option<String>,
    pub additional_service: Option<AdditionalService>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AdditionalService {
    pub name: String,
    pub price: f64,
}

// Example rules in DB:
// {
//   "id": "rule-shell-screen-001",
//   "part_a": "shell",
//   "part_b": "screen",
//   "variant_a_id": "var-shell-001-clear",
//   "variant_b_id": "var-screen-003-ips",
//   "compatible": false,
//   "reason": "IPS screen requires opaque shell"
// }
//
// {
//   "id": "rule-shell-screen-002",
//   "part_a": "shell",
//   "part_b": "screen",
//   "variant_a_id": null,  // all shells
//   "variant_b_id": "var-screen-003-ips",
//   "compatible": true,
//   "reason": null,
//   "additional_service": {
//     "name": "IPS Installation Fee",
//     "price": 15.00
//   }
// }
```

## UI Components

### WarningBanner Component

Display compatibility warnings:

```vue
<script setup lang="ts">
import { useConfiguratorStore } from '@/stores/configurator'

const store = useConfiguratorStore()
</script>

<template>
  <div v-if="store.compatibilityWarnings.length > 0" class="p-4 bg-yellow-50 border border-yellow-200 rounded">
    <h3 class="text-sm font-semibold text-yellow-800">Compatibility Warnings</h3>
    <ul class="mt-2 text-sm text-yellow-700">
      <li v-for="warning in store.compatibilityWarnings" :key="warning" class="flex items-start">
        <span class="mr-2">⚠️</span>
        {{ warning }}
      </li>
    </ul>
  </div>
</template>
```

### ValidateCheckout Button

```vue
<button
  :disabled="!store.isValidSelection"
  @click="checkout"
  class="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-50"
>
  {{ store.isValidSelection ? 'Proceed to Checkout' : 'Fix Incompatibilities' }}
</button>
```

## Testing Compatibility

Mock rules for testing:

```ts
const mockRules: CompatibilityRule[] = [
  {
    id: '1',
    partA: 'shell',
    partB: 'screen',
    variantAId: 'shell-clear',
    variantBId: 'screen-ips',
    compatible: false,
    reason: 'IPS screen needs opaque shell'
  },
  {
    id: '2',
    partA: 'shell',
    partB: 'screen',
    variantAId: null,
    variantBId: 'screen-ips',
    compatible: true,
    additionalService: { name: 'IPS Install', price: 15 }
  }
]

// Test scenario: shell-clear + screen-ips → should show warning
const store = useConfiguratorStore()
store.catalog = { rules: mockRules, ... }
store.selections = { shell: 'shell-clear', screen: 'screen-ips', ... }
expect(store.compatibilityWarnings).toContain('IPS screen needs opaque shell')
```
