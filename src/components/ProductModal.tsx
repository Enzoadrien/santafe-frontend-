"use client"

import { useState, useEffect, useCallback } from "react"
import { X, ShoppingCart, Minus, Plus } from "lucide-react"
import { useCart } from "@/lib/cart-context"
import { getProductByHandle, formatPrice, ProductDetail } from "@/lib/products"

interface ProductModalProps {
  handle: string | null
  onClose: () => void
}

export default function ProductModal({ handle, onClose }: ProductModalProps) {
  const { addItem } = useCart()
  const [product, setProduct] = useState<ProductDetail | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedVariant, setSelectedVariant] = useState<ProductDetail["variants"][0] | null>(null)
  const [qty, setQty] = useState(1)
  const [addStatus, setAddStatus] = useState<"idle" | "loading" | "success">("idle")

  // Cerrar con Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  // Bloquear scroll cuando está abierto
  useEffect(() => {
    if (handle) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
    return () => { document.body.style.overflow = "" }
  }, [handle])

  // Cargar producto
  useEffect(() => {
    if (!handle) { setProduct(null); return }
    setIsLoading(true)
    setQty(1)
    setAddStatus("idle")
    getProductByHandle(handle).then(({ data }) => {
      setProduct(data)
      setSelectedVariant(data?.variants?.[0] || null)
      setIsLoading(false)
    })
  }, [handle])

  const handleAdd = useCallback(async () => {
    if (!selectedVariant) return
    setAddStatus("loading")
    await addItem(selectedVariant.id, qty)
    setAddStatus("success")
    setTimeout(() => setAddStatus("idle"), 2500)
  }, [selectedVariant, qty, addItem])

  if (!handle) return null

  const price = selectedVariant?.prices?.[0]
  const unitPrice = price ? price.amount : 0
  const currency = price?.currency_code || "mxn"
  const total = formatPrice(unitPrice * qty, currency)
  const unitFormatted = price ? formatPrice(unitPrice, currency) : null

  const hasMultipleVariants = (product?.variants?.length || 0) > 1
  const mainImage = product?.images?.[0]?.url || product?.thumbnail
  const category = product?.categories?.[0]?.name

  return (
    <>
      {/* Overlay */}
      <div className="modal-overlay" onClick={onClose} aria-modal="true" role="dialog">
        <div className="modal-box" onClick={e => e.stopPropagation()}>

          {/* Botón cerrar */}
          <button className="modal-close" onClick={onClose} aria-label="Cerrar">
            <X style={{ width: 18, height: 18 }} />
          </button>

          {/* ── Loading ── */}
          {isLoading && (
            <div className="modal-loading">
              <div className="modal-spinner" />
            </div>
          )}

          {/* ── Contenido ── */}
          {!isLoading && product && (
            <div className="modal-content">

              {/* Imagen */}
              <div className="modal-img-col">
                {category && <span className="modal-badge">{category}</span>}
                {mainImage
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={mainImage} alt={product.title} className="modal-img" />
                  : (
                    <div className="modal-img-placeholder">
                      <span style={{ fontSize: 64 }}>📦</span>
                    </div>
                  )
                }
              </div>

              {/* Info */}
              <div className="modal-info-col">

                {/* Título */}
                <div className="modal-info-header">
                  <h2 className="modal-title">{product.title}</h2>
                  <p className="modal-brand">Santa Fe</p>
                </div>

                {/* Descripción */}
                {product.description && (
                  <div className="modal-section">
                    <p className="modal-section-label">Descripción</p>
                    <p className="modal-desc">{product.description}</p>
                  </div>
                )}

                <div className="modal-divider" />

                {/* Precio */}
                <div className="modal-price-row">
                  <div>
                    <p className="modal-price-label">
                      Precio{hasMultipleVariants ? " por variante" : ""}
                    </p>
                    <p className="modal-price">
                      {unitFormatted || <span style={{ fontSize: 14, color: "#7A6A5A" }}>Consultar precio</span>}
                    </p>
                  </div>
                  {product.categories?.[0] && (
                    <div>
                      <p className="modal-price-label">Categoría</p>
                      <p className="modal-brand-name">{product.categories[0].name}</p>
                    </div>
                  )}
                </div>

                <div className="modal-divider" />

                {/* Selector de variante */}
                {hasMultipleVariants && (
                  <div className="modal-section">
                    <p className="modal-section-label">Variante</p>
                    <div className="modal-variants">
                      {product.variants.map(v => (
                        <button
                          key={v.id}
                          onClick={() => setSelectedVariant(v)}
                          className={`modal-variant-btn ${selectedVariant?.id === v.id ? "modal-variant-btn--active" : ""}`}
                        >
                          {v.title}
                          {v.prices?.[0] && (
                            <span style={{ fontSize: 10, opacity: 0.7, display: "block" }}>
                              {formatPrice(v.prices[0].amount, v.prices[0].currency_code)}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Cantidad + Total */}
                <div className="modal-section">
                  <p className="modal-section-label">Cantidad</p>
                  <div className="modal-qty-row">
                    {/* Stepper */}
                    <div className="modal-stepper">
                      <button
                        className="modal-stepper-btn"
                        onClick={() => setQty(q => Math.max(1, q - 1))}
                        disabled={qty <= 1}
                      >
                        <Minus style={{ width: 14, height: 14 }} />
                      </button>
                      <span className="modal-stepper-val">{qty}</span>
                      <button
                        className="modal-stepper-btn"
                        onClick={() => setQty(q => Math.min(99, q + 1))}
                      >
                        <Plus style={{ width: 14, height: 14 }} />
                      </button>
                    </div>

                    {/* Total */}
                    {unitFormatted && (
                      <div className="modal-total">
                        <p className="modal-total-label">Total</p>
                        <p className="modal-total-val">{total}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Botón agregar */}
                <button
                  className="modal-add-btn"
                  onClick={handleAdd}
                  disabled={!selectedVariant || addStatus === "loading"}
                  style={{
                    background: addStatus === "success" ? "#16a34a" : "#B46139",
                  }}
                >
                  {addStatus === "loading" && <div className="modal-btn-spinner" />}
                  {addStatus === "idle" && <ShoppingCart style={{ width: 18, height: 18 }} />}
                  {addStatus === "idle" && "Agregar al carrito"}
                  {addStatus === "loading" && "Agregando..."}
                  {addStatus === "success" && "✓ Agregado al carrito"}
                </button>

              </div>
            </div>
          )}

          {/* Producto no encontrado */}
          {!isLoading && !product && (
            <div className="modal-loading">
              <p style={{ color: "#7A6A5A", fontSize: 14 }}>Producto no encontrado</p>
            </div>
          )}
        </div>
      </div>

      <style>{`
        /* ── Overlay ── */
        .modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 100;
          background: rgba(28, 20, 16, 0.55);
          backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          animation: fadeIn 0.2s ease;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }

        /* ── Box ── */
        .modal-box {
          position: relative;
          background: white;
          border-radius: 24px;
          width: 100%;
          max-width: 860px;
          max-height: 90vh;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-shadow: 0 32px 80px rgba(28,20,16,0.25);
          animation: slideUp 0.3s cubic-bezier(0.34,1.56,0.64,1);
        }

        @keyframes slideUp {
          from { opacity: 0; transform: translateY(24px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }

        /* ── Close ── */
        .modal-close {
          position: absolute;
          top: 16px; right: 16px;
          z-index: 10;
          width: 36px; height: 36px;
          border-radius: 50%;
          border: 1px solid #EDE8DF;
          background: white;
          color: #7A6A5A;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer;
          transition: background 0.15s, color 0.15s;
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
        }
        .modal-close:hover { background: #F8F2EA; color: #1C1410; }

        /* ── Loading ── */
        .modal-loading {
          height: 300px;
          display: flex; align-items: center; justify-content: center;
        }

        .modal-spinner {
          width: 36px; height: 36px;
          border: 3px solid #EDE8DF;
          border-top-color: #B46139;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        @keyframes spin { to { transform: rotate(360deg); } }

        /* ── Layout ── */
        .modal-content {
          display: grid;
          grid-template-columns: 1fr 1fr;
          overflow-y: auto;
          max-height: 90vh;
        }

        /* ── Imagen ── */
        .modal-img-col {
          position: relative;
          background: #F8F2EA;
          min-height: 400px;
        }

        .modal-img {
          width: 100%; height: 100%;
          object-fit: cover;
          display: block;
        }

        .modal-img-placeholder {
          width: 100%; height: 100%;
          min-height: 400px;
          display: flex; align-items: center; justify-content: center;
        }

        .modal-badge {
          position: absolute;
          top: 16px; left: 16px;
          padding: 5px 13px;
          border-radius: 100px;
          background: #B46139;
          color: white;
          font-size: 12px;
          font-weight: 600;
          z-index: 1;
        }

        /* ── Info ── */
        .modal-info-col {
          padding: 36px 32px 32px;
          display: flex;
          flex-direction: column;
          gap: 20px;
          overflow-y: auto;
        }

        .modal-info-header { display: flex; flex-direction: column; gap: 4px; }

        .modal-title {
          font-size: 26px;
          font-weight: 800;
          letter-spacing: -0.5px;
          color: #1C1410;
          line-height: 1.15;
        }

        .modal-brand {
          font-size: 14px;
          font-weight: 600;
          color: #B46139;
        }

        .modal-section { display: flex; flex-direction: column; gap: 8px; }

        .modal-section-label {
          font-size: 13px;
          font-weight: 700;
          color: #1C1410;
        }

        .modal-desc {
          font-size: 14px;
          color: #7A6A5A;
          line-height: 1.7;
        }

        .modal-divider {
          height: 1px;
          background: #EDE8DF;
        }

        /* Precio */
        .modal-price-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .modal-price-label {
          font-size: 12px;
          color: #7A6A5A;
          margin-bottom: 4px;
        }

        .modal-price {
          font-size: 24px;
          font-weight: 800;
          color: #B46139;
          letter-spacing: -0.5px;
        }

        .modal-brand-name {
          font-size: 14px;
          font-weight: 600;
          color: #1C1410;
        }

        /* Variantes */
        .modal-variants {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .modal-variant-btn {
          padding: 8px 14px;
          border-radius: 9px;
          border: 1.5px solid #EDE8DF;
          background: white;
          color: #7A6A5A;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s;
          text-align: center;
        }

        .modal-variant-btn:hover {
          border-color: #B46139;
          color: #B46139;
        }

        .modal-variant-btn--active {
          border-color: #B46139;
          background: rgba(180,97,57,0.08);
          color: #B46139;
          font-weight: 700;
        }

        /* Qty + Total */
        .modal-qty-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }

        .modal-stepper {
          display: flex;
          align-items: center;
          border: 1.5px solid #EDE8DF;
          border-radius: 12px;
          overflow: hidden;
          background: #FAFAF8;
        }

        .modal-stepper-btn {
          width: 44px; height: 48px;
          border: none; background: none;
          color: #7A6A5A;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer;
          transition: background 0.15s, color 0.15s;
        }

        .modal-stepper-btn:hover:not(:disabled) {
          background: rgba(180,97,57,0.07);
          color: #B46139;
        }

        .modal-stepper-btn:disabled { opacity: 0.3; cursor: not-allowed; }

        .modal-stepper-val {
          min-width: 48px;
          text-align: center;
          font-size: 17px;
          font-weight: 700;
          color: #1C1410;
        }

        .modal-total { text-align: right; }

        .modal-total-label {
          font-size: 12px;
          color: #7A6A5A;
        }

        .modal-total-val {
          font-size: 26px;
          font-weight: 800;
          color: #1C1410;
          letter-spacing: -0.5px;
        }

        /* Botón */
        .modal-add-btn {
          width: 100%;
          height: 54px;
          border: none;
          border-radius: 14px;
          color: white;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          transition: background 0.2s, transform 0.15s, box-shadow 0.2s;
          letter-spacing: -0.2px;
          margin-top: auto;
        }

        .modal-add-btn:hover:not(:disabled) {
          filter: brightness(0.92);
          transform: translateY(-1px);
          box-shadow: 0 6px 20px rgba(180,97,57,0.3);
        }

        .modal-add-btn:disabled { opacity: 0.6; cursor: not-allowed; }

        .modal-btn-spinner {
          width: 18px; height: 18px;
          border: 2.5px solid rgba(255,255,255,0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        /* Responsive */
        @media (max-width: 680px) {
          .modal-content { grid-template-columns: 1fr; }
          .modal-img-col { min-height: 260px; max-height: 280px; }
          .modal-info-col { padding: 24px 20px 24px; }
          .modal-title { font-size: 22px; }
          .modal-price { font-size: 20px; }
          .modal-total-val { font-size: 20px; }
        }
      `}</style>
    </>
  )
}
