// Template: useAuthStore
// Copy to src/stores/auth.ts
// Requires: pinia-plugin-persistedstate configured in main.ts

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { AuthUser, AuthToken } from '@/types'
import { api } from '@/api/client'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  const token = ref<string | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const isAuthenticated = computed(() => !!token.value && !!user.value)

  const login = async (email: string, password: string) => {
    loading.value = true
    error.value = null

    try {
      const data = await api.login(email, password)
      token.value = data.access_token
      await fetchUser()
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Login failed'
      console.error('Login error:', e)
    } finally {
      loading.value = false
    }
  }

  const logout = () => {
    token.value = null
    user.value = null
  }

  const fetchUser = async () => {
    if (!token.value) return

    try {
      user.value = await api.getUser()
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to fetch user'
      console.error('Fetch user error:', e)
      if (e instanceof Error && e.message.includes('401')) {
        logout()
      }
    }
  }

  // Restore session on init
  if (token.value) {
    fetchUser()
  }

  return {
    user, token, loading, error, isAuthenticated,
    login, logout, fetchUser
  }
}, {
  persist: {
    paths: ['token'] // Auto-persist JWT token
  }
})
