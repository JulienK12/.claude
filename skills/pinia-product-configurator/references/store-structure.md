# Store Structure for Product Configurators

Complete architecture for managing multi-store state: configurator selections, authentication, and saved configurations (decks).

## useConfiguratorStore

Main store managing product selections, catalog, and quote calculation.

### State

```ts
export const useConfiguratorStore = defineStore('configurator', () => {
  const selectedConsole = ref<ConsoleType>('GBC')
  const catalog = ref<Catalog | null>(null)
  const selections = ref<Record<PartCategory, string>>({}) // { shell: 'id-1', screen: 'id-2', ... }
  const buttonSelections = ref<Record<string, string>>({}) // granular: { dpad: 'color-id', a: 'color-id', ... }
  const quote = ref<Quote | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  return { selectedConsole, catalog, selections, buttonSelections, quote, loading, error }
})
```

### Getters

#### totalPrice
```ts
const totalPrice = computed(() => quote.value?.total ?? 0)
```

#### selectedLabels
Shows friendly names of current selections:
```ts
const selectedLabels = computed(() => {
  const labels: Record<string, string> = {}
  for (const [category, variantId] of Object.entries(selections.value)) {
    const part = catalog.value?.parts.find(p => p.category === category)
    const variant = part?.variants.find(v => v.id === variantId)
    labels[category] = variant?.name ?? '—'
  }
  return labels
})
```

#### selectedColors3D
Extracts colors for 3D rendering:
```ts
const selectedColors3D = computed(() => {
  const colors: Record<string, string> = {}
  for (const [category, variantId] of Object.entries(selections.value)) {
    const part = catalog.value?.parts.find(p => p.category === category)
    const variant = part?.variants.find(v => v.id === variantId)
    if (variant?.color) colors[category] = variant.color
  }
  return colors
})
```

#### compatibilityWarnings
Validates current selections against rules:
```ts
const compatibilityWarnings = computed(() => {
  const warnings: string[] = []
  const rules = catalog.value?.compatibilityRules ?? []

  for (const rule of rules) {
    const variantA = selections.value[rule.partA]
    const variantB = selections.value[rule.partB]

    if (!variantA || !variantB) continue

    // Check if rule applies to these variants
    if (rule.variantAId && rule.variantAId !== variantA) continue
    if (rule.variantBId && rule.variantBId !== variantB) continue

    if (!rule.compatible) {
      warnings.push(rule.reason ?? `${rule.partA} and ${rule.partB} are incompatible`)
    }
  }

  return warnings
})
```

#### compatibleVariants
Filter variants by category respecting compatibility:
```ts
const compatibleVariants = (category: PartCategory) =>
  computed(() => {
    const part = catalog.value?.parts.find(p => p.category === category)
    if (!part) return []

    return part.variants.filter(variant => {
      // Check compatibility rules
      const rules = catalog.value?.compatibilityRules ?? []
      for (const rule of rules) {
        if (rule.partA === category) {
          const selectedBId = selections.value[rule.partB]
          if (selectedBId && rule.variantAId === variant.id && !rule.compatible) {
            return false
          }
        }
      }
      return true
    })
  })
```

### Actions

#### async fetchCatalog
```ts
const fetchCatalog = async (consoleType?: ConsoleType) => {
  if (consoleType) selectedConsole.value = consoleType
  loading.value = true
  error.value = null

  try {
    const res = await fetch(`/api/catalog?console=${selectedConsole.value}`)
    if (!res.ok) throw new Error(`Catalog fetch failed: ${res.status}`)
    catalog.value = await res.json()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Unknown error'
  } finally {
    loading.value = false
  }
}
```

#### async fetchQuote
Posts current selections to backend for calculation:
```ts
const fetchQuote = async () => {
  loading.value = true
  error.value = null

  try {
    const res = await fetch('/api/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        console: selectedConsole.value,
        selections: selections.value,
        buttonSelections: buttonSelections.value
      })
    })
    if (!res.ok) throw new Error(`Quote fetch failed: ${res.status}`)
    quote.value = await res.json()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Unknown error'
  } finally {
    loading.value = false
  }
}
```

#### setVariant
Sets a category selection and triggers quote recalc:
```ts
const setVariant = (category: PartCategory, variantId: string) => {
  selections.value[category] = variantId
  fetchQuote()
}
```

#### setButtonColor
Sets granular button color selection:
```ts
const setButtonColor = (button: string, variantId: string) => {
  buttonSelections.value[button] = variantId
  fetchQuote()
}
```

#### resetSelections
```ts
const resetSelections = () => {
  selections.value = {}
  buttonSelections.value = {}
  quote.value = null
}
```

---

## useAuthStore

Manages JWT authentication.

### State & Actions

```ts
export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  const token = ref<string | null>(localStorage.getItem('auth_token'))
  const loading = ref(false)

  const login = async (email: string, password: string) => {
    loading.value = true
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    })
    const data: AuthToken = await res.json()
    token.value = data.access_token
    localStorage.setItem('auth_token', data.access_token)
    await fetchUser()
  }

  const logout = () => {
    token.value = null
    user.value = null
    localStorage.removeItem('auth_token')
  }

  const fetchUser = async () => {
    const res = await fetch('/api/auth/me', {
      headers: { 'Authorization': `Bearer ${token.value}` }
    })
    user.value = await res.json()
  }

  const isAuthenticated = computed(() => !!token.value && !!user.value)

  return { user, token, isAuthenticated, loading, login, logout, fetchUser }
})
```

---

## useDeckStore

Manages saved configurations (guest localStorage + authenticated cloud sync).

### State & Actions

```ts
export const useDeckStore = defineStore('deck', () => {
  const decks = ref<Deck[]>([])
  const loading = ref(false)

  // Load: cloud if authenticated, localStorage if guest
  const loadDecks = async () => {
    const auth = useAuthStore()
    loading.value = true

    if (auth.isAuthenticated) {
      const res = await fetch('/api/decks', {
        headers: { 'Authorization': `Bearer ${auth.token}` }
      })
      decks.value = await res.json()
    } else {
      const stored = localStorage.getItem('guest_decks')
      decks.value = stored ? JSON.parse(stored) : []
    }

    loading.value = false
  }

  // Save: POST to cloud if authenticated, localStorage if guest
  const saveDeck = async (name: string, quote: Quote) => {
    const auth = useAuthStore()
    const deck: Deck = {
      id: crypto.randomUUID(),
      userId: auth.user?.id,
      name,
      consoleType: quote.consoleType,
      selections: quote.selections,
      quote,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    if (auth.isAuthenticated) {
      const res = await fetch('/api/decks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${auth.token}`
        },
        body: JSON.stringify(deck)
      })
      const saved = await res.json()
      decks.value.push(saved)
    } else {
      decks.value.push(deck)
      localStorage.setItem('guest_decks', JSON.stringify(decks.value))
    }
  }

  const deleteDeck = async (deckId: string) => {
    const auth = useAuthStore()

    if (auth.isAuthenticated) {
      await fetch(`/api/decks/${deckId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${auth.token}` }
      })
    }

    decks.value = decks.value.filter(d => d.id !== deckId)
    localStorage.setItem('guest_decks', JSON.stringify(decks.value))
  }

  return { decks, loading, loadDecks, saveDeck, deleteDeck }
})
```
