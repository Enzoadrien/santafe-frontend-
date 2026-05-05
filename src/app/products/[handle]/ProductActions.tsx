"use client"

import { useState } from "react"
import { useCart } from "@/lib/cart-context"
import { formatPrice } from "@/lib/products"
import Link from "next/link"

interface Variant {
  id: string
  title: string
  inventory_quantity: number
  prices: Array<{ amount: number; currency_code: string }>
  options: Array<{ value: string; option: { title: string } }>
}

interface ProductActionsProps {
  product: {
    variants: Variant[]
  }
}

export default function ProductActions({ product }: ProductActionsProps) {
  const { addItem, itemCount } = useCart()
  const [selectedVariantId, setSelectedVariantId] = useState(product.variants?.[0]?.id || "")
  const [qty, setQty] = useState(1)
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle")
  const [showCartToast, setShowCartToast] = useState(false)

  const selectedVariant = product.variants?.find((v) => v.id === selectedVariantId)
  const price = selectedVariant?.prices?.[0]
  const hasMultipleVariants = product.variants?.length > 1

  async function handleAddToCart() {
    if (!selectedVariantId || status === "loading") return
    setStatus("loading")

    const result = await addItem(selectedVariantId, qty)

    if (result.error) {
      setStatus("error")
      setTimeout(() => setStatus("idle"), 2500)
    } else {
      setStatus("success")
      setShowCartToast(true)
      setTimeout(() => {
        setStatus("idle")
        setShowCartToast(false)
      }, 3000)
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>

      {/* Selector de variantes */}
      {hasMultipleVariants && (
        <div>
          <p style={{
            fontSize: 12, fontWeight: 600, letterSpacing: "0.06em",
            textTransform: "uppercase", color: "#52525b", marginBottom: 10,
          }}>
            Variante
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {product.variants.map((variant) => {
              const isSelected = variant.id === selectedVariantId
              return (
                <button
                  key={variant.id}
                  onClick={() => setSelectedVariantId(variant.id)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 9,
                    border: isSelected
                      ? "1.5px solid rgba(139,92,246,0.7)"
                      : "1px solid rgba(255,255,255,0.08)",
                    background: isSelected
                      ? "rgba(139,92,246,0.12)"
                      : "rgba(255,255,255,0.03)",
                    color: isSelected ? "#c4b5fd" : "#71717a",
                    fontSize: 13,
                    fontWeight: isSelected ? 600 : 500,
                    cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                >
                  {variant.title}
                  {variant.prices?.[0] && (
                    <span style={{ marginLeft: 6, fontSize: 12, opacity: 0.7 }}>
                      {formatPrice(variant.prices[0].amount, variant.prices[0].currency_code)}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Selector de cantidad */}
      <div>
        <p style={{
          fontSize: 12, fontWeight: 600, letterSpacing: "0.06em",
          textTransform: "uppercase", color: "#52525b", marginBottom: 10,
        }}>
          Cantidad
        </p>
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 0,
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 10, overflow: "hidden",
        }}>
          <button
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            style={{
              width: 40, height: 42, background: "none", border: "none",
              color: "#71717a", fontSize: 20, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "background 0.15s, color 0.15s",
              lineHeight: 1,
            }}
            onMouseEnter={e => { (e.target as HTMLElement).style.background = "rgba(255,255,255,0.06)"; (e.target as HTMLElement).style.color = "#fafafa" }}
            onMouseLeave={e => { (e.target as HTMLElement).style.background = "none"; (e.target as HTMLElement).style.color = "#71717a" }}
          >
            −
          </button>
          <span style={{
            minWidth: 40, textAlign: "center",
            fontSize: 15, fontWeight: 700, color: "#fafafa",
          }}>
            {qty}
          </span>
          <button
            onClick={() => setQty((q) => Math.min(99, q + 1))}
            style={{
              width: 40, height: 42, background: "none", border: "none",
              color: "#71717a", fontSize: 20, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "background 0.15s, color 0.15s",
              lineHeight: 1,
            }}
            onMouseEnter={e => { (e.target as HTMLElement).style.background = "rgba(255,255,255,0.06)"; (e.target as HTMLElement).style.color = "#fafafa" }}
            onMouseLeave={e => { (e.target as HTMLElement).style.background = "none"; (e.target as HTMLElement).style.color = "#71717a" }}
          >
            +
          </button>
        </div>
      </div>

      {/* Precio actualizado por cantidad */}
      {price && qty > 1 && (
        <p style={{ fontSize: 13, color: "#71717a" }}>
          Subtotal:{" "}
          <strong style={{ color: "#c4b5fd" }}>
            {formatPrice(price.amount * qty, price.currency_code)}
          </strong>
        </p>
      )}

      {/* Botón principal */}
      <button
        onClick={handleAddToCart}
        disabled={!selectedVariantId || status === "loading"}
        style={{
          height: 50,
          background: status === "success" ? "#16a34a" : status === "error" ? "#dc2626" : "#8b5cf6",
          color: "#fff",
          border: "none",
          borderRadius: 12,
          fontSize: 15,
          fontWeight: 700,
          cursor: !selectedVariantId || status === "loading" ? "not-allowed" : "pointer",
          opacity: !selectedVariantId ? 0.5 : 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          transition: "background 0.2s, transform 0.15s",
          transform: status === "success" ? "scale(0.99)" : "scale(1)",
          letterSpacing: "-0.2px",
        }}
      >
        {status === "loading" && (
          <span style={{
            width: 18, height: 18,
            border: "2.5px solid rgba(255,255,255,0.3)",
            borderTopColor: "#fff",
            borderRadius: "50%",
            display: "inline-block",
            animation: "spin 0.7s linear infinite",
          }} />
        )}
        {status === "idle" && (
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M2 2H3.5L5 11H13.5L15 5H5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="7" cy="14" r="1.2" fill="currentColor"/>
            <circle cx="12" cy="14" r="1.2" fill="currentColor"/>
          </svg>
        )}
        {status === "idle" && "Agregar al carrito"}
        {status === "loading" && "Agregando..."}
        {status === "success" && "✓ Agregado al carrito"}
        {status === "error" && "Error, intenta de nuevo"}
      </button>

      {/* Toast al agregar */}
      {showCartToast && (
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 16px",
          background: "rgba(22,163,74,0.1)",
          border: "1px solid rgba(22,163,74,0.25)",
          borderRadius: 10,
          animation: "fadeIn 0.3s ease",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 16 }}>✓</span>
            <span style={{ fontSize: 13, color: "#86efac", fontWeight: 500 }}>
              Producto agregado — {itemCount} en el carrito
            </span>
          </div>
          <Link href="/cart" style={{
            fontSize: 12, fontWeight: 600,
            color: "#4ade80", textDecoration: "none",
            padding: "4px 10px",
            background: "rgba(22,163,74,0.15)",
            borderRadius: 6,
            whiteSpace: "nowrap",
          }}>
            Ver carrito →
          </Link>
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  )
}
