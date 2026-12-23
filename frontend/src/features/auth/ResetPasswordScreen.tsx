import { type FormEvent, useState } from "react"
import { ArrowRight, Check, LockKeyhole } from "lucide-react"
import { api, errorMessage } from "@/api/client"
import { BrandLogo } from "@/components/ui/BrandLogo"

/** Opened from the reset email: /reset-password?token=… */
export function ResetPasswordScreen({ token, onDone }: { token: string; onDone: () => void }) {
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (password.length < 8) return setError("Password must be at least 8 characters.")
    if (password !== confirm) return setError("The two passwords do not match.")
    setBusy(true)
    setError("")
    try {
      await api.post("/auth/reset-password", { token, password }, false)
      setDone(true)
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-page single">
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
            <span>ACCOUNT</span>
            <h2>Choose a new password</h2>
            <p>Use at least 8 characters.</p>
          </div>
          {done ? (
            <>
              <div className="login-notice">
                <Check size={15} /> Password updated. You can sign in now.
              </div>
              <button className="login-submit" onClick={onDone}>
                Go to sign in <ArrowRight size={17} />
              </button>
            </>
          ) : (
            <form onSubmit={submit} noValidate>
              {error && <div className="login-notice login-error">{error}</div>}
              <label>
                New password
                <div className="login-input">
                  <LockKeyhole size={17} />
                  <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
              </label>
              <label>
                Confirm password
                <div className="login-input">
                  <LockKeyhole size={17} />
                  <input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
                </div>
              </label>
              <button className="login-submit" type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save password"} <ArrowRight size={17} />
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}
