"use client"

import { useState } from "react"
import { useCart } from "@/lib/cart-context"

interface AddToCartButtonProps {
  variantId: string
  disabled?: boolean
}

export default function AddToCartButton({ variantId, disabled }: AddToCartButtonProps) {
  const { addItem } = useCart()
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle")

  async function handleAdd() {
    if (!variantId || status === "loading") return
    setStatus("loading")

    const result = await addItem(variantId, 1)

    if (result.error) {
      setStatus("error")
      setTimeout(() => setStatus("idle"), 2500)
    } else {
      setStatus("success")
      setTimeout(() => setStatus("idle"), 2000)
    }
  }

  const labels = {
    idle: "Agregar al carrito",
    loading: "Agregando...",
    success: "✓ Agregado",
    error: "Error, intenta de nuevo",
  }

  const colors = {
    idle: "#8b5cf6",
    loading: "#6d40d4",
    success: "#16a34a",
    error: "#dc2626",
  }

  return (
    <button
      onClick={handleAdd}
      disabled={disabled || status === "loading"}
      style={{
        width: "100%",
        height: 44,
        background: colors[status],
        color: "#fff",
        border: "none",
        borderRadius: 10,
        fontSize: 14,
        fontWeight: 600,
        cursor: disabled || status === "loading" ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        transition: "background 0.2s, transform 0.15s",
        transform: status === "success" ? "scale(0.98)" : "scale(1)",
      }}
    >
      {status === "loading" && (
        <span style={{
          width: 16, height: 16,
          border: "2px solid rgba(255,255,255,0.3)",
          borderTopColor: "#fff",
          borderRadius: "50%",
          display: "inline-block",
          animation: "spin 0.7s linear infinite",
        }} />
      )}
      {status === "idle" && (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M2 2H3.5L4.5 9H12L13 4H5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
          <circle cx="6" cy="12" r="1" fill="currentColor"/>
          <circle cx="11" cy="12" r="1" fill="currentColor"/>
        </svg>
      )}
      {labels[status]}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </button>
  )
}
