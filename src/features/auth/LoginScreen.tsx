import { type FormEvent, useState } from "react"
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Zap,
} from "lucide-react"
import { demoAccounts } from "@/features/auth/demoAccounts"
import type { DemoRole } from "@/types/auth"

export function LoginScreen({
  onLogin,
}: {
  onLogin: (role: DemoRole) => void
}) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState<DemoRole>("Admin / Management")
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [notice, setNotice] = useState("")
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: typeof errors = {}
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Enter a valid email address."
    }
    if (password.length < 6) {
      nextErrors.password = "Password must contain at least 6 characters."
    }
    setErrors(nextErrors)
    if (!Object.keys(nextErrors).length) onLogin(role)
  }
  const chooseDemo = (account: typeof demoAccounts[number]) => {
    setRole(account.role)
    setEmail(account.email)
    setPassword("demo123")
    setErrors({})
    setNotice(`${account.name}'s demo credentials are ready.`)
  }
  return (
    <div className="login-page">
      <section className="login-story">
        <div className="login-story-overlay" />
        <div className="login-story-brand">
          <div className="login-logo">
            <Zap size={22} fill="currentColor" />
          </div>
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
          <div className="login-logo">
            <Zap size={20} fill="currentColor" />
          </div>
          <div>
            <strong>Golden Touch</strong>
            <span>Restoration Specialist</span>
          </div>
        </div>
        <div className="login-card">
          <div className="login-heading">
            <span>WELCOME BACK</span>
            <h2>Sign in to your workspace</h2>
            <p>Enter your credentials or choose a demo account below.</p>
          </div>
          {notice && (
            <div className="login-notice">
              <Check size={15} />
              {notice}
            </div>
          )}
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
                onClick={() =>
                  setNotice(
                    "Password recovery is simulated in this prototype. No email was sent.",
                  )
                }
              >
                Forgot password?
              </button>
            </div>
            <label>
              Workspace role
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as DemoRole)}
              >
                {demoAccounts.map((account) => (
                  <option key={account.role}>{account.role}</option>
                ))}
              </select>
            </label>
            <button className="login-submit" type="submit">
              Sign In <ArrowRight size={17} />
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
            This is a functional prototype login. Credentials and access are
            simulated locally and are not authenticated by a secure backend.
          </p>
        </div>
        <footer>
          © 2025 Golden Touch Restoration Specialist · Privacy · Support
        </footer>
      </main>
    </div>
  )
}
