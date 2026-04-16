// Template: useDeckStore
// Copy to src/stores/deck.ts
// Manages saved configurations with cloud sync (if authenticated) + guest localStorage mode
// Requires: pinia-plugin-persistedstate configured in main.ts

import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Deck, Quote } from '@/types'
import { api } from '@/api/client'
import { useAuthStore } from './auth'

const GUEST_DECKS_KEY = 'guest_decks'

export const useDeckStore = defineStore('deck', () => {
  const decks = ref<Deck[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const loadDecks = async () => {
    const auth = useAuthStore()
    loading.value = true
    error.value = null

    try {
      if (auth.isAuthenticated) {
        // Cloud sync: fetch from backend
        decks.value = await api.getDecks()
      } else {
        // Guest mode: load from localStorage (auto-restored by plugin)
        const stored = localStorage.getItem(GUEST_DECKS_KEY)
        decks.value = stored ? JSON.parse(stored) : []
      }
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to load decks'
      console.error('Load decks error:', e)
    } finally {
      loading.value = false
    }
  }

  const saveDeck = async (name: string, quote: Quote) => {
    const auth = useAuthStore()
    loading.value = true
    error.value = null

    try {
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
        const saved = await api.saveDeck(deck)
        decks.value.push(saved)
      } else {
        decks.value.push(deck)
        localStorage.setItem(GUEST_DECKS_KEY, JSON.stringify(decks.value))
      }
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to save deck'
      console.error('Save deck error:', e)
    } finally {
      loading.value = false
    }
  }

  const deleteDeck = async (deckId: string) => {
    const auth = useAuthStore()
    loading.value = true
    error.value = null

    try {
      if (auth.isAuthenticated) {
        await api.deleteDeck(deckId)
      }

      decks.value = decks.value.filter(d => d.id !== deckId)
      if (!auth.isAuthenticated) {
        localStorage.setItem(GUEST_DECKS_KEY, JSON.stringify(decks.value))
      }
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to delete deck'
      console.error('Delete deck error:', e)
    } finally {
      loading.value = false
    }
  }

  const loadDeck = (deckId: string) => {
    return decks.value.find(d => d.id === deckId)
  }

  return { decks, loading, error, loadDecks, saveDeck, deleteDeck, loadDeck }
}, {
  persist: {
    paths: ['decks'] // Auto-persist saved configurations
  }
})
