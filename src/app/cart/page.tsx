"use client"

import { useCart, formatCartPrice } from "@/lib/cart-context"
import Navbar from "@/components/Navbar"
import Link from "next/link"

export default function CartPage() {
  const { cart, itemCount, isLoading, removeItem, updateQuantity } = useCart()

  const isEmpty = !cart || cart.items.length === 0

  return (
    <div className="page-root">
      <Navbar />

      <div className="cart-container">
        {/* Header */}
        <div className="cart-header">
          <div>
            <h1 className="cart-title">Mi carrito</h1>
            <p className="cart-subtitle">
              {isEmpty ? "No tienes productos aún" : `${itemCount} producto${itemCount !== 1 ? "s" : ""}`}
            </p>
          </div>
          <Link href="/" className="continue-link">
            ← Seguir comprando
          </Link>
        </div>

        {/* Carrito vacío */}
        {isEmpty && (
          <div className="empty-cart">
            <div className="empty-icon">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                <path d="M8 8H12L20 44H52L56 20H18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <circle cx="24" cy="52" r="3" fill="currentColor"/>
                <circle cx="44" cy="52" r="3" fill="currentColor"/>
              </svg>
            </div>
            <h2 className="empty-title">Tu carrito está vacío</h2>
            <p className="empty-desc">Agrega productos desde el catálogo para comenzar</p>
            <Link href="/" className="btn-primary">Ver productos</Link>
          </div>
        )}

        {/* Contenido del carrito */}
        {!isEmpty && (
          <div className="cart-layout">
            {/* Lista de items */}
            <div className="cart-items">
              {cart.items.map((item) => (
                <div key={item.id} className="cart-item">
                  {/* Imagen */}
                  <div className="item-img">
                    {item.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.thumbnail} alt={item.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      <div className="item-img-placeholder">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                          <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.5"/>
                          <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/>
                          <path d="M3 16L8 11L12 15L16 10L21 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="item-info">
                    <p className="item-product">{item.variant?.product?.title || item.title}</p>
                    <p className="item-variant">{item.variant?.title}</p>
                    <p className="item-price-mobile">
                      {formatCartPrice(item.unit_price, cart.currency_code)}
                    </p>
                  </div>

                  {/* Cantidad */}
                  <div className="item-qty">
                    <button
                      className="qty-btn"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      disabled={isLoading}
                      aria-label="Reducir cantidad"
                    >
                      −
                    </button>
                    <span className="qty-value">{item.quantity}</span>
                    <button
                      className="qty-btn"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      disabled={isLoading}
                      aria-label="Aumentar cantidad"
                    >
                      +
                    </button>
                  </div>

                  {/* Precio */}
                  <div className="item-total">
                    {formatCartPrice(item.unit_price * item.quantity, cart.currency_code)}
                  </div>

                  {/* Eliminar */}
                  <button
                    className="item-remove"
                    onClick={() => removeItem(item.id)}
                    disabled={isLoading}
                    aria-label="Eliminar producto"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M2 4H14M5 4V2.5C5 2.2 5.2 2 5.5 2H10.5C10.8 2 11 2.2 11 2.5V4M6 7V12M10 7V12M3 4L4 13.5C4 13.8 4.2 14 4.5 14H11.5C11.8 14 12 13.8 12 13.5L13 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                </div>
              ))}
            </div>

            {/* Resumen */}
            <div className="cart-summary">
              <h2 className="summary-title">Resumen del pedido</h2>

              <div className="summary-rows">
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>{formatCartPrice(cart.subtotal || 0, cart.currency_code)}</span>
                </div>
                <div className="summary-row">
                  <span>Envío</span>
                  <span className="summary-shipping">Calculado al pagar</span>
                </div>
              </div>

              <div className="summary-divider" />

              <div className="summary-total">
                <span>Total</span>
                <span>{formatCartPrice(cart.total || 0, cart.currency_code)}</span>
              </div>

              <Link href="/checkout" className="btn-checkout">
                Proceder al pago
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M3 8H13M9 4L13 8L9 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </Link>

              <Link href="/" className="btn-continue">
                Seguir comprando
              </Link>

              {/* Badges de seguridad */}
              <div className="security-badges">
                <div className="badge">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M7 1L2 3V7C2 9.8 4.2 12.4 7 13C9.8 12.4 12 9.8 12 7V3L7 1Z" stroke="currentColor" strokeWidth="1.2"/>
                    <path d="M4.5 7L6 8.5L9.5 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                  </svg>
                  Pago seguro
                </div>
                <div className="badge">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <rect x="2" y="4" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
                    <path d="M4.5 4V3C4.5 1.9 5.4 1 6.5 1H7.5C8.6 1 9.5 1.9 9.5 3V4" stroke="currentColor" strokeWidth="1.2"/>
                  </svg>
                  SSL encriptado
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        :root {
          --bg: #09090b; --card: #111113; --border: rgba(255,255,255,0.08);
          --text: #fafafa; --text-muted: #71717a; --text-subtle: #52525b;
          --accent: #8b5cf6; --radius: 14px;
        }

        .page-root {
          min-height: 100vh;
          background: var(--bg);
          color: var(--text);
          font-family: 'DM Sans', system-ui, sans-serif;
        }

        .cart-container {
          max-width: 1100px;
          margin: 0 auto;
          padding: 48px 24px 80px;
        }

        /* Header */
        .cart-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          margin-bottom: 40px;
          flex-wrap: wrap;
          gap: 16px;
        }

        .cart-title {
          font-size: 28px;
          font-weight: 700;
          letter-spacing: -0.5px;
        }

        .cart-subtitle {
          font-size: 14px;
          color: var(--text-muted);
          margin-top: 4px;
        }

        .continue-link {
          font-size: 13px;
          color: var(--text-muted);
          text-decoration: none;
          display: flex;
          align-items: center;
          gap: 4px;
          padding-top: 4px;
          transition: color 0.15s;
        }

        .continue-link:hover { color: var(--text); }

        /* Empty */
        .empty-cart {
          text-align: center;
          padding: 80px 24px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
        }

        .empty-icon { color: var(--text-subtle); }
        .empty-title { font-size: 22px; font-weight: 700; }
        .empty-desc { font-size: 14px; color: var(--text-muted); }

        /* Layout */
        .cart-layout {
          display: grid;
          grid-template-columns: 1fr 340px;
          gap: 32px;
          align-items: flex-start;
        }

        /* Items */
        .cart-items {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .cart-item {
          display: grid;
          grid-template-columns: 80px 1fr auto auto auto;
          align-items: center;
          gap: 16px;
          padding: 16px;
          background: var(--card);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          transition: border-color 0.2s;
        }

        .cart-item:hover { border-color: rgba(255,255,255,0.12); }

        .item-img {
          width: 80px;
          height: 80px;
          border-radius: 10px;
          background: #18181b;
          overflow: hidden;
          flex-shrink: 0;
        }

        .item-img-placeholder {
          width: 100%; height: 100%;
          display: flex; align-items: center; justify-content: center;
          color: var(--text-subtle);
        }

        .item-info { min-width: 0; }

        .item-product {
          font-size: 14px;
          font-weight: 600;
          color: var(--text);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .item-variant {
          font-size: 12px;
          color: var(--text-muted);
          margin-top: 3px;
        }

        .item-price-mobile { display: none; }

        /* Cantidad */
        .item-qty {
          display: flex;
          align-items: center;
          gap: 8px;
          background: rgba(255,255,255,0.04);
          border: 1px solid var(--border);
          border-radius: 9px;
          padding: 4px;
        }

        .qty-btn {
          width: 28px; height: 28px;
          background: none;
          border: none;
          border-radius: 6px;
          color: var(--text-muted);
          font-size: 18px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.15s, color 0.15s;
          line-height: 1;
        }

        .qty-btn:hover:not(:disabled) {
          background: rgba(255,255,255,0.07);
          color: var(--text);
        }

        .qty-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        .qty-value {
          font-size: 14px;
          font-weight: 600;
          color: var(--text);
          min-width: 20px;
          text-align: center;
        }

        /* Total del item */
        .item-total {
          font-size: 15px;
          font-weight: 700;
          color: #c4b5fd;
          white-space: nowrap;
          min-width: 80px;
          text-align: right;
        }

        /* Eliminar */
        .item-remove {
          background: none;
          border: none;
          cursor: pointer;
          color: var(--text-subtle);
          padding: 6px;
          border-radius: 7px;
          display: flex;
          align-items: center;
          transition: background 0.15s, color 0.15s;
        }

        .item-remove:hover:not(:disabled) {
          background: rgba(239,68,68,0.1);
          color: #ef4444;
        }

        .item-remove:disabled { opacity: 0.4; cursor: not-allowed; }

        /* Summary */
        .cart-summary {
          background: var(--card);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 24px;
          position: sticky;
          top: 80px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .summary-title {
          font-size: 17px;
          font-weight: 700;
          letter-spacing: -0.3px;
        }

        .summary-rows {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .summary-row {
          display: flex;
          justify-content: space-between;
          font-size: 14px;
          color: var(--text-muted);
        }

        .summary-shipping {
          font-size: 12px;
          color: var(--text-subtle);
          font-style: italic;
        }

        .summary-divider {
          height: 1px;
          background: var(--border);
        }

        .summary-total {
          display: flex;
          justify-content: space-between;
          font-size: 17px;
          font-weight: 700;
        }

        /* Botones */
        .btn-primary, .btn-checkout {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          height: 46px;
          background: var(--accent);
          color: #fff;
          border-radius: 10px;
          font-size: 15px;
          font-weight: 600;
          text-decoration: none;
          transition: background 0.2s, transform 0.15s;
        }

        .btn-primary:hover, .btn-checkout:hover {
          background: #7c3aed;
          transform: translateY(-1px);
        }

        .btn-continue {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 40px;
          background: rgba(255,255,255,0.04);
          border: 1px solid var(--border);
          color: var(--text-muted);
          border-radius: 10px;
          font-size: 13px;
          font-weight: 500;
          text-decoration: none;
          transition: background 0.15s, color 0.15s;
        }

        .btn-continue:hover {
          background: rgba(255,255,255,0.07);
          color: var(--text);
        }

        /* Security badges */
        .security-badges {
          display: flex;
          justify-content: center;
          gap: 16px;
          padding-top: 4px;
        }

        .badge {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          color: var(--text-subtle);
        }

        @media (max-width: 900px) {
          .cart-layout { grid-template-columns: 1fr; }
          .cart-summary { position: static; }
        }

        @media (max-width: 640px) {
          .cart-container { padding: 28px 16px 60px; }

          .cart-item {
            grid-template-columns: 64px 1fr auto;
            grid-template-rows: auto auto;
          }

          .item-img { width: 64px; height: 64px; }
          .item-total { display: none; }
          .item-price-mobile {
            display: block;
            font-size: 13px;
            color: #c4b5fd;
            font-weight: 600;
            margin-top: 4px;
          }

          .item-qty { grid-column: 2; }
          .item-remove { grid-column: 3; grid-row: 1; }
        }
      `}</style>
    </div>
  )
}
