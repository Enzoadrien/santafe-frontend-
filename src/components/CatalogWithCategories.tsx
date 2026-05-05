"use client"

import ProductModal from "@/components/ProductModal"

import { useState, useCallback } from "react"
import Link from "next/link"
import { getProducts, formatPrice, Product, Category } from "@/lib/products"
import { ShoppingCart, ArrowLeft } from "lucide-react"
import { useCart } from "@/lib/cart-context"

// ─── Datos estáticos por categoría ────────────────────────────────────────────

const CATEGORY_META: Record<string, { icon: string; desc: string; img: string }> = {
  "aceites-y-grasas":                     { icon: "🫙", desc: "Aceites y grasas de la mejor calidad.",          img: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80" },
  "alimentos-preparados-y-conservas":     { icon: "🥫", desc: "Conservas y alimentos listos para usar.",        img: "https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=400&q=80" },
  "carnico":                              { icon: "🥩", desc: "Cortes frescos y productos cárnicos.",           img: "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=400&q=80" },
  "congelados":                           { icon: "🧊", desc: "Productos congelados frescos y seguros.",        img: "https://images.unsplash.com/photo-1621939514649-280e2ee25f60?w=400&q=80" },
  "hierbas-especias-y-extractos":         { icon: "🌿", desc: "Hierbas y especias para dar más sabor.",         img: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80" },
  "jamon":                                { icon: "🍖", desc: "Jamones y embutidos de alta calidad.",           img: "https://images.unsplash.com/photo-1600891964092-4316c288032e?w=400&q=80" },
  "lacteos":                              { icon: "🥛", desc: "Lácteos frescos y productos derivados.",         img: "https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=400&q=80" },
  "panaderia-tostada-y-tortillas":        { icon: "🍞", desc: "Pan, tostadas y tortillas frescas.",             img: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80" },
  "productos-de-azucar":                  { icon: "🍬", desc: "Azúcares y endulzantes de calidad.",             img: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=400&q=80" },
  "queso":                                { icon: "🧀", desc: "Quesos seleccionados para tu negocio.",          img: "https://images.unsplash.com/photo-1486297678162-eb2a19b0a2d4?w=400&q=80" },
  "salchichoneria":                       { icon: "🌭", desc: "Embutidos y salchichas premium.",                img: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&q=80" },
  "salmuera-salsa-y-aceitunas":           { icon: "🫒", desc: "Aceitunas y salsas para cada ocasión.",         img: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80" },
  "salsas-concentrados-y-prod-para-untar":{ icon: "🥣", desc: "Salsas y concentrados para tu cocina.",         img: "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=400&q=80" },
  "varios":                               { icon: "📦", desc: "Productos variados para tu negocio.",            img: "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=400&q=80" },
  "vinagres":                             { icon: "🍶", desc: "Vinagres y aderezos de excelente calidad.",      img: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80" },
}

function getMeta(handle: string) {
  return CATEGORY_META[handle] || { icon: "🏷️", desc: "Explora esta categoría.", img: "" }
}

// ─── Tarjeta de categoría ─────────────────────────────────────────────────────

function CategoryCard({ cat, count, onClick }: { cat: Category | null; count: number; onClick: () => void }) {
  const isAll = cat === null
  const meta = isAll
    ? { icon: "🛒", desc: "Explora todo nuestro catálogo de productos.", img: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&q=80" }
    : getMeta(cat.handle)
  const name = isAll ? "Todos" : cat.name

  return (
    <button onClick={onClick} className="cat-card group text-left">
      {/* Imagen */}
      <div className="cat-card-img">
        {meta.img
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={meta.img} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }} className="cat-card-img-el" />
          : <span style={{ fontSize: 40 }}>{meta.icon}</span>
        }
      </div>

      {/* Info */}
      <div className="cat-card-body">
        <h3 className="cat-card-name">{name}</h3>
        <p className="cat-card-desc">{meta.desc}</p>
        <span className="cat-card-count">{count > 0 ? `${count} vars.` : "Ver productos"}</span>
      </div>
    </button>
  )
}

// ─── Tarjeta de producto ──────────────────────────────────────────────────────

function ProductCard({ product, onOpen }: { product: Product; onOpen: (handle: string) => void }) {
  const price = product.variants?.[0]?.prices?.[0]
  const formattedPrice = price ? formatPrice(price.amount, price.currency_code) : null

  return (
    <button onClick={() => onOpen(product.handle)} className="group block text-left w-full" style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}>
      <div className="prod-card">
        <div className="prod-card-img">
          {product.thumbnail
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={product.thumbnail} alt={product.title} className="prod-card-img-el" />
            : <span style={{ fontSize: 36 }}>📦</span>
          }
          <div className="prod-view-hint">Ver producto</div>
        </div>
        <div className="prod-card-body">
          <h3 className="prod-card-name">{product.title}</h3>
          {product.description && (
            <p className="prod-card-desc">{product.description.slice(0, 60)}{product.description.length > 60 ? "…" : ""}</p>
          )}
          <div className="prod-card-footer">
            {formattedPrice
              ? <span className="prod-card-price">{formattedPrice}</span>
              : <span className="prod-card-noprice">Consultar</span>
            }
            {product.variants?.length > 1 && (
              <span className="prod-card-vars">{product.variants.length} vars.</span>
            )}
          </div>
        </div>
      </div>
    </button>
  )
}

function SkeletonCard() {
  return (
    <div style={{ background: "white", borderRadius: 16, border: "1px solid #EDE8DF", overflow: "hidden" }}>
      <div style={{ height: 160, background: "#F0EAE0", animation: "pulse 1.5s infinite" }} />
      <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ height: 12, background: "#EDE8DF", borderRadius: 6, width: "60%", animation: "pulse 1.5s infinite" }} />
        <div style={{ height: 10, background: "#EDE8DF", borderRadius: 6, width: "90%", animation: "pulse 1.5s infinite" }} />
        <div style={{ height: 12, background: "#EDE8DF", borderRadius: 6, width: "35%", marginTop: 4, animation: "pulse 1.5s infinite" }} />
      </div>
    </div>
  )
}

// ─── Componente principal ─────────────────────────────────────────────────────

interface CatalogProps {
  categories: Category[]
  initialProducts: Product[]
  initialCount: number
}

export default function CatalogWithCategories({ categories, initialProducts, initialCount }: CatalogProps) {
  const [view, setView] = useState<"categories" | "products">("categories")
  const [activeCategory, setActiveCategory] = useState<Category | null>(null)
  const [products, setProducts] = useState<Product[]>(initialProducts)
  const [count, setCount] = useState(initialCount)
  const [isLoading, setIsLoading] = useState(false)
  const [modalHandle, setModalHandle] = useState<string | null>(null)

  const fetchProducts = useCallback(async (categoryId?: string) => {
    setIsLoading(true)
    const result = await getProducts({ limit: 24, categoryId })
    if (result.data) {
      setProducts(result.data.products)
      setCount(result.data.count)
    }
    setIsLoading(false)
  }, [])

  function openCategory(cat: Category | null) {
    setActiveCategory(cat)
    setView("products")
    fetchProducts(cat?.id)
  }

  function goBack() {
    setView("categories")
    setActiveCategory(null)
  }

  return (
    <section id="catalogo" className="catalog-section">

      {/* ── Header ── */}
      <div className="catalog-header">
        <div className="catalog-header-deco">
          <div className="catalog-header-line" />
          <span className="catalog-header-icon">🌾</span>
          <div className="catalog-header-line" />
        </div>
        <h2 className="catalog-title">Nuestros Productos</h2>
        <p className="catalog-subtitle">
          Descubre nuestra selección de productos frescos y artesanales.
        </p>
      </div>

      {/* ── Vista categorías ── */}
      {view === "categories" && (
        <div className="cat-grid">
          {/* Card "Todos" */}
          <CategoryCard cat={null} count={initialCount} onClick={() => openCategory(null)} />
          {/* Cards de categorías */}
          {categories.map(cat => (
            <CategoryCard key={cat.id} cat={cat} count={0} onClick={() => openCategory(cat)} />
          ))}
        </div>
      )}

      {/* ── Vista productos ── */}
      {view === "products" && (
        <div>
          {/* Breadcrumb / back */}
          <div className="prod-header">
            <button onClick={goBack} className="back-btn">
              <ArrowLeft style={{ width: 15, height: 15 }} />
              Categorías
            </button>
            <div>
              <h3 className="prod-header-title">
                {activeCategory ? activeCategory.name : "Todos los productos"}
              </h3>
              {!isLoading && (
                <p className="prod-header-count">{count} producto{count !== 1 ? "s" : ""}</p>
              )}
            </div>
          </div>

          {isLoading ? (
            <div className="prod-grid">
              {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : products.length === 0 ? (
            <div className="prod-empty">
              <span style={{ fontSize: 48 }}>📭</span>
              <p style={{ fontWeight: 600, color: "#1C1410" }}>Sin productos en esta categoría</p>
              <p style={{ fontSize: 13, color: "#7A6A5A" }}>Agrega productos desde el Admin Panel</p>
            </div>
          ) : (
            <div className="prod-grid">
              {products.map(p => <ProductCard key={p.id} product={p} onOpen={setModalHandle} />)}
            </div>
          )}
        </div>
      )}

      <ProductModal handle={modalHandle} onClose={() => setModalHandle(null)} />

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }

        .catalog-section {
          max-width: 1100px;
          margin: 0 auto;
          padding: 64px 24px 80px;
        }

        /* Header */
        .catalog-header {
          text-align: center;
          margin-bottom: 48px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }

        .catalog-header-deco {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .catalog-header-line {
          width: 48px; height: 1px;
          background: #B46139;
          opacity: 0.5;
        }

        .catalog-header-icon {
          font-size: 18px;
        }

        .catalog-title {
          font-size: clamp(28px, 5vw, 40px);
          font-weight: 800;
          letter-spacing: -0.8px;
          color: #1C1410;
          line-height: 1.1;
        }

        .catalog-subtitle {
          font-size: 15px;
          color: #7A6A5A;
          max-width: 460px;
        }

        /* ── Category cards grid ── */
        .cat-grid {
          display: grid;
          grid-template-columns: repeat(6, 1fr);
          gap: 16px;
        }

        .cat-card {
          background: white;
          border: 1px solid #EDE8DF;
          border-radius: 16px;
          overflow: hidden;
          cursor: pointer;
          transition: box-shadow 0.2s, transform 0.2s, border-color 0.2s;
          display: flex;
          flex-direction: column;
          text-align: left;
        }

        .cat-card:hover {
          box-shadow: 0 6px 24px rgba(180,97,57,0.12);
          transform: translateY(-2px);
          border-color: rgba(180,97,57,0.3);
        }

        .cat-card-img {
          height: 140px;
          background: #F8F2EA;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .cat-card-img-el {
          width: 100%; height: 100%;
          object-fit: cover;
          transition: transform 0.3s;
        }

        .cat-card:hover .cat-card-img-el {
          transform: scale(1.06);
        }

        .cat-card-body {
          padding: 14px;
          display: flex;
          flex-direction: column;
          gap: 4px;
          flex: 1;
        }

        .cat-card-name {
          font-size: 13px;
          font-weight: 700;
          color: #1C1410;
          line-height: 1.3;
        }

        .cat-card-desc {
          font-size: 11px;
          color: #7A6A5A;
          line-height: 1.5;
        }

        .cat-card-count {
          font-size: 12px;
          font-weight: 700;
          color: #B46139;
          margin-top: 4px;
        }

        /* ── Products ── */
        .prod-header {
          display: flex;
          align-items: center;
          gap: 20px;
          margin-bottom: 28px;
          flex-wrap: wrap;
        }

        .back-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 16px;
          border-radius: 10px;
          border: 1px solid #DDD5C8;
          background: white;
          color: #7A6A5A;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s;
          flex-shrink: 0;
        }

        .back-btn:hover {
          border-color: #B46139;
          color: #B46139;
          background: rgba(180,97,57,0.04);
        }

        .prod-header-title {
          font-size: 20px;
          font-weight: 700;
          color: #1C1410;
          letter-spacing: -0.3px;
        }

        .prod-header-count {
          font-size: 13px;
          color: #7A6A5A;
          margin-top: 2px;
        }

        .prod-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 16px;
        }

        /* Product card */
        .prod-card {
          background: white;
          border: 1px solid #EDE8DF;
          border-radius: 16px;
          overflow: hidden;
          transition: box-shadow 0.2s, transform 0.2s, border-color 0.2s;
        }

        .prod-card:hover {
          box-shadow: 0 6px 20px rgba(180,97,57,0.1);
          transform: translateY(-2px);
          border-color: rgba(180,97,57,0.25);
        }

        .prod-card-img {
          position: relative;
          height: 160px;
          background: #F8F2EA;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .prod-card-img-el {
          width: 100%; height: 100%;
          object-fit: cover;
          transition: transform 0.3s;
        }

        .prod-card:hover .prod-card-img-el {
          transform: scale(1.05);
        }

        .prod-view-hint {
          position: absolute;
          bottom: 10px; right: 10px;
          padding: 6px 12px;
          border-radius: 100px;
          background: #B46139;
          color: white;
          font-size: 11px;
          font-weight: 600;
          opacity: 0;
          transform: translateY(4px);
          transition: opacity 0.2s, transform 0.2s;
          pointer-events: none;
        }

        .prod-card:hover .prod-view-hint {
          opacity: 1;
          transform: translateY(0);
        }

        .prod-card-body {
          padding: 14px;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .prod-card-name {
          font-size: 13px;
          font-weight: 700;
          color: #1C1410;
          line-height: 1.3;
        }

        .prod-card-desc {
          font-size: 11px;
          color: #7A6A5A;
          line-height: 1.5;
        }

        .prod-card-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 6px;
        }

        .prod-card-price {
          font-size: 13px;
          font-weight: 700;
          color: #B46139;
        }

        .prod-card-noprice {
          font-size: 11px;
          color: #7A6A5A;
        }

        .prod-card-vars {
          font-size: 10px;
          color: #7A6A5A;
          background: #F0EAE0;
          padding: 2px 7px;
          border-radius: 100px;
        }

        /* Empty */
        .prod-empty {
          text-align: center;
          padding: 80px 24px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }

        /* Responsive */
        @media (max-width: 1024px) {
          .cat-grid { grid-template-columns: repeat(4, 1fr); }
        }

        @media (max-width: 768px) {
          .cat-grid { grid-template-columns: repeat(3, 1fr); gap: 12px; }
          .cat-card-img { height: 110px; }
          .prod-grid { grid-template-columns: repeat(2, 1fr); }
        }

        @media (max-width: 480px) {
          .cat-grid { grid-template-columns: repeat(2, 1fr); gap: 10px; }
          .catalog-section { padding: 40px 16px 60px; }
        }
      `}</style>
    </section>
  )
}
