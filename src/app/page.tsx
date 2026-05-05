import { getProducts, getCategories } from "@/lib/products"
import Navbar from "@/components/Navbar"
import CatalogWithCategories from "@/components/CatalogWithCategories"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

const HERO_CATEGORIES = [
  { icon: "🧀", label: "Quesos Artesanales", bg: "#FEFCE8", border: "#FEF08A", size: "col-span-2 row-span-2" },
  { icon: "🧈", label: "Mantequilla",        bg: "#FEFCE8", border: "#FEF08A", size: "col-span-1 row-span-1"  },
  { icon: "🥛", label: "Leche Fresca",       bg: "#FDF2F8", border: "#FBCFE8", size: "col-span-1 row-span-2"},
  { icon: "🫙", label: "Cremas y Yogurts",   bg: "#FDF2F8", border: "#FBCFE8", size: "col-span-1 row-span-1" },
]

export default async function HomePage() {
  const [productsResult, categoriesResult] = await Promise.all([
    getProducts({ limit: 12 }),
    getCategories(),
  ])

  const products = productsResult.data?.products || []
  const count = productsResult.data?.count || 0
  const categories = categoriesResult.data?.product_categories || []

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <Navbar />

      {/* ── Hero ── */}
      <section className="max-w-6xl mx-auto px-6 pt-30 pb-10 min-h-screen" style={{ background: "rgba(248,245,236,0.92)" }}>
        <div className="grid lg:grid-cols-2 gap-12 items-center">

          {/* Izquierda */}
          <div className="flex flex-col gap-6">
            <span className="inline-flex w-fit items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium"
              style={{ background: "rgba(180,97,57,0.08)", borderColor: "rgba(180,97,57,0.25)", color: "#B46139" }}>
              ✦ Productos 100% Frescos
            </span>

            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-tight text-foreground">
              La despensa que<br />
              <span style={{ color: "#B46139" }}>tu negocio necesita</span>
            </h1>

            <p className="text-muted-foreground text-base leading-relaxed max-w-md">
              Distribuidora Santa Fe — productos de calidad para tu restaurante, tienda o negocio. Aceites, lácteos, embutidos, conservas y más.
            </p>

            <div className="flex items-center gap-3 flex-wrap">
              <Link href="/#catalogo"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:-translate-y-0.5"
                style={{ background: "#B46139", boxShadow: "0 4px 14px rgba(180,97,57,0.3)" }}>
                Ver Catálogo <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold border border-border hover:bg-muted transition-colors text-foreground">
                Crear cuenta
              </Link>
            </div>

            {/* Stats */}
            
          </div>

          {/* Derecha — Grid de categorías destacadas */}
          <div className="grid grid-cols-2 gap-3">
            {HERO_CATEGORIES.map(({ icon, label, bg, border, size}) => (
              <Link href="/#catalogo" key={label}
                className="group flex flex-col items-center justify-center gap-3 p-6 rounded-2xl border-2 transition-all hover:-translate-y-1 hover:shadow-md${size}"
                style={{ background: bg, borderColor: border }}>
                <span className="text-4xl group-hover:scale-110 transition-transform duration-200">{icon}</span>
                <span className="text-xs font-medium text-center text-foreground/80">{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Línea separadora decorativa */}
      <div className="max-w-6xl mx-auto px-6">
        <div className="h-px bg-border" />
      </div>

      {/* ── Catálogo ── */}
      <CatalogWithCategories
        categories={categories}
        initialProducts={products}
        initialCount={count}
      />

      {/* ── Footer ── */}
      <footer className="border-t border-border mt-8">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs" style={{ background: "#B46139", color: "white" }}>S</div>
            <span className="text-sm font-semibold text-foreground">Santa Fe</span>
          </div>
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} Distribuidora Santa Fe. Todos los derechos reservados.</p>
          <div className="flex gap-5">
            {["Términos", "Privacidad", "Contacto"].map(l => (
              <a key={l} href="#" className="text-xs text-muted-foreground hover:text-foreground transition-colors">{l}</a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  )
}
