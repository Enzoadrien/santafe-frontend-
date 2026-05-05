"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { useCart, formatCartPrice } from "@/lib/cart-context"
import Navbar from "@/components/Navbar"
import Link from "next/link"
import { useRouter } from "next/navigation"

const BACKEND_URL = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface ShippingAddress {
  first_name: string
  last_name: string
  address_1: string
  address_2: string
  city: string
  province: string
  postal_code: string
  country_code: string
  phone: string
}

type Step = "address" | "payment" | "review"

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sanitize(val: string) {
  return val.trim().replace(/[<>'"`;]/g, "").slice(0, 200)
}

function validateAddress(addr: ShippingAddress): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!addr.first_name || addr.first_name.length < 2) errors.first_name = "Nombre requerido"
  if (!addr.last_name || addr.last_name.length < 2) errors.last_name = "Apellido requerido"
  if (!addr.address_1 || addr.address_1.length < 5) errors.address_1 = "Dirección requerida"
  if (!addr.city || addr.city.length < 2) errors.city = "Ciudad requerida"
  if (!addr.postal_code || addr.postal_code.length < 4) errors.postal_code = "Código postal requerido"
  if (!addr.phone || addr.phone.length < 8) errors.phone = "Teléfono requerido"
  return errors
}

// ─── Componentes de UI ────────────────────────────────────────────────────────

function Field({
  label, name, value, onChange, error, type = "text", placeholder = "", required = false
}: {
  label: string
  name: string
  value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void
  error?: string
  type?: string
  placeholder?: string
  required?: boolean
}) {
  return (
    <div className="field-group">
      <label className="field-label">
        {label}{required && <span style={{ color: "#8b5cf6" }}> *</span>}
      </label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        maxLength={200}
        className={`field-input ${error ? "field-input--error" : ""}`}
        aria-describedby={error ? `${name}-error` : undefined}
      />
      {error && <span id={`${name}-error`} className="field-error" role="alert">{error}</span>}
    </div>
  )
}

function StepIndicator({ current }: { current: Step }) {
  const steps: { key: Step; label: string }[] = [
    { key: "address", label: "Dirección" },
    { key: "payment", label: "Pago" },
    { key: "review", label: "Confirmar" },
  ]
  const idx = steps.findIndex(s => s.key === current)

  return (
    <div className="steps">
      {steps.map((step, i) => (
        <div key={step.key} className="step-item">
          <div className={`step-circle ${i < idx ? "done" : i === idx ? "active" : ""}`}>
            {i < idx ? (
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            ) : (
              <span>{i + 1}</span>
            )}
          </div>
          <span className={`step-label ${i === idx ? "step-label--active" : ""}`}>{step.label}</span>
          {i < steps.length - 1 && <div className={`step-line ${i < idx ? "step-line--done" : ""}`} />}
        </div>
      ))}
    </div>
  )
}

// ─── Pantalla: No autenticado ─────────────────────────────────────────────────

function AuthWall() {
  return (
    <div className="auth-wall">
      <div className="auth-wall-icon">🔒</div>
      <h2 className="auth-wall-title">Inicia sesión para continuar</h2>
      <p className="auth-wall-desc">
        Necesitas una cuenta para completar tu compra. Es gratis y solo tarda un momento.
      </p>
      <div className="auth-wall-actions">
        <Link href="/login?redirect=/checkout" className="btn-primary">
          Iniciar sesión
        </Link>
        <Link href="/login?redirect=/checkout" className="btn-secondary">
          Crear cuenta gratis
        </Link>
      </div>
      <Link href="/cart" className="auth-wall-back">
        ← Volver al carrito
      </Link>
    </div>
  )
}

// ─── Pantalla: Carrito vacío ──────────────────────────────────────────────────

function EmptyCartWall() {
  return (
    <div className="auth-wall">
      <div className="auth-wall-icon">🛒</div>
      <h2 className="auth-wall-title">Tu carrito está vacío</h2>
      <p className="auth-wall-desc">Agrega productos antes de proceder al pago.</p>
      <Link href="/" className="btn-primary">Ver productos</Link>
    </div>
  )
}

