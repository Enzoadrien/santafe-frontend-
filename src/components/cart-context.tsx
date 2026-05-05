"use client"

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react"

const BACKEND_URL = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

const CART_KEY = "sf_cart_id"

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface LineItem {
  id: string
  title: string
  quantity: number
  unit_price: number
  total: number
  thumbnail: string | null
  variant: {
    id: string
    title: string
    product: { title: string; handle: string }
  }
}

export interface Cart {
  id: string
  items: LineItem[]
  total: number
  subtotal: number
  currency_code: string
  region_id?: string
}

interface CartContextValue {
  cart: Cart | null
  itemCount: number
  isLoading: boolean
  addItem: (variantId: string, quantity?: number) => Promise<{ error?: string }>
  removeItem: (lineItemId: string) => Promise<void>
  updateQuantity: (lineItemId: string, quantity: number) => Promise<void>
  clearCart: () => void
}

// ─── Helpers HTTP ─────────────────────────────────────────────────────────────

const headers = {
  "Content-Type": "application/json",
  "x-publishable-api-key": PUBLISHABLE_KEY,
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<{ data: T | null; error: string | null }> {
  try {
    const res = await fetch(`${BACKEND_URL}${path}`, { ...options, headers: { ...headers, ...(options.headers as object) } })
    const json = await res.json()
    if (!res.ok) return { data: null, error: json.message || "Error inesperado" }
    return { data: json as T, error: null }
  } catch {
    return { data: null, error: "Sin conexión al servidor" }
  }
}

// ─── API Functions ────────────────────────────────────────────────────────────

async function createCart(): Promise<Cart | null> {
  const { data } = await apiFetch<{ cart: Cart }>("/store/carts", { method: "POST", body: JSON.stringify({}) })
  return data?.cart || null
}

async function getCart(cartId: string): Promise<Cart | null> {
  const { data } = await apiFetch<{ cart: Cart }>(`/store/carts/${cartId}`)
  return data?.cart || null
}

async function addLineItem(cartId: string, variantId: string, quantity: number): Promise<Cart | null> {
  const { data } = await apiFetch<{ cart: Cart }>(`/store/carts/${cartId}/line-items`, {
    method: "POST",
    body: JSON.stringify({ variant_id: variantId, quantity }),
  })
  return data?.cart || null
}

async function updateLineItem(cartId: string, lineItemId: string, quantity: number): Promise<Cart | null> {
  const { data } = await apiFetch<{ cart: Cart }>(`/store/carts/${cartId}/line-items/${lineItemId}`, {
    method: "POST",
    body: JSON.stringify({ quantity }),
  })
  return data?.cart || null
}

async function deleteLineItem(cartId: string, lineItemId: string): Promise<Cart | null> {
  const { data } = await apiFetch<{ cart: Cart }>(`/store/carts/${cartId}/line-items/${lineItemId}`, {
    method: "DELETE",
  })
  return data?.cart || null
}

// ─── Context ──────────────────────────────────────────────────────────────────

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  // Restaurar carrito al montar
  useEffect(() => {
    const savedCartId = sessionStorage.getItem(CART_KEY)
    if (savedCartId) {
      getCart(savedCartId).then((c) => {
        if (c) setCart(c)
        else sessionStorage.removeItem(CART_KEY)
      })
    }
  }, [])

  // Obtener o crear carrito
  const getOrCreateCart = useCallback(async (): Promise<Cart | null> => {
    if (cart) return cart
    const savedId = sessionStorage.getItem(CART_KEY)
    if (savedId) {
      const existing = await getCart(savedId)
      if (existing) { setCart(existing); return existing }
    }
    const newCart = await createCart()
    if (newCart) {
      sessionStorage.setItem(CART_KEY, newCart.id)
      setCart(newCart)
    }
    return newCart
  }, [cart])

  const addItem = useCallback(async (variantId: string, quantity = 1) => {
    setIsLoading(true)
    const currentCart = await getOrCreateCart()
    if (!currentCart) { setIsLoading(false); return { error: "No se pudo crear el carrito" } }

    const updated = await addLineItem(currentCart.id, variantId, quantity)
    if (updated) setCart(updated)
    setIsLoading(false)
    return updated ? {} : { error: "No se pudo agregar el producto" }
  }, [getOrCreateCart])

  const removeItem = useCallback(async (lineItemId: string) => {
    if (!cart) return
    setIsLoading(true)
    const updated = await deleteLineItem(cart.id, lineItemId)
    if (updated) setCart(updated)
    setIsLoading(false)
  }, [cart])

  const updateQuantity = useCallback(async (lineItemId: string, quantity: number) => {
    if (!cart) return
    if (quantity <= 0) { await removeItem(lineItemId); return }
    setIsLoading(true)
    const updated = await updateLineItem(cart.id, lineItemId, quantity)
    if (updated) setCart(updated)
    setIsLoading(false)
  }, [cart, removeItem])

  const clearCart = useCallback(() => {
    setCart(null)
    sessionStorage.removeItem(CART_KEY)
  }, [])

  const itemCount = cart?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0

  return (
    <CartContext.Provider value={{ cart, itemCount, isLoading, addItem, removeItem, updateQuantity, clearCart }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error("useCart debe usarse dentro de <CartProvider>")
  return ctx
}

// ─── Formatear precio ─────────────────────────────────────────────────────────

export function formatCartPrice(amount: number, currency = "mxn") {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: 0,
  }).format(amount / 100)
}
