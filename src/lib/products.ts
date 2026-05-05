const BACKEND_URL = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

const defaultHeaders = {
  "Content-Type": "application/json",
  "x-publishable-api-key": PUBLISHABLE_KEY,
}

export interface ProductVariant {
  id: string
  title: string
  prices: Array<{ amount: number; currency_code: string }>
}

export interface Product {
  id: string
  title: string
  description: string | null
  thumbnail: string | null
  handle: string
  variants: ProductVariant[]
}

export interface ProductsResponse {
  products: Product[]
  count: number
  limit: number
  offset: number
}

export interface Category {
  id: string
  name: string
  handle: string
  description?: string | null
}

export interface CategoriesResponse {
  product_categories: Category[]
  count: number
}

export async function getCategories(): Promise<{
  data: CategoriesResponse | null
  error: string | null
}> {
  try {
    const response = await fetch(
      `${BACKEND_URL}/store/product-categories?limit=50&fields=id,name,handle,description`,
      { headers: defaultHeaders, next: { revalidate: 300 } }
    )
    if (!response.ok) return { data: null, error: "Error al obtener categorías" }
    const data = await response.json()
    return { data, error: null }
  } catch {
    return { data: null, error: "No se pudo conectar al servidor" }
  }
}

export async function getProducts(params?: {
  limit?: number
  offset?: number
  q?: string
  categoryId?: string
}): Promise<{ data: ProductsResponse | null; error: string | null }> {
  const limit = params?.limit || 12
  const offset = params?.offset || 0

  const query = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
    fields: "id,title,description,thumbnail,handle,*variants,*variants.prices",
  })

  if (params?.q) query.set("q", params.q)
  if (params?.categoryId) query.set("category_id[]", params.categoryId)

  try {
    const response = await fetch(`${BACKEND_URL}/store/products?${query}`, {
      headers: defaultHeaders,
      next: { revalidate: 60 },
    })
    if (!response.ok) {
      const err = await response.json()
      return { data: null, error: err.message || "Error al obtener productos" }
    }
    const data = await response.json()
    return { data, error: null }
  } catch {
    return { data: null, error: "No se pudo conectar al servidor" }
  }
}

export function formatPrice(amount: number, currency: string = "mxn"): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: 0,
  }).format(amount / 100)
}

// ─── Obtener producto por handle ──────────────────────────────────────────────

export interface ProductDetail extends Product {
  images: Array<{ id: string; url: string }>
  tags: Array<{ id: string; value: string }>
  categories: Array<{ id: string; name: string; handle: string }>
  variants: Array<{
    id: string
    title: string
    inventory_quantity: number
    prices: Array<{ amount: number; currency_code: string }>
    options: Array<{ value: string; option: { title: string } }>
  }>
}

export async function getProductByHandle(handle: string): Promise<{
  data: ProductDetail | null
  error: string | null
}> {
  try {
    const query = new URLSearchParams({
      handle,
      fields: "id,title,description,thumbnail,handle,*variants,*variants.prices,*images,*tags,*categories,*variants.options,*variants.options.option",
    })

    const response = await fetch(
      `${BACKEND_URL}/store/products?${query}`,
      { headers: defaultHeaders, next: { revalidate: 60 } }
    )

    if (!response.ok) return { data: null, error: "Producto no encontrado" }

    const data = await response.json()
    const product = data.products?.[0] || null
    return { data: product, error: product ? null : "Producto no encontrado" }
  } catch {
    return { data: null, error: "No se pudo conectar al servidor" }
  }
}