// ─── Página principal ─────────────────────────────────────────────────────────

export default function CheckoutPage() {
  const router = useRouter()
  const { isAuthenticated, isLoading: authLoading, customer, token } = useAuth()
  const { cart, clearCart } = useCart()

  const [step, setStep] = useState<Step>("address")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [orderComplete, setOrderComplete] = useState(false)
  const [orderId, setOrderId] = useState("")
  const [globalError, setGlobalError] = useState("")
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const [address, setAddress] = useState<ShippingAddress>({
    first_name: customer?.first_name || "",
    last_name: customer?.last_name || "",
    address_1: "",
    address_2: "",
    city: "",
    province: "",
    postal_code: "",
    country_code: "mx",
    phone: "",
  })

  // Prellenar nombre del customer cuando carga
  useEffect(() => {
    if (customer) {
      setAddress(prev => ({
        ...prev,
        first_name: prev.first_name || customer.first_name,
        last_name: prev.last_name || customer.last_name,
      }))
    }
  }, [customer])

  function handleAddressChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target
    setAddress(prev => ({ ...prev, [name]: sanitize(value) }))
    if (fieldErrors[name]) setFieldErrors(prev => ({ ...prev, [name]: "" }))
  }

  async function handleAddressSubmit() {
    const errors = validateAddress(address)
    if (Object.keys(errors).length > 0) { setFieldErrors(errors); return }
    setFieldErrors({})

    setIsSubmitting(true)
    setGlobalError("")

    try {
      // Agregar dirección al carrito en Medusa
      const res = await fetch(`${BACKEND_URL}/store/carts/${cart!.id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-publishable-api-key": PUBLISHABLE_KEY,
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          shipping_address: address,
          billing_address: address,
          email: customer?.email,
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.message || "Error al guardar la dirección")
      }

      setStep("payment")
    } catch (err: unknown) {
      setGlobalError(err instanceof Error ? err.message : "Error al procesar la dirección")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handlePlaceOrder() {
    if (!cart) return
    setIsSubmitting(true)
    setGlobalError("")

    try {
      // Completar el carrito (convertirlo en orden)
      const res = await fetch(`${BACKEND_URL}/store/carts/${cart.id}/complete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-publishable-api-key": PUBLISHABLE_KEY,
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      })

      const data = await res.json()

      if (!res.ok) throw new Error(data.message || "Error al procesar el pedido")

      const order = data.order || data
      setOrderId(order.display_id || order.id || "")
      setOrderComplete(true)
      clearCart()
    } catch (err: unknown) {
      setGlobalError(err instanceof Error ? err.message : "Error al completar el pedido")
    } finally {
      setIsSubmitting(false)
    }
  }

  // ─── Loading ───────────────────────────────────────────────────────────────

  if (authLoading) {
    return (
      <div className="page-root">
        <Navbar />
        <div className="loading-state">
          <div className="spinner" />
          <p>Verificando sesión...</p>
        </div>
      </div>
    )
  }

  // ─── Orden completada ──────────────────────────────────────────────────────

  if (orderComplete) {
    return (
      <div className="page-root">
        <Navbar />
        <div className="success-screen">
          <div className="success-icon">✓</div>
          <h1 className="success-title">¡Pedido confirmado!</h1>
          {orderId && <p className="success-order">Orden #{orderId}</p>}
          <p className="success-desc">
            Gracias por tu compra, {customer?.first_name}. Recibirás confirmación pronto.
          </p>
          <Link href="/" className="btn-primary" style={{ marginTop: 8 }}>
            Seguir comprando
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="page-root">
      <Navbar />
      <div className="checkout-container">

        {/* ── Guard: No autenticado ── */}
        {!isAuthenticated ? (
          <AuthWall />
        ) : !cart || cart.items.length === 0 ? (
          <EmptyCartWall />
        ) : (
          <>
            {/* Header */}
            <div className="checkout-header">
              <h1 className="checkout-title">Finalizar compra</h1>
              <Link href="/cart" className="back-link">← Volver al carrito</Link>
            </div>

            <StepIndicator current={step} />

            {/* Error global */}
            {globalError && (
              <div className="alert-error">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M8 5V8.5M8 11H8.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                {globalError}
              </div>
            )}

            <div className="checkout-layout">

              {/* ── Panel izquierdo ── */}
              <div className="checkout-form">

                {/* STEP 1: Dirección */}
                {step === "address" && (
                  <div className="form-section">
                    <h2 className="section-title">Dirección de envío</h2>
                    <div className="fields-grid">
                      <Field label="Nombre" name="first_name" value={address.first_name} onChange={handleAddressChange} error={fieldErrors.first_name} placeholder="Juan" required />
                      <Field label="Apellido" name="last_name" value={address.last_name} onChange={handleAddressChange} error={fieldErrors.last_name} placeholder="Pérez" required />
                    </div>
                    <Field label="Dirección" name="address_1" value={address.address_1} onChange={handleAddressChange} error={fieldErrors.address_1} placeholder="Calle, número exterior" required />
                    <Field label="Dirección 2 (opcional)" name="address_2" value={address.address_2} onChange={handleAddressChange} placeholder="Número interior, colonia" />
                    <div className="fields-grid">
                      <Field label="Ciudad" name="city" value={address.city} onChange={handleAddressChange} error={fieldErrors.city} placeholder="Guadalajara" required />
                      <Field label="Estado" name="province" value={address.province} onChange={handleAddressChange} placeholder="Jalisco" />
                    </div>
                    <div className="fields-grid">
                      <Field label="Código postal" name="postal_code" value={address.postal_code} onChange={handleAddressChange} error={fieldErrors.postal_code} placeholder="44100" required />
                      <Field label="Teléfono" name="phone" value={address.phone} onChange={handleAddressChange} error={fieldErrors.phone} type="tel" placeholder="3312345678" required />
                    </div>

                    <button className="btn-next" onClick={handleAddressSubmit} disabled={isSubmitting}>
                      {isSubmitting ? <><span className="spinner-sm" /> Guardando...</> : "Continuar al pago →"}
                    </button>
                  </div>
                )}

                {/* STEP 2: Pago */}
                {step === "payment" && (
                  <div className="form-section">
                    <h2 className="section-title">Método de pago</h2>

                    {/* Método: Pago contra entrega */}
                    <div className="payment-option payment-option--active">
                      <div className="payment-radio">
                        <div className="radio-dot" />
                      </div>
                      <div className="payment-body">
                        <p className="payment-name">💵 Pago contra entrega</p>
                        <p className="payment-desc">Paga en efectivo cuando recibas tu pedido</p>
                      </div>
                    </div>

                    {/* Nota: Stripe se configura aparte */}
                    <div className="payment-note">
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
                        <path d="M7 4.5V7.5M7 9.5H7.01" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                      </svg>
                      Para pago con tarjeta, configura Stripe en el backend.
                    </div>

                    <div className="step-actions">
                      <button className="btn-back" onClick={() => setStep("address")}>
                        ← Editar dirección
                      </button>
                      <button className="btn-next" onClick={() => setStep("review")}>
                        Revisar pedido →
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: Revisión */}
                {step === "review" && (
                  <div className="form-section">
                    <h2 className="section-title">Revisar y confirmar</h2>

                    {/* Resumen de dirección */}
                    <div className="review-block">
                      <div className="review-block-header">
                        <p className="review-block-title">Dirección de envío</p>
                        <button className="edit-btn" onClick={() => setStep("address")}>Editar</button>
                      </div>
                      <p className="review-text">{address.first_name} {address.last_name}</p>
                      <p className="review-text">{address.address_1}{address.address_2 ? `, ${address.address_2}` : ""}</p>
                      <p className="review-text">{address.city}{address.province ? `, ${address.province}` : ""} {address.postal_code}</p>
                      <p className="review-text">{address.phone}</p>
                    </div>

                    {/* Resumen de pago */}
                    <div className="review-block">
                      <div className="review-block-header">
                        <p className="review-block-title">Método de pago</p>
                        <button className="edit-btn" onClick={() => setStep("payment")}>Editar</button>
                      </div>
                      <p className="review-text">💵 Pago contra entrega</p>
                    </div>

                    {/* Productos */}
                    <div className="review-block">
                      <p className="review-block-title" style={{ marginBottom: 12 }}>Productos</p>
                      {cart.items.map(item => (
                        <div key={item.id} className="review-item">
                          <div className="review-item-img">
                            {item.thumbnail
                              // eslint-disable-next-line @next/next/no-img-element
                              ? <img src={item.thumbnail} alt={item.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                              : <span>📦</span>
                            }
                          </div>
                          <div className="review-item-info">
                            <p className="review-item-title">{item.variant?.product?.title || item.title}</p>
                            <p className="review-item-variant">Cant: {item.quantity}</p>
                          </div>
                          <p className="review-item-price">
                            {formatCartPrice(item.unit_price * item.quantity, cart.currency_code)}
                          </p>
                        </div>
                      ))}
                    </div>

                    <button
                      className="btn-place-order"
                      onClick={handlePlaceOrder}
                      disabled={isSubmitting}
                    >
                      {isSubmitting
                        ? <><span className="spinner-sm" /> Procesando pedido...</>
                        : `Confirmar pedido · ${formatCartPrice(cart.total || 0, cart.currency_code)}`}
                    </button>
                  </div>
                )}
              </div>

              {/* ── Resumen lateral ── */}
              <div className="order-summary">
                <h3 className="summary-title">Tu pedido</h3>

                <div className="summary-items">
                  {cart.items.map(item => (
                    <div key={item.id} className="summary-item">
                      <div className="summary-item-img">
                        {item.thumbnail
                          // eslint-disable-next-line @next/next/no-img-element
                          ? <img src={item.thumbnail} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          : <span style={{ fontSize: 16 }}>📦</span>
                        }
                        <span className="summary-item-qty">{item.quantity}</span>
                      </div>
                      <div className="summary-item-info">
                        <p className="summary-item-name">{item.variant?.product?.title || item.title}</p>
                        <p className="summary-item-variant">{item.variant?.title}</p>
                      </div>
                      <p className="summary-item-price">
                        {formatCartPrice(item.unit_price * item.quantity, cart.currency_code)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="summary-divider" />

                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>{formatCartPrice(cart.subtotal || 0, cart.currency_code)}</span>
                </div>
                <div className="summary-row">
                  <span>Envío</span>
                  <span style={{ fontSize: 12, color: "#52525b", fontStyle: "italic" }}>Por calcular</span>
                </div>

                <div className="summary-divider" />

                <div className="summary-total">
                  <span>Total</span>
                  <span>{formatCartPrice(cart.total || 0, cart.currency_code)}</span>
                </div>

                <div className="summary-badges">
                  <div className="badge">🔒 Compra segura</div>
                  <div className="badge">🚚 Envío a México</div>
                </div>
              </div>

            </div>
          </>
        )}
      </div>

      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        :root {
          --bg: #09090b; --card: #111113; --border: rgba(255,255,255,0.08);
          --text: #fafafa; --text-muted: #71717a; --text-subtle: #52525b;
          --accent: #8b5cf6; --accent-bg: rgba(139,92,246,0.1);
          --accent-border: rgba(139,92,246,0.35); --radius: 13px;
        }

        .page-root {
          min-height: 100vh; background: var(--bg); color: var(--text);
          font-family: 'DM Sans', system-ui, sans-serif;
        }

        /* Loading */
        .loading-state {
          display: flex; flex-direction: column; align-items: center;
          justify-content: center; gap: 16px; height: 60vh;
          color: var(--text-muted); font-size: 14px;
        }

        /* Auth wall / empty */
        .auth-wall {
          max-width: 440px; margin: 80px auto; padding: 0 24px;
          display: flex; flex-direction: column; align-items: center;
          text-align: center; gap: 16px;
        }

        .auth-wall-icon { font-size: 48px; }
        .auth-wall-title { font-size: 24px; font-weight: 700; letter-spacing: -0.4px; }
        .auth-wall-desc { font-size: 14px; color: var(--text-muted); line-height: 1.6; }

        .auth-wall-actions {
          display: flex; gap: 10px; flex-wrap: wrap; justify-content: center;
          margin-top: 4px;
        }

        .auth-wall-back {
          font-size: 13px; color: var(--text-muted); text-decoration: none;
          margin-top: 4px; transition: color 0.15s;
        }
        .auth-wall-back:hover { color: var(--text); }

        /* Success */
        .success-screen {
          max-width: 480px; margin: 80px auto; padding: 0 24px;
          display: flex; flex-direction: column; align-items: center;
          text-align: center; gap: 16px;
        }

        .success-icon {
          width: 72px; height: 72px; border-radius: 50%;
          background: rgba(22,163,74,0.15);
          border: 2px solid rgba(22,163,74,0.4);
          display: flex; align-items: center; justify-content: center;
          font-size: 32px; color: #4ade80;
        }

        .success-title { font-size: 28px; font-weight: 800; letter-spacing: -0.5px; }
        .success-order { font-size: 13px; color: var(--text-muted); }
        .success-desc { font-size: 14px; color: var(--text-muted); line-height: 1.6; }

        /* Container */
        .checkout-container {
          max-width: 1060px; margin: 0 auto; padding: 40px 24px 80px;
        }

        /* Header */
        .checkout-header {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 32px; flex-wrap: wrap; gap: 12px;
        }

        .checkout-title { font-size: 26px; font-weight: 700; letter-spacing: -0.5px; }

        .back-link {
          font-size: 13px; color: var(--text-muted); text-decoration: none;
          transition: color 0.15s;
        }
        .back-link:hover { color: var(--text); }

        /* Steps */
        .steps {
          display: flex; align-items: center; margin-bottom: 36px;
        }

        .step-item {
          display: flex; align-items: center; gap: 8px;
        }

        .step-circle {
          width: 28px; height: 28px; border-radius: 50%;
          background: rgba(255,255,255,0.06);
          border: 1px solid var(--border);
          display: flex; align-items: center; justify-content: center;
          font-size: 12px; font-weight: 600; color: var(--text-muted);
          flex-shrink: 0; transition: all 0.2s;
        }

        .step-circle.active {
          background: var(--accent); border-color: var(--accent); color: #fff;
        }

        .step-circle.done {
          background: rgba(22,163,74,0.2); border-color: rgba(22,163,74,0.4); color: #4ade80;
        }

        .step-label { font-size: 13px; color: var(--text-muted); white-space: nowrap; }
        .step-label--active { color: var(--text); font-weight: 600; }

        .step-line {
          width: 40px; height: 1px; background: var(--border); margin: 0 8px;
        }
        .step-line--done { background: rgba(22,163,74,0.4); }

        /* Alert */
        .alert-error {
          display: flex; align-items: center; gap: 8px;
          padding: 12px 16px; margin-bottom: 24px;
          background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.2);
          border-radius: 10px; color: #fca5a5; font-size: 13.5px;
        }

        /* Layout */
        .checkout-layout {
          display: grid; grid-template-columns: 1fr 360px;
          gap: 32px; align-items: flex-start;
        }

        /* Form */
        .checkout-form { display: flex; flex-direction: column; gap: 0; }

        .form-section {
          background: var(--card); border: 1px solid var(--border);
          border-radius: 18px; padding: 28px;
          display: flex; flex-direction: column; gap: 18px;
        }

        .section-title {
          font-size: 17px; font-weight: 700; letter-spacing: -0.3px;
        }

        /* Fields */
        .fields-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }

        .field-group { display: flex; flex-direction: column; gap: 6px; }

        .field-label {
          font-size: 12.5px; font-weight: 500; color: #a1a1aa;
        }

        .field-input {
          height: 42px; padding: 0 13px;
          background: rgba(255,255,255,0.04);
          border: 1px solid var(--border);
          border-radius: 9px; color: var(--text); font-size: 14px;
          outline: none; transition: border-color 0.2s, box-shadow 0.2s;
          -webkit-appearance: none;
        }

        .field-input::placeholder { color: var(--text-subtle); }

        .field-input:focus {
          border-color: var(--accent-border);
          box-shadow: 0 0 0 3px rgba(139,92,246,0.15);
        }

        .field-input--error { border-color: rgba(239,68,68,0.5); }
        .field-input--error:focus {
          border-color: #ef4444; box-shadow: 0 0 0 3px rgba(239,68,68,0.1);
        }

        .field-error { font-size: 12px; color: #fca5a5; }

        /* Payment */
        .payment-option {
          display: flex; align-items: center; gap: 14px;
          padding: 16px; border-radius: 12px;
          border: 1px solid var(--border); cursor: pointer;
          transition: border-color 0.2s;
        }

        .payment-option--active {
          border-color: var(--accent-border);
          background: var(--accent-bg);
        }

        .payment-radio {
          width: 20px; height: 20px; border-radius: 50%;
          border: 2px solid var(--accent);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }

        .radio-dot {
          width: 8px; height: 8px; border-radius: 50%; background: var(--accent);
        }

        .payment-name { font-size: 14px; font-weight: 600; color: var(--text); }
        .payment-desc { font-size: 12px; color: var(--text-muted); margin-top: 2px; }

        .payment-note {
          display: flex; align-items: center; gap: 7px;
          padding: 10px 14px;
          background: rgba(255,255,255,0.03);
          border: 1px solid var(--border);
          border-radius: 8px; font-size: 12px; color: var(--text-subtle);
        }

        /* Review */
        .review-block {
          background: rgba(255,255,255,0.02);
          border: 1px solid var(--border);
          border-radius: 10px; padding: 16px;
          display: flex; flex-direction: column; gap: 4px;
        }

        .review-block-header {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 8px;
        }

        .review-block-title { font-size: 13px; font-weight: 600; color: var(--text); }
        .review-text { font-size: 13px; color: var(--text-muted); line-height: 1.5; }

        .edit-btn {
          background: none; border: none; color: var(--accent);
          font-size: 12px; font-weight: 600; cursor: pointer;
          padding: 2px 6px; border-radius: 5px;
          transition: background 0.15s;
        }
        .edit-btn:hover { background: var(--accent-bg); }

        .review-item {
          display: flex; align-items: center; gap: 12px;
          padding: 8px 0;
          border-bottom: 1px solid rgba(255,255,255,0.04);
        }
        .review-item:last-child { border-bottom: none; }

        .review-item-img {
          width: 44px; height: 44px; border-radius: 8px;
          background: #18181b; overflow: hidden; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          font-size: 18px;
        }

        .review-item-info { flex: 1; min-width: 0; }
        .review-item-title { font-size: 13px; font-weight: 500; color: var(--text); }
        .review-item-variant { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
        .review-item-price { font-size: 13px; font-weight: 600; color: #c4b5fd; white-space: nowrap; }

        /* Buttons */
        .btn-primary, .btn-next, .btn-place-order {
          display: inline-flex; align-items: center; justify-content: center;
          gap: 8px; height: 46px; padding: 0 24px;
          background: var(--accent); color: #fff; border: none;
          border-radius: 10px; font-size: 15px; font-weight: 600;
          cursor: pointer; text-decoration: none;
          transition: background 0.2s, transform 0.15s;
        }

        .btn-primary:hover, .btn-next:hover, .btn-place-order:hover {
          background: #7c3aed; transform: translateY(-1px);
        }

        .btn-primary:disabled, .btn-next:disabled, .btn-place-order:disabled {
          opacity: 0.6; cursor: not-allowed; transform: none;
        }

        .btn-place-order {
          width: 100%; font-size: 15px;
          background: #16a34a;
        }
        .btn-place-order:hover:not(:disabled) { background: #15803d; }

        .btn-secondary {
          display: inline-flex; align-items: center; justify-content: center;
          height: 46px; padding: 0 24px;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1);
          color: var(--text); border-radius: 10px; font-size: 15px; font-weight: 500;
          text-decoration: none; transition: background 0.2s;
        }
        .btn-secondary:hover { background: rgba(255,255,255,0.08); }

        .btn-back {
          background: rgba(255,255,255,0.04);
          border: 1px solid var(--border);
          border-radius: 9px; padding: 0 16px; height: 42px;
          color: var(--text-muted); font-size: 13px; font-weight: 500;
          cursor: pointer; transition: background 0.15s, color 0.15s;
        }
        .btn-back:hover { background: rgba(255,255,255,0.07); color: var(--text); }

        .step-actions { display: flex; gap: 10px; align-items: center; }
        .btn-next { flex: 1; }

        /* Spinner */
        .spinner {
          width: 24px; height: 24px;
          border: 2.5px solid rgba(255,255,255,0.2);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        .spinner-sm {
          width: 15px; height: 15px; display: inline-block;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        @keyframes spin { to { transform: rotate(360deg); } }

        /* Order summary */
        .order-summary {
          background: var(--card); border: 1px solid var(--border);
          border-radius: 18px; padding: 24px;
          position: sticky; top: 80px;
          display: flex; flex-direction: column; gap: 14px;
        }

        .summary-title { font-size: 16px; font-weight: 700; }

        .summary-items { display: flex; flex-direction: column; gap: 12px; }

        .summary-item {
          display: flex; align-items: center; gap: 10px;
        }

        .summary-item-img {
          position: relative; width: 48px; height: 48px;
          border-radius: 9px; background: #18181b; overflow: hidden;
          flex-shrink: 0; display: flex; align-items: center; justify-content: center;
        }

        .summary-item-qty {
          position: absolute; top: -5px; right: -5px;
          width: 17px; height: 17px; border-radius: 50%;
          background: var(--accent); color: #fff;
          font-size: 10px; font-weight: 700;
          display: flex; align-items: center; justify-content: center;
          border: 2px solid var(--card);
        }

        .summary-item-info { flex: 1; min-width: 0; }
        .summary-item-name { font-size: 13px; font-weight: 500; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .summary-item-variant { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
        .summary-item-price { font-size: 13px; font-weight: 600; color: #c4b5fd; white-space: nowrap; }

        .summary-divider { height: 1px; background: var(--border); }

        .summary-row {
          display: flex; justify-content: space-between;
          font-size: 13px; color: var(--text-muted);
        }

        .summary-total {
          display: flex; justify-content: space-between;
          font-size: 16px; font-weight: 700; color: var(--text);
        }

        .summary-badges {
          display: flex; flex-direction: column; gap: 6px;
          padding-top: 4px;
        }

        .badge {
          font-size: 12px; color: var(--text-subtle);
          display: flex; align-items: center; gap: 6px;
        }

        @media (max-width: 900px) {
          .checkout-layout { grid-template-columns: 1fr; }
          .order-summary { position: static; }
        }

        @media (max-width: 600px) {
          .checkout-container { padding: 24px 16px 60px; }
          .fields-grid { grid-template-columns: 1fr; }
          .steps { gap: 4px; }
          .step-line { width: 20px; }
        }
      `}</style>
    </div>
  )
}
