import { getProductByHandle, formatPrice } from "@/lib/products"
import Navbar from "@/components/Navbar"
import ProductActions from "./ProductActions"
import Link from "next/link"
import { notFound } from "next/navigation"

// ─── Metadata dinámica ────────────────────────────────────────────────────────

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  const { data } = await getProductByHandle(handle)
  return {
    title: data ? `${data.title} — Santa Fe` : "Producto no encontrado",
    description: data?.description || "",
  }
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default async function ProductPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  const { data: product, error } = await getProductByHandle(handle)


  if (error || !product) notFound()

  const mainImage = product.images?.[0]?.url || product.thumbnail
  const otherImages = product.images?.slice(1) || []
  const defaultVariant = product.variants?.[0]
  const defaultPrice = defaultVariant?.prices?.[0]

  return (
    <div className="page-root">
      <Navbar />

      <div className="product-container">

        {/* Breadcrumb */}
        <nav className="breadcrumb">
          <Link href="/">Inicio</Link>
          <span>/</span>
          {product.categories?.[0] && (
            <>
              <Link href="/">{product.categories[0].name}</Link>
              <span>/</span>
            </>
          )}
          <span>{product.title}</span>
        </nav>

        {/* Layout principal */}
        <div className="product-layout">

          {/* ── Galería ── */}
          <div className="gallery">
            {/* Imagen principal */}
            <div className="gallery-main">
              {mainImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mainImage} alt={product.title} className="gallery-img" />
              ) : (
                <div className="gallery-placeholder">
                  <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                    <rect x="8" y="8" width="48" height="48" rx="8" stroke="currentColor" strokeWidth="1.5"/>
                    <circle cx="22" cy="22" r="5" fill="currentColor" opacity="0.3"/>
                    <path d="M8 44L22 30L32 40L44 26L56 44" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  <p>Sin imagen disponible</p>
                </div>
              )}

              {/* Tags */}
              {product.tags?.length > 0 && (
                <div className="gallery-tags">
                  {product.tags.slice(0, 3).map((tag) => (
                    <span key={tag.id} className="tag">{tag.value}</span>
                  ))}
                </div>
              )}
            </div>

            {/* Imágenes adicionales */}
            {otherImages.length > 0 && (
              <div className="gallery-thumbs">
                {otherImages.slice(0, 4).map((img) => (
                  <div key={img.id} className="thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt={product.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Info del producto ── */}
          <div className="product-info">

            {/* Categoría */}
            {product.categories?.[0] && (
              <span className="product-category">{product.categories[0].name}</span>
            )}

            {/* Título */}
            <h1 className="product-title">{product.title}</h1>

            {/* Precio */}
            {defaultPrice && (
              <div className="product-price">
                {formatPrice(defaultPrice.amount, defaultPrice.currency_code)}
              </div>
            )}

            {/* Descripción */}
            {product.description && (
              <div className="product-desc">
                <h3 className="desc-label">Descripción</h3>
                <p className="desc-text">{product.description}</p>
              </div>
            )}

            {/* Divider */}
            <div className="divider" />

            {/* Selector de variante + Agregar al carrito (Client Component) */}
            <ProductActions product={product} />

            {/* Divider */}
            <div className="divider" />

            {/* Detalles adicionales */}
            <div className="product-details">
              <div className="detail-row">
                <span className="detail-label">Variantes disponibles</span>
                <span className="detail-value">{product.variants?.length || 0}</span>
              </div>
              {product.categories?.length > 0 && (
                <div className="detail-row">
                  <span className="detail-label">Categoría</span>
                  <span className="detail-value">{product.categories.map(c => c.name).join(", ")}</span>
                </div>
              )}
              {product.tags?.length > 0 && (
                <div className="detail-row">
                  <span className="detail-label">Etiquetas</span>
                  <div className="detail-tags">
                    {product.tags.map(t => (
                      <span key={t.id} className="tag tag--sm">{t.value}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Garantías */}
            <div className="guarantees">
              <div className="guarantee">
                <div className="guarantee-icon">🔒</div>
                <div>
                  <p className="guarantee-title">Pago seguro</p>
                  <p className="guarantee-sub">SSL encriptado</p>
                </div>
              </div>
              <div className="guarantee">
                <div className="guarantee-icon">🚚</div>
                <div>
                  <p className="guarantee-title">Envío rápido</p>
                  <p className="guarantee-sub">A todo México</p>
                </div>
              </div>
              <div className="guarantee">
                <div className="guarantee-icon">↩️</div>
                <div>
                  <p className="guarantee-title">Devoluciones</p>
                  <p className="guarantee-sub">30 días</p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        :root {
          --bg: #09090b; --card: #111113; --border: rgba(255,255,255,0.08);
          --text: #fafafa; --text-muted: #71717a; --text-subtle: #52525b;
          --accent: #8b5cf6; --accent-bg: rgba(139,92,246,0.1);
          --accent-border: rgba(139,92,246,0.3); --radius: 14px;
        }

        .page-root {
          min-height: 100vh;
          background: var(--bg);
          color: var(--text);
          font-family: 'DM Sans', system-ui, sans-serif;
        }

        .product-container {
          max-width: 1100px;
          margin: 0 auto;
          padding: 32px 24px 80px;
        }

        /* Breadcrumb */
        .breadcrumb {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          color: var(--text-muted);
          margin-bottom: 32px;
          flex-wrap: wrap;
        }

        .breadcrumb a {
          color: var(--text-muted);
          text-decoration: none;
          transition: color 0.15s;
        }

        .breadcrumb a:hover { color: var(--text); }
        .breadcrumb span:last-child { color: var(--text); font-weight: 500; }

        /* Layout */
        .product-layout {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 56px;
          align-items: flex-start;
        }

        /* ── Galería ── */
        .gallery { display: flex; flex-direction: column; gap: 12px; }

        .gallery-main {
          position: relative;
          aspect-ratio: 1;
          background: var(--card);
          border: 1px solid var(--border);
          border-radius: 18px;
          overflow: hidden;
        }

        .gallery-img {
          width: 100%; height: 100%;
          object-fit: cover;
          transition: transform 0.4s ease;
        }

        .gallery-main:hover .gallery-img { transform: scale(1.03); }

        .gallery-placeholder {
          width: 100%; height: 100%;
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          gap: 12px; color: var(--text-subtle);
          font-size: 13px;
        }

        .gallery-tags {
          position: absolute;
          top: 14px; left: 14px;
          display: flex; gap: 6px; flex-wrap: wrap;
        }

        .gallery-thumbs {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
        }

        .thumb {
          aspect-ratio: 1;
          background: var(--card);
          border: 1px solid var(--border);
          border-radius: 10px;
          overflow: hidden;
          cursor: pointer;
          transition: border-color 0.2s;
        }

        .thumb:hover { border-color: var(--accent-border); }

        /* Tags */
        .tag {
          padding: 4px 10px;
          background: rgba(9,9,11,0.7);
          backdrop-filter: blur(6px);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 100px;
          font-size: 11px;
          font-weight: 500;
          color: #e4e4e7;
        }

        .tag--sm {
          background: var(--accent-bg);
          border-color: var(--accent-border);
          color: #c4b5fd;
          font-size: 11px;
          padding: 3px 8px;
        }

        /* ── Info ── */
        .product-info {
          display: flex;
          flex-direction: column;
          gap: 20px;
          position: sticky;
          top: 80px;
        }

        .product-category {
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--accent);
        }

        .product-title {
          font-size: 30px;
          font-weight: 800;
          letter-spacing: -0.8px;
          line-height: 1.15;
          color: var(--text);
        }

        .product-price {
          font-size: 28px;
          font-weight: 800;
          color: #c4b5fd;
          letter-spacing: -0.5px;
        }

        .product-desc { display: flex; flex-direction: column; gap: 8px; }

        .desc-label {
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--text-subtle);
        }

        .desc-text {
          font-size: 14px;
          color: var(--text-muted);
          line-height: 1.7;
        }

        .divider {
          height: 1px;
          background: var(--border);
        }

        /* Detalles */
        .product-details { display: flex; flex-direction: column; gap: 10px; }

        .detail-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 13px;
          gap: 16px;
        }

        .detail-label { color: var(--text-muted); }
        .detail-value { color: var(--text); font-weight: 500; text-align: right; }

        .detail-tags {
          display: flex; gap: 4px; flex-wrap: wrap; justify-content: flex-end;
        }

        /* Garantías */
        .guarantees {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
        }

        .guarantee {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 8px;
          padding: 14px 10px;
          background: var(--card);
          border: 1px solid var(--border);
          border-radius: 12px;
        }

        .guarantee-icon { font-size: 20px; }

        .guarantee-title {
          font-size: 12px;
          font-weight: 600;
          color: var(--text);
        }

        .guarantee-sub {
          font-size: 11px;
          color: var(--text-subtle);
          margin-top: 2px;
        }

        @media (max-width: 900px) {
          .product-layout {
            grid-template-columns: 1fr;
            gap: 32px;
          }
          .product-info { position: static; }
          .product-title { font-size: 24px; }
        }

        @media (max-width: 640px) {
          .product-container { padding: 20px 16px 60px; }
          .gallery-thumbs { grid-template-columns: repeat(4, 1fr); }
          .guarantees { grid-template-columns: repeat(3, 1fr); }
        }
      `}</style>
    </div>
  )
}
