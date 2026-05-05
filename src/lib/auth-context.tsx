"use client"

/**
 * auth-context.tsx
 * Context global de autenticación.
 * - Token almacenado en memoria (más seguro que localStorage)
 * - Se persiste en sessionStorage como fallback
 * - Nunca se expone el token en el DOM
 */

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react"
import { getCustomerProfile } from "@/lib/medusa"

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface Customer {
  id: string
  email: string
  first_name: string
  last_name: string
}

interface AuthContextValue {
  customer: Customer | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (token: string) => Promise<void>
  logout: () => void
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null)

const SESSION_KEY = "sf_session" // Nombre genérico para no revelar tecnología

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Verificar sesión existente al montar
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const savedToken = sessionStorage.getItem(SESSION_KEY)
        if (!savedToken) {
          setIsLoading(false)
          return
        }

        const result = await getCustomerProfile(savedToken)
        if (result.data?.customer) {
          setToken(savedToken)
          setCustomer(result.data.customer)
        } else {
          // Token inválido/expirado, limpiar
          sessionStorage.removeItem(SESSION_KEY)
        }
      } catch {
        sessionStorage.removeItem(SESSION_KEY)
      } finally {
        setIsLoading(false)
      }
    }

    restoreSession()
  }, [])

  const login = useCallback(async (newToken: string) => {
    const result = await getCustomerProfile(newToken)
    if (result.data?.customer) {
      setToken(newToken)
      setCustomer(result.data.customer)
      sessionStorage.setItem(SESSION_KEY, newToken)
    }
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    setCustomer(null)
    sessionStorage.removeItem(SESSION_KEY)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        customer,
        token,
        isLoading,
        isAuthenticated: !!token && !!customer,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth debe usarse dentro de <AuthProvider>")
  }
  return context
}
