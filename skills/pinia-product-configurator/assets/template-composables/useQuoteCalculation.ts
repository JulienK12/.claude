// Template: useQuoteCalculation Composable
// Copy to src/composables/useQuoteCalculation.ts
// Extracts quote calculation logic for reusability across components

import { computed } from 'vue'
import { useConfiguratorStore } from '@/stores/configurator'

/**
 * Composable for quote-related calculations and formatting
 * Encapsulates derived state that would clutter components
 */
export function useQuoteCalculation() {
  const store = useConfiguratorStore()

  // Total with taxes (example: 10% tax)
  const taxRate = 0.1
  const subtotal = computed(() => store.quote?.subtotal ?? 0)
  const taxAmount = computed(() => subtotal.value * taxRate)
  const totalWithTax = computed(() => store.totalPrice + taxAmount.value)

  // Discount simulation (e.g., if buying multiple items)
  const itemCount = computed(() => store.quote?.lineItems.length ?? 0)
  const discountPercentage = computed(() => {
    if (itemCount.value >= 5) return 0.15 // 15% off for 5+ items
    if (itemCount.value >= 3) return 0.1 // 10% off for 3+ items
    return 0
  })

  const discountAmount = computed(() => store.totalPrice * discountPercentage.value)
  const finalTotal = computed(() => totalWithTax.value - discountAmount.value)

  // Formatted display strings
  const formattedSubtotal = computed(() => subtotal.value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD'
  }))

  const formattedTax = computed(() => taxAmount.value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD'
  }))

  const formattedDiscount = computed(() => {
    if (discountAmount.value === 0) return '-'
    return `-${discountAmount.value.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD'
    })}`
  })

  const formattedFinalTotal = computed(() => finalTotal.value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD'
  }))

  // Price savings info
  const savingsSummary = computed(() => {
    if (discountAmount.value === 0) return ''
    const percentage = (discountPercentage.value * 100).toFixed(0)
    return `You saved ${percentage}% (${formattedDiscount.value})`
  })

  return {
    subtotal,
    taxAmount,
    totalWithTax,
    discountAmount,
    discountPercentage,
    finalTotal,
    formattedSubtotal,
    formattedTax,
    formattedDiscount,
    formattedFinalTotal,
    savingsSummary
  }
}
