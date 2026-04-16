// Template: useConfiguratorStore
// Copy this file to src/stores/configurator.ts and customize part categories as needed
// Setup: pinia-plugin-persistedstate must be installed and configured in main.ts

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ConsoleType, PartCategory, Catalog, Quote } from '@/types'
import { api } from '@/api/client'

export const useConfiguratorStore = defineStore('configurator', () => {
  // ===== STATE =====
  const selectedConsole = ref<ConsoleType>('GBC')
  const catalog = ref<Catalog | null>(null)
  const selections = ref<Record<PartCategory, string>>({})
  const buttonSelections = ref<Record<string, string>>({})
  const quote = ref<Quote | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // ===== GETTERS =====
  const totalPrice = computed(() => quote.value?.total ?? 0)

  const selectedLabels = computed(() => {
    const labels: Record<string, string> = {}
    for (const [category, variantId] of Object.entries(selections.value)) {
      const part = catalog.value?.parts.find(p => p.category === category)
      const variant = part?.variants.find(v => v.id === variantId)
      labels[category] = variant?.name ?? '—'
    }
    return labels
  })

  const selectedColors3D = computed(() => {
    const colors: Record<string, string> = {}
    for (const [category, variantId] of Object.entries(selections.value)) {
      const part = catalog.value?.parts.find(p => p.category === category)
      const variant = part?.variants.find(v => v.id === variantId)
      if (variant?.color) colors[category] = variant.color
    }
    return colors
  })

  const compatibilityWarnings = computed(() => {
    const warnings: string[] = []
    if (!catalog.value) return warnings

    for (const rule of catalog.value.compatibilityRules) {
      const variantA = selections.value[rule.partA]
      const variantB = selections.value[rule.partB]

      if (!variantA || !variantB) continue
      if (rule.variantAId && rule.variantAId !== variantA) continue
      if (rule.variantBId && rule.variantBId !== variantB) continue

      if (!rule.compatible) {
        warnings.push(rule.reason ?? `${rule.partA} and ${rule.partB} are incompatible`)
      }
    }

    return warnings
  })

  const isValidSelection = computed(() => compatibilityWarnings.value.length === 0)

  // ===== ACTIONS =====
  const fetchCatalog = async (consoleType?: ConsoleType) => {
    if (consoleType) selectedConsole.value = consoleType
    loading.value = true
    error.value = null

    try {
      catalog.value = await api.getCatalog(selectedConsole.value)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to load catalog'
      console.error('Catalog fetch error:', e)
    } finally {
      loading.value = false
    }
  }

  const fetchQuote = async () => {
    loading.value = true
    error.value = null

    try {
      quote.value = await api.getQuote(selectedConsole.value, selections.value)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to calculate quote'
      console.error('Quote fetch error:', e)
    } finally {
      loading.value = false
    }
  }

  const setVariant = (category: PartCategory, variantId: string) => {
    selections.value[category] = variantId
    fetchQuote()
  }

  const setButtonColor = (button: string, variantId: string) => {
    buttonSelections.value[button] = variantId
    fetchQuote()
  }

  const resetSelections = () => {
    selections.value = {}
    buttonSelections.value = {}
    quote.value = null
  }

  return {
    selectedConsole, catalog, selections, buttonSelections, quote, loading, error,
    totalPrice, selectedLabels, selectedColors3D, compatibilityWarnings, isValidSelection,
    fetchCatalog, fetchQuote, setVariant, setButtonColor, resetSelections
  }
}, {
  persist: {
    paths: ['selectedConsole', 'selections', 'buttonSelections']
  }
})
