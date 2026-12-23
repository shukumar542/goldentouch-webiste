import { type FormEvent, useState } from "react"
import { BrandLogo } from "@/components/ui/BrandLogo"
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react"
import { api, errorMessage } from "@/api/client"
import { demoAccounts, DEMO_PASSWORD } from "@/features/auth/demoAccounts"
import type { DemoRole } from "@/types/auth"

export function LoginScreen({
  onLogin,
}: {
  /** Signs in with the backend; rejects with a readable message on failure. */
  onLogin: (email: string, password: string, remember: boolean) => Promise<void>
}) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState<DemoRole>("Admin / Management")
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [notice, setNotice] = useState("")
  const [failure, setFailure] = useState("")
  const [busy, setBusy] = useState(false)
  const [forgot, setForgot] = useState(false)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: typeof errors = {}
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Enter a valid email address."
    }
    if (!forgot && !password) {
      nextErrors.password = "Enter your password."
    }
    setErrors(nextErrors)
    setFailure("")
    if (Object.keys(nextErrors).length) return
    setBusy(true)
    try {
      if (forgot) {
        await api.post("/auth/forgot-password", { email }, false)
        setNotice("If an account exists for this email, a reset link has been sent.")
        setForgot(false)
      } else {
        await onLogin(email, password, remember)
      }
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }
  const chooseDemo = (account: typeof demoAccounts[number]) => {
    setRole(account.role)
    setEmail(account.email)
    setPassword(DEMO_PASSWORD)
    setForgot(false)
    setFailure("")
    setErrors({})
    setNotice(`${account.name}'s demo credentials are ready.`)
  }
  return (
    <div className="login-page">
      <section className="login-story">
        <div className="login-story-overlay" />
        <div className="login-story-brand">
          <BrandLogo className="brand-logo-login" />
          <div>
            <strong>Golden Touch</strong>
            <span>Restoration Specialist</span>
          </div>
        </div>
        <div className="login-story-copy">
          <span>RESTORATION OPERATIONS PLATFORM</span>
          <h1>Every job, claim, and crew—working from one clear source.</h1>
          <p>
            Coordinate mitigation, reconstruction, documentation, payments, and
            customer communication from intake through completion.
          </p>
          <div className="login-proof">
            <div>
              <Check size={15} />
              <span>Connected job and claim records</span>
            </div>
            <div>
              <Check size={15} />
              <span>Role-specific field and partner access</span>
            </div>
            <div>
              <Check size={15} />
              <span>Documents, photos, payments, and schedules</span>
            </div>
          </div>
        </div>
        <div className="login-story-foot">
          <ShieldCheck size={15} />
          <span>Professional property restoration management</span>
        </div>
      </section>
      <main className="login-main">
        <div className="login-mobile-brand">
          <BrandLogo className="brand-logo-login" />
          <div>
            <strong>Golden Touch</strong>
            <span>Restoration Specialist</span>
          </div>
        </div>
        <div className="login-card">
          <div className="login-heading">
            <span>WELCOME BACK</span>
            <h2>Sign in to your workspace</h2>
            <p>
              {forgot
                ? "Enter your email and we'll send you a link to choose a new password."
                : "Enter your credentials or choose a demo account below."}
            </p>
          </div>
          {notice && (
            <div className="login-notice">
              <Check size={15} />
              {notice}
            </div>
          )}
          {failure && <div className="login-notice login-error">{failure}</div>}
          <form onSubmit={submit} noValidate>
            <label>
              Email address
              <div
                className={errors.email ? "login-input invalid" : "login-input"}
              >
                <Mail size={17} />
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@company.com"
                />
              </div>
              {errors.email && <em>{errors.email}</em>}
            </label>
            {!forgot && (
            <label>
              Password
              <div
                className={
                  errors.password ? "login-input invalid" : "login-input"
                }
              >
                <LockKeyhole size={17} />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {errors.password && <em>{errors.password}</em>}
            </label>
            )}
            <div className="login-options">
              <label>
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => {
                  setForgot(!forgot)
                  setFailure("")
                  setNotice("")
                }}
              >
                {forgot ? "Back to sign in" : "Forgot password?"}
              </button>
            </div>
            <button className="login-submit" type="submit" disabled={busy}>
              {busy ? "Please wait…" : forgot ? "Send reset link" : "Sign In"} <ArrowRight size={17} />
            </button>
          </form>
          <div className="login-divider">
            <span>Quick demo access</span>
          </div>
          <div className="demo-accounts">
            {demoAccounts.map((account) => (
              <button
                className={role === account.role ? "active" : ""}
                key={account.role}
                onClick={() => chooseDemo(account)}
              >
                <span>{account.icon}</span>
                <div>
                  <strong>{account.name}</strong>
                  <small>{account.role}</small>
                </div>
              </button>
            ))}
          </div>
          <p className="login-disclaimer">
            Demo accounts use the password {DEMO_PASSWORD}. Your role and access
            come from your account.
          </p>
        </div>
        <footer>
          © {new Date().getFullYear()} Golden Touch Restoration Specialist · Privacy · Support
        </footer>
      </main>
    </div>
  )
}
