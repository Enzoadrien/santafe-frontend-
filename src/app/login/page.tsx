"use client"

import { useState, useEffect, Suspense } from "react"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import { Eye, EyeOff, Mail, Lock, User, ArrowRight, AlertCircle, CheckCircle } from "lucide-react"

import { useAuth } from "@/lib/auth-context"
import {
  loginCustomer,
  registerCustomer,
  checkRateLimit,
  validateLoginInput,
  validateRegisterInput,
  sanitizeEmail,
  sanitizeString,
} from "@/lib/medusa"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"

type Mode = "login" | "register"

function AuthForm() {
  const router = useRouter()
  const { login, isAuthenticated } = useAuth()
  const searchParams = useSearchParams()
  const redirect = searchParams.get("redirect") || "/"

  const [mode, setMode] = useState<Mode>("login")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [remember, setRemember] = useState(false)

  const [form, setForm] = useState({ email: "", password: "", firstName: "", lastName: "" })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [successMsg, setSuccessMsg] = useState("")
  const [lockedOut, setLockedOut] = useState<number | null>(null)

  useEffect(() => {
    if (isAuthenticated) router.push(redirect)
  }, [isAuthenticated, router, redirect])

  function switchMode() {
    setMode(m => m === "login" ? "register" : "login")
    setErrors({})
    setSuccessMsg("")
    setForm({ email: "", password: "", firstName: "", lastName: "" })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})
    setSuccessMsg("")

    const rateKey = sanitizeEmail(form.email) || "unknown"
    const rateCheck = checkRateLimit(rateKey)
    if (!rateCheck.allowed) {
      setLockedOut(rateCheck.remainingTime ?? 15)
      setErrors({ general: `Demasiados intentos. Espera ${rateCheck.remainingTime} minutos.` })
      return
    }

    const validation = mode === "login"
      ? validateLoginInput(form.email, form.password)
      : validateRegisterInput(sanitizeString(form.firstName), sanitizeString(form.lastName), form.email, form.password)

    if (!validation.valid) { setErrors(validation.errors); return }

    setIsLoading(true)
    try {
      if (mode === "login") {
        const res = await loginCustomer(form.email, form.password)
        if (res.error) { setErrors({ general: "Credenciales incorrectas. Verifica e intenta de nuevo." }); return }
        await login(res.data!.token)
        router.push(redirect)
      } else {
        const res = await registerCustomer(form.firstName, form.lastName, form.email, form.password)
        if (res.error) { setErrors({ general: res.error.message }); return }
        setSuccessMsg("¡Cuenta creada! Ahora inicia sesión.")
        setMode("login")
        setForm(prev => ({ ...prev, password: "", firstName: "", lastName: "" }))
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden auth-bg">

      <div className="absolute inset-0 pointer-events-none">
        <div className="auth-blob auth-blob-1" />
        <div className="auth-blob auth-blob-2" />
        <div className="auth-grid" />
      </div>

      <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-6">

        <Card className="w-full auth-card">
          <CardHeader className="text-center pb-2">

            <div className="flex justify-center mb-2">
              <div className="auth-logo-wrap">
                <Image
                  src="/logo.jpg"
                  alt="Santa Fe"
                  width={64}
                  height={64}
                  className="rounded-full object-cover"
                />
              </div>
            </div>

            <CardTitle className="auth-title">
              {mode === "login" ? "Bienvenido de vuelta" : "Crear cuenta"}
            </CardTitle>
            <CardDescription className="auth-desc">
              {mode === "login" ? "Ingresa tus credenciales para acceder" : "Completa el formulario para registrarte"}
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleSubmit} noValidate autoComplete="on">
            <CardContent className="space-y-4 pt-2">

              {errors.general && (
                <div className="auth-alert auth-alert--error">
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  <span>{errors.general}</span>
                </div>
              )}

              {successMsg && (
                <div className="auth-alert auth-alert--success">
                  <CheckCircle className="h-4 w-4 flex-shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              {mode === "register" && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="auth-field">
                    <label className="auth-label">Nombre</label>
                    <div className="auth-input-wrap">
                      <User className="auth-input-icon" />
                      <Input placeholder="Juan" className={`auth-input pl-9 ${errors.firstName ? "auth-input--error" : ""}`} autoComplete="given-name" maxLength={50} value={form.firstName} onChange={e => setForm({ ...form, firstName: e.target.value })} disabled={isLoading} />
                    </div>
                    {errors.firstName && <p className="auth-error">{errors.firstName}</p>}
                  </div>
                  <div className="auth-field">
                    <label className="auth-label">Apellido</label>
                    <div className="auth-input-wrap">
                      <User className="auth-input-icon" />
                      <Input placeholder="Pérez" className={`auth-input pl-9 ${errors.lastName ? "auth-input--error" : ""}`} autoComplete="family-name" maxLength={50} value={form.lastName} onChange={e => setForm({ ...form, lastName: e.target.value })} disabled={isLoading} />
                    </div>
                    {errors.lastName && <p className="auth-error">{errors.lastName}</p>}
                  </div>
                </div>
              )}

              <div className="auth-field">
                <label className="auth-label">Correo electrónico</label>
                <div className="auth-input-wrap">
                  <Mail className="auth-input-icon" />
                  <Input type="email" placeholder="tu@email.com" className={`auth-input pl-9 ${errors.email ? "auth-input--error" : ""}`} autoComplete="email" inputMode="email" maxLength={254} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} disabled={isLoading} />
                </div>
                {errors.email && <p className="auth-error">{errors.email}</p>}
              </div>

              <div className="auth-field">
                <div className="flex items-center justify-between mb-1">
                  <label className="auth-label" style={{ marginBottom: 0 }}>Contraseña</label>
                  {mode === "login" && <a href="/forgot-password" className="auth-forgot">¿Olvidaste tu contraseña?</a>}
                </div>
                <div className="auth-input-wrap">
                  <Lock className="auth-input-icon" />
                  <Input type={showPassword ? "text" : "password"} placeholder={mode === "register" ? "Mín. 8 caracteres, 1 mayúscula" : "Tu contraseña"} className={`auth-input pl-9 pr-10 ${errors.password ? "auth-input--error" : ""}`} autoComplete={mode === "login" ? "current-password" : "new-password"} maxLength={128} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} disabled={isLoading} />
                  <button type="button" onClick={() => setShowPassword(v => !v)} className="auth-toggle-pw" tabIndex={-1}>
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && <p className="auth-error">{errors.password}</p>}
              </div>

              {mode === "login" && (
                <div className="flex items-center gap-2">
                  <Checkbox id="remember" checked={remember} onCheckedChange={v => setRemember(!!v)} className="auth-checkbox" />
                  <label htmlFor="remember" className="text-sm text-muted-foreground cursor-pointer select-none">
                    Recordarme en este dispositivo
                  </label>
                </div>
              )}

            </CardContent>

            <CardFooter className="flex flex-col gap-4 pt-0">
              <Button type="submit" className="w-full auth-submit" disabled={isLoading || lockedOut !== null} size="lg">
                {isLoading ? <span className="auth-spinner" /> : <>{mode === "login" ? "Iniciar sesión" : "Crear cuenta"}<ArrowRight className="h-4 w-4 ml-2" /></>}
              </Button>

              <p className="text-sm text-muted-foreground text-center">
                {mode === "login" ? "¿No tienes una cuenta? " : "¿Ya tienes cuenta? "}
                <button type="button" onClick={switchMode} className="auth-switch-btn">
                  {mode === "login" ? "Regístrate aquí" : "Inicia sesión"}
                </button>
              </p>
            </CardFooter>
          </form>
        </Card>

        <p className="text-xs text-muted-foreground text-center px-4">
          Al continuar aceptas nuestros{" "}
          <a href="/terms" className="underline underline-offset-2 hover:text-foreground transition-colors">Términos</a>
          {" "}y{" "}
          <a href="/privacy" className="underline underline-offset-2 hover:text-foreground transition-colors">Privacidad</a>
        </p>
      </div>

      <style>{`
        .auth-bg { background: var(--background); }
        .auth-blob { position: absolute; border-radius: 50%; filter: blur(80px); opacity: 0.18; pointer-events: none; }
        .auth-blob-1 { width: 500px; height: 500px; background: #B46139; top: -150px; left: -100px; animation: float1 14s ease-in-out infinite; }
        .auth-blob-2 { width: 350px; height: 350px; background: #c17a52; bottom: -80px; right: -80px; animation: float2 18s ease-in-out infinite; }
        @keyframes float1 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(30px,50px)} }
        @keyframes float2 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(-20px,-40px)} }
        .auth-grid { position:absolute; inset:0; background-image: linear-gradient(rgba(180,97,57,0.04) 1px,transparent 1px), linear-gradient(90deg,rgba(180,97,57,0.04) 1px,transparent 1px); background-size:48px 48px; }
        .auth-card { border:1px solid rgba(180,97,57,0.15)!important; box-shadow: 0 0 0 1px rgba(255,255,255,0.5), 0 24px 48px rgba(180,97,57,0.08), 0 4px 16px rgba(0,0,0,0.06)!important; animation: cardIn 0.4s cubic-bezier(0.34,1.56,0.64,1) both; }
        @keyframes cardIn { from{opacity:0;transform:translateY(16px) scale(0.97)} to{opacity:1;transform:translateY(0) scale(1)} }
        .auth-logo-wrap { width:68px; height:68px; border-radius:50%; border:3px solid rgba(180,97,57,0.25); box-shadow:0 0 0 6px rgba(180,97,57,0.08); overflow:hidden; background:#e8ddd4; display:flex; align-items:center; justify-content:center; }
        .auth-tabs { display:flex; background:var(--muted); border-radius:10px; padding:3px; margin:12px 0 16px; }
        .auth-tab { flex:1; padding:7px 0; border:none; background:none; border-radius:8px; font-size:13px; font-weight:500; color:var(--muted-foreground); cursor:pointer; transition:all 0.2s; }
        .auth-tab--active { background:white; color:var(--foreground); font-weight:600; box-shadow:0 1px 4px rgba(0,0,0,0.1); }
        .auth-title { font-size:20px!important; font-weight:700!important; letter-spacing:-0.3px; margin-bottom:4px; }
        .auth-desc { font-size:13.5px!important; }
        .auth-alert { display:flex; align-items:center; gap:8px; padding:10px 14px; border-radius:9px; font-size:13px; font-weight:500; line-height:1.4; }
        .auth-alert--error { background:rgba(220,38,38,0.07); border:1px solid rgba(220,38,38,0.2); color:#b91c1c; }
        .auth-alert--success { background:rgba(22,163,74,0.07); border:1px solid rgba(22,163,74,0.2); color:#15803d; }
        .auth-field { display:flex; flex-direction:column; gap:5px; }
        .auth-label { font-size:13px; font-weight:500; color:var(--foreground); margin-bottom:4px; display:block; }
        .auth-input-wrap { position:relative; }
        .auth-input-icon { position:absolute; left:10px; top:50%; transform:translateY(-50%); height:15px; width:15px; color:var(--muted-foreground); pointer-events:none; }
        .auth-input:focus { border-color:#B46139!important; box-shadow:0 0 0 3px rgba(180,97,57,0.12)!important; outline:none!important; }
        .auth-input--error { border-color:rgba(220,38,38,0.5)!important; }
        .auth-error { font-size:11.5px; color:#dc2626; margin-top:2px; }
        .auth-toggle-pw { position:absolute; right:10px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:var(--muted-foreground); padding:2px; display:flex; align-items:center; transition:color 0.15s; }
        .auth-toggle-pw:hover { color:var(--foreground); }
        .auth-forgot { font-size:12.5px; color:#B46139; text-decoration:none; font-weight:500; transition:opacity 0.15s; }
        .auth-forgot:hover { opacity:0.75; }
        .auth-submit { background:#B46139!important; color:white!important; font-weight:600!important; font-size:15px!important; border:none!important; transition:background 0.2s,transform 0.15s,box-shadow 0.2s!important; }
        .auth-submit:hover:not(:disabled) { background:#9d5430!important; transform:translateY(-1px); box-shadow:0 4px 16px rgba(180,97,57,0.3)!important; }
        .auth-submit:disabled { opacity:0.6!important; cursor:not-allowed!important; }
        .auth-spinner { width:18px; height:18px; display:inline-block; border:2.5px solid rgba(255,255,255,0.35); border-top-color:white; border-radius:50%; animation:spin 0.7s linear infinite; }
        @keyframes spin { to{transform:rotate(360deg)} }
        .auth-switch-btn { background:none; border:none; cursor:pointer; color:#B46139; font-weight:600; font-size:inherit; padding:0; transition:opacity 0.15s; }
        .auth-switch-btn:hover { opacity:0.75; }
      `}</style>
    </div>
  )
}

export default function AuthPage() {
  return <Suspense><AuthForm /></Suspense>
}
