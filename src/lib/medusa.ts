/**
 * medusa-client.ts
 * Cliente HTTP base para comunicarse con Medusa Backend.
 * - Sanitiza inputs antes de enviar
 * - Maneja tokens de forma segura
 * - Centraliza el manejo de errores
 */

const BACKEND_URL = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface MedusaError {
  message: string
  type: string
  code?: string
}

export interface ApiResponse<T> {
  data: T | null
  error: MedusaError | null
}

// ─── Sanitización ─────────────────────────────────────────────────────────────

/**
 * Elimina caracteres peligrosos de strings para prevenir XSS e inyecciones.
 * Medusa usa ORM (no SQL raw) por lo que la inyección SQL no aplica directamente,
 * pero sanitizamos igual como defensa en profundidad.
 */
export function sanitizeString(value: string): string {
  return value
    .trim()
    .replace(/[<>'"`;]/g, "") // Elimina caracteres HTML/JS peligrosos
    .slice(0, 500)              // Limita longitud máxima
}

export function sanitizeEmail(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9@._+-]/g, "") // Solo caracteres válidos para email
    .slice(0, 254)                    // RFC 5321 max length
}

// ─── Validaciones ─────────────────────────────────────────────────────────────

const EMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/
const PASSWORD_MIN_LENGTH = 8

export interface ValidationResult {
  valid: boolean
  errors: Record<string, string>
}

export function validateLoginInput(email: string, password: string): ValidationResult {
  const errors: Record<string, string> = {}

  if (!email || !EMAIL_REGEX.test(email)) {
    errors.email = "Ingresa un correo electrónico válido"
  }

  if (!password || password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`
  }

  if (password && password.length > 128) {
    errors.password = "La contraseña es demasiado larga"
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

export function validateRegisterInput(
  firstName: string,
  lastName: string,
  email: string,
  password: string
): ValidationResult {
  const baseValidation = validateLoginInput(email, password)
  const errors = { ...baseValidation.errors }

  if (!firstName || firstName.trim().length < 2) {
    errors.firstName = "El nombre debe tener al menos 2 caracteres"
  }

  if (!lastName || lastName.trim().length < 2) {
    errors.lastName = "El apellido debe tener al menos 2 caracteres"
  }

  // Validación de contraseña fuerte para registro
  if (password && password.length >= PASSWORD_MIN_LENGTH) {
    if (!/[A-Z]/.test(password)) {
      errors.password = "La contraseña debe contener al menos una mayúscula"
    } else if (!/[0-9]/.test(password)) {
      errors.password = "La contraseña debe contener al menos un número"
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

// ─── Rate Limiting (client-side básico) ───────────────────────────────────────

const loginAttempts = new Map<string, { count: number; lastAttempt: number }>()
const MAX_ATTEMPTS = 5
const LOCKOUT_DURATION = 15 * 60 * 1000 // 15 minutos

export function checkRateLimit(identifier: string): { allowed: boolean; remainingTime?: number } {
  const now = Date.now()
  const record = loginAttempts.get(identifier)

  if (!record) {
    loginAttempts.set(identifier, { count: 1, lastAttempt: now })
    return { allowed: true }
  }

  // Resetear si pasó el tiempo de bloqueo
  if (now - record.lastAttempt > LOCKOUT_DURATION) {
    loginAttempts.set(identifier, { count: 1, lastAttempt: now })
    return { allowed: true }
  }

  if (record.count >= MAX_ATTEMPTS) {
    const remainingTime = Math.ceil((LOCKOUT_DURATION - (now - record.lastAttempt)) / 1000 / 60)
    return { allowed: false, remainingTime }
  }

  loginAttempts.set(identifier, { count: record.count + 1, lastAttempt: now })
  return { allowed: true }
}

// ─── HTTP Client ──────────────────────────────────────────────────────────────

async function medusaFetch<T>(
  path: string,
  options: RequestInit & { token?: string } = {}
): Promise<ApiResponse<T>> {
  const { token, ...fetchOptions } = options

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
    ...(fetchOptions.headers as Record<string, string>),
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`
  }

  try {
    const response = await fetch(`${BACKEND_URL}${path}`, {
      ...fetchOptions,
      headers,
    })

    const json = await response.json()

    if (!response.ok) {
      return {
        data: null,
        error: {
          message: json.message || "Ocurrió un error inesperado",
          type: json.type || "error",
          code: String(response.status),
        },
      }
    }

    return { data: json as T, error: null }
  } catch (err) {
    return {
      data: null,
      error: {
        message: "No se pudo conectar al servidor. Verifica tu conexión.",
        type: "network_error",
      },
    }
  }
}

// ─── Auth API ─────────────────────────────────────────────────────────────────

export interface AuthTokenResponse {
  token: string
}

export interface CustomerResponse {
  customer: {
    id: string
    email: string
    first_name: string
    last_name: string
    created_at: string
  }
}

/**
 * LOGIN — Obtiene token JWT de Medusa
 * Endpoint: POST /auth/customer/emailpass
 */
export async function loginCustomer(
  rawEmail: string,
  rawPassword: string
): Promise<ApiResponse<AuthTokenResponse>> {
  const email = sanitizeEmail(rawEmail)
  const password = rawPassword.trim() // No sanitizamos más la contraseña para no corromperla

  const validation = validateLoginInput(email, password)
  if (!validation.valid) {
    return {
      data: null,
      error: {
        message: Object.values(validation.errors)[0],
        type: "validation_error",
      },
    }
  }

  return medusaFetch<AuthTokenResponse>("/auth/customer/emailpass", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  })
}

/**
 * REGISTRO — Crea cuenta y obtiene token
 * Endpoints: POST /auth/customer/emailpass/register → POST /store/customers
 */
export async function registerCustomer(
  rawFirstName: string,
  rawLastName: string,
  rawEmail: string,
  rawPassword: string
): Promise<ApiResponse<CustomerResponse>> {
  const email = sanitizeEmail(rawEmail)
  const firstName = sanitizeString(rawFirstName)
  const lastName = sanitizeString(rawLastName)
  const password = rawPassword.trim()

  const validation = validateRegisterInput(firstName, lastName, email, password)
  if (!validation.valid) {
    return {
      data: null,
      error: {
        message: Object.values(validation.errors)[0],
        type: "validation_error",
      },
    }
  }

  // Paso 1: Crear credenciales de auth
  const authResult = await medusaFetch<AuthTokenResponse>("/auth/customer/emailpass/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  })

  if (authResult.error || !authResult.data) {
    return { data: null, error: authResult.error }
  }

  // Paso 2: Crear perfil del customer con el token obtenido
  return medusaFetch<CustomerResponse>("/store/customers", {
    method: "POST",
    token: authResult.data.token,
    body: JSON.stringify({ first_name: firstName, last_name: lastName, email }),
  })
}

/**
 * OBTENER PERFIL del customer autenticado
 */
export async function getCustomerProfile(token: string): Promise<ApiResponse<CustomerResponse>> {
  if (!token) {
    return { data: null, error: { message: "Token requerido", type: "auth_error" } }
  }

  return medusaFetch<CustomerResponse>("/store/customers/me", {
    method: "GET",
    token,
  })
}