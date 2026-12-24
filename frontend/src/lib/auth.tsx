import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { apiRequest, getStoredToken, setStoredToken } from './api'
import type { User, UserRole } from '../types'

interface AuthContextValue {
  user: User | null
  preferences: Record<string, any>
  loading: boolean
  login: (email: string, password: string) => Promise<User>
  signup: (payload: {
    full_name: string
    email: string
    password: string
    role: UserRole
    department?: string
    institution?: string
  }) => Promise<User>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [preferences, setPreferences] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    const token = getStoredToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const res = await apiRequest<{ user: User; preferences: Record<string, any> }>('/auth/me')
      setUser(res.user)
      setPreferences(res.preferences || {})
    } catch {
      setStoredToken(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiRequest<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    setStoredToken(res.token)
    setUser(res.user)
    return res.user
  }, [])

  const signup = useCallback(
    async (payload: {
      full_name: string
      email: string
      password: string
      role: UserRole
      department?: string
      institution?: string
    }) => {
      const res = await apiRequest<{ token: string; user: User }>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setStoredToken(res.token)
      setUser(res.user)
      return res.user
    },
    []
  )

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' })
    } catch {
      // ignore if token already expired
    }
    setStoredToken(null)
    setUser(null)
    setPreferences({})
  }, [])

  return (
    <AuthContext.Provider value={{ user, preferences, loading, login, signup, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
