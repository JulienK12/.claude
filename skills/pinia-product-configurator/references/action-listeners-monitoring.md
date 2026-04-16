# Action Listeners & Monitoring

Subscribe to store actions for logging, analytics, and error tracking.

## Overview

Pinia's `$onAction` hook allows you to observe all actions in a store. Useful for:
- **Development**: Logging action calls and results
- **Analytics**: Track user interactions
- **Error Monitoring**: Capture failures for debugging
- **Performance**: Measure action execution time

## Basic Setup

### Global Action Logger (main.ts)

```ts
import { createPinia } from 'pinia'

const pinia = createPinia()

// Log all actions across all stores
pinia.use(({ store }) => {
  store.$onAction(({ name, args, after, onError }) => {
    const startTime = Date.now()
    console.log(`🔵 [${store.$id}] ${name}(${JSON.stringify(args)})`)

    after((result) => {
      const duration = Date.now() - startTime
      console.log(`✅ [${store.$id}] ${name} completed in ${duration}ms`, result)
    })

    onError((error) => {
      const duration = Date.now() - startTime
      console.error(`❌ [${store.$id}] ${name} failed in ${duration}ms`, error)
    })
  })
})

app.use(pinia)
```

### Store-Level Monitoring

Monitor specific store actions:

```ts
// In a component or setup function
const store = useConfiguratorStore()

store.$onAction(({ name, after, onError }) => {
  if (name === 'fetchQuote') {
    after(() => {
      // Trigger UI update when quote is ready
      console.log('Quote loaded, update 3D preview')
    })

    onError((error) => {
      // Show user-friendly error message
      showNotification('Failed to calculate quote: ' + error.message)
    })
  }
})
```

## Advanced Patterns

### Error Tracking Service

Integrate with error tracking (Sentry, Rollbar, etc.):

```ts
import * as Sentry from "@sentry/vue"

pinia.use(({ store }) => {
  store.$onAction(({ name, args, onError }) => {
    onError((error) => {
      Sentry.captureException(error, {
        contexts: {
          pinia: {
            store: store.$id,
            action: name,
            args: JSON.stringify(args)
          }
        }
      })
    })
  })
})
```

### Performance Monitoring

Track slow actions:

```ts
pinia.use(({ store }) => {
  store.$onAction(({ name, after }) => {
    const startTime = performance.now()

    after(() => {
      const duration = performance.now() - startTime
      const threshold = 500 // ms

      if (duration > threshold) {
        console.warn(
          `⚠️ Slow action: ${store.$id}.${name} took ${duration.toFixed(0)}ms`
        )
      }
    })
  })
})
```

### Analytics Integration

Send action events to analytics:

```ts
pinia.use(({ store }) => {
  store.$onAction(({ name, args, after }) => {
    after(() => {
      // Send to Google Analytics, Mixpanel, etc.
      gtag.event(name, {
        store_id: store.$id,
        // Don't send sensitive args, extract useful data
        selection_count: args[0]?.length ?? 0
      })
    })
  })
})
```

## Configurator-Specific Examples

### Log Quote Changes

```ts
const store = useConfiguratorStore()

store.$onAction(({ name, after, onError }) => {
  if (name === 'fetchQuote') {
    after(() => {
      if (store.quote) {
        console.log('Quote updated:', {
          total: store.totalPrice,
          items: store.quote.lineItems.length,
          warnings: store.compatibilityWarnings
        })
      }
    })

    onError((error) => {
      // Retry logic
      console.error('Quote fetch failed, retrying...', error)
      setTimeout(() => store.fetchQuote(), 2000)
    })
  }
})
```

### Track Selection Changes

```ts
const store = useConfiguratorStore()

store.$onAction(({ name, args }) => {
  if (name === 'setVariant') {
    const [category, variantId] = args
    console.log(`Selected ${category}: ${variantId}`)

    // Send to analytics
    trackEvent('variant_selected', {
      category,
      variant_id: variantId
    })
  }
})
```

### Warn on Incompatibilities

```ts
const store = useConfiguratorStore()

store.$onAction(({ name, after }) => {
  if (name === 'setVariant') {
    after(() => {
      if (store.compatibilityWarnings.length > 0) {
        console.warn('⚠️ Compatibility issues:', store.compatibilityWarnings)

        // Show user notification
        showWarning(
          `This combination has issues: ${store.compatibilityWarnings[0]}`
        )
      }
    })
  }
})
```

## Testing Action Listeners

Mock `$onAction` in tests:

```ts
import { vi } from 'vitest'
import { useConfiguratorStore } from '@/stores/configurator'

it('logs when quote is fetched', async () => {
  const store = useConfiguratorStore()
  const mockListener = vi.fn()

  store.$onAction(({ name, after }) => {
    mockListener(name)
    after(() => mockListener(`${name}:after`))
  })

  await store.fetchQuote()

  expect(mockListener).toHaveBeenCalledWith('fetchQuote')
  expect(mockListener).toHaveBeenCalledWith('fetchQuote:after')
})
```

## Best Practices

✅ **DO:**
- Use for logging and analytics
- Monitor error patterns
- Track performance metrics
- Unsubscribe listeners when component unmounts

❌ **DON'T:**
- Mutate state inside listeners (use actions instead)
- Create too many listeners (consolidate in plugins)
- Log sensitive data (JWT tokens, passwords)
- Use for critical business logic (put that in actions)

## Cleanup

Unsubscribe listeners to prevent memory leaks:

```ts
const unsubscribe = store.$onAction(({ name, after }) => {
  after(() => {
    console.log(`${name} completed`)
  })
})

// Later, when component unmounts:
onUnmounted(() => {
  unsubscribe()
})
```
