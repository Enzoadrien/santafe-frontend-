"use client"

import Link from "next/link"
import Image from "next/image"
import { useAuth } from "@/lib/auth-context"
import { useCart } from "@/lib/cart-context"
import { ShoppingCart, User, Menu, X } from "lucide-react"
import { useState } from "react"

export default function Navbar() {
  const { customer, isAuthenticated, logout } = useAuth()
  const { itemCount } = useCart()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <>
      <nav style={{
        position: "sticky", top: 0, zIndex: 50,
        backdropFilter: "blur(16px)",
        borderBottom: "1px solid rgba(180,97,57,0.1)",
      }}>
        <div style={{
          maxWidth: 1100, margin: "0 auto",
          padding: "0 28px", height: 64,
          display: "flex", alignItems: "center",
          justifyContent: "space-between", gap: 32,
        }}>

          {/* ── Logo ── */}
          <Link href="/" style={{
            display: "flex", alignItems: "center", gap: 10,
            textDecoration: "none", flexShrink: 0,
          }}>
            <div style={{
              width: 38, height: 38, borderRadius: "50%",
              overflow: "hidden", border: "2px solid rgba(180,97,57,0.3)",
              background: "#f0e6db",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Image src="/logo.jpg" alt="Santa Fe" width={38} height={38}
                className="object-cover rounded-full" onError={() => {}} />
            </div>
            <span style={{
              fontSize: 17, fontWeight: 700,
              color: "#1C1410", letterSpacing: "-0.3px",
            }}>
              Santa Fe
            </span>
          </Link>

          {/* ── Links centro (desktop) ── */}
          <div style={{
            display: "flex", alignItems: "center", gap: 4,
            flex: 1, justifyContent: "center",
          }} className="nav-links-desktop">
            {[
              { href: "/", label: "Inicio" },
              { href: "/#catalogo", label: "Catálogo" },
              { href: "/nosotros", label: "Nosotros" },
              { href: "/contacto", label: "Contacto" },
            ].map(({ href, label }) => (
              <Link key={label} href={href} className="nav-link">
                {label}
              </Link>
            ))}
          </div>

          {/* ── Acciones derecha ── */}
          <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>

            {/* Carrito */}
            <Link href="/cart" className="nav-icon-btn" style={{ position: "relative" }}>
              <ShoppingCart style={{ width: 18, height: 18 }} />
              {itemCount > 0 && (
                <span style={{
                  position: "absolute", top: 2, right: 2,
                  width: 16, height: 16, borderRadius: "50%",
                  background: "#B46139", color: "white",
                  fontSize: 9, fontWeight: 700,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  border: "2px solid #F8F5EC",
                  transform: "translate(40%, -40%)",
                }}>
                  {itemCount > 9 ? "9+" : itemCount}
                </span>
              )}
            </Link>

            {/* Usuario */}
            {isAuthenticated ? (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}
                className="nav-auth-desktop">
                <div style={{
                  width: 32, height: 32, borderRadius: "50%",
                  background: "rgba(180,97,57,0.12)",
                  border: "1.5px solid rgba(180,97,57,0.25)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 13, fontWeight: 700, color: "#B46139",
                }}>
                  {customer?.first_name?.[0]?.toUpperCase() || "U"}
                </div>
                <button onClick={logout} className="nav-logout-btn">
                  Salir
                </button>
              </div>
            ) : (
              <Link href="/login" className="nav-login-btn">
                <User style={{ width: 15, height: 15 }} />
                Ingresar
              </Link>
            )}

            {/* Hamburguesa mobile */}
            <button
              className="nav-icon-btn nav-hamburger"
              onClick={() => setMobileOpen(o => !o)}
              aria-label="Menú"
            >
              {mobileOpen ? <X style={{ width: 18, height: 18 }} /> : <Menu style={{ width: 18, height: 18 }} />}
            </button>
          </div>
        </div>
      </nav>

      {/* ── Menú mobile ── */}
      {mobileOpen && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 40,
          background: "rgba(28,20,16,0.4)",
          backdropFilter: "blur(4px)",
        }} onClick={() => setMobileOpen(false)}>
          <div
            style={{
              position: "absolute", top: 64, left: 0, right: 0,
              background: "#F8F5EC",
              borderBottom: "1px solid rgba(180,97,57,0.15)",
              padding: "16px 28px 24px",
              display: "flex", flexDirection: "column", gap: 2,
              animation: "slideDown 0.2s ease",
            }}
            onClick={e => e.stopPropagation()}
          >
            {[
              { href: "/", label: "Inicio" },
              { href: "/#catalogo", label: "Catálogo" },
              { href: "/nosotros", label: "Nosotros" },
              { href: "/contacto", label: "Contacto" },
            ].map(({ href, label }) => (
              <Link key={label} href={href}
                onClick={() => setMobileOpen(false)}
                style={{
                  padding: "12px 14px", borderRadius: 10,
                  fontSize: 15, fontWeight: 500, color: "#1C1410",
                  textDecoration: "none", transition: "background 0.15s",
                }}
                onMouseEnter={e => (e.currentTarget.style.background = "rgba(180,97,57,0.08)")}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              >
                {label}
              </Link>
            ))}

            <div style={{ height: 1, background: "rgba(180,97,57,0.12)", margin: "8px 0" }} />

            {isAuthenticated ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 14px" }}>
                <span style={{ fontSize: 14, color: "#7A6A5A" }}>
                  Hola, {customer?.first_name}
                </span>
                <button onClick={() => { logout(); setMobileOpen(false) }}
                  style={{
                    padding: "6px 14px", borderRadius: 8,
                    border: "1px solid rgba(180,97,57,0.25)",
                    background: "none", color: "#B46139",
                    fontSize: 13, fontWeight: 600, cursor: "pointer",
                  }}>
                  Cerrar sesión
                </button>
              </div>
            ) : (
              <Link href="/login" onClick={() => setMobileOpen(false)}
                style={{
                  margin: "4px 14px 0",
                  padding: "11px 0", borderRadius: 10,
                  background: "#B46139", color: "white",
                  fontSize: 14, fontWeight: 600, textAlign: "center",
                  textDecoration: "none", display: "block",
                }}>
                Iniciar sesión
              </Link>
            )}
          </div>
        </div>
      )}

      <style>{`
        .nav-link {
          padding: 6px 14px;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: #7A6A5A;
          text-decoration: none;
          transition: background 0.15s, color 0.15s;
        }
        .nav-link:hover {
          background: rgba(180,97,57,0.08);
          color: #B46139;
        }

        .nav-icon-btn {
          width: 36px; height: 36px;
          border-radius: 9px;
          border: none; background: none;
          color: #7A6A5A;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer;
          transition: background 0.15s, color 0.15s;
          text-decoration: none;
        }
        .nav-icon-btn:hover {
          background: rgba(180,97,57,0.08);
          color: #B46139;
        }

        .nav-login-btn {
          display: flex; align-items: center; gap: 6px;
          padding: 7px 14px;
          border-radius: 9px;
          background: #B46139;
          color: white;
          font-size: 13px; font-weight: 600;
          text-decoration: none;
          transition: background 0.15s, transform 0.15s;
        }
        .nav-login-btn:hover {
          background: #9d5430;
          transform: translateY(-1px);
        }

        .nav-logout-btn {
          padding: 5px 12px;
          border-radius: 7px;
          border: 1px solid rgba(180,97,57,0.25);
          background: none;
          color: #B46139;
          font-size: 12px; font-weight: 600;
          cursor: pointer;
          transition: background 0.15s;
        }
        .nav-logout-btn:hover { background: rgba(180,97,57,0.08); }

        .nav-hamburger { display: none !important; }

        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        @media (max-width: 768px) {
          .nav-links-desktop { display: none !important; }
          .nav-auth-desktop  { display: none !important; }
          .nav-hamburger     { display: flex !important; }
        }
      `}</style>
    </>
  )
}
