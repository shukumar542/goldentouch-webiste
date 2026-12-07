import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { BrandLogo } from "@/components/ui/BrandLogo"
import { FileSignature, X } from "lucide-react"
import type { VaultDocument } from "@/types/document"

export function SigningPortal({
  document,
  onClose,
  onComplete,
}: {
  document: VaultDocument
  onClose: () => void
  onComplete: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const [consent, setConsent] = useState(false)
  const [signed, setSigned] = useState(false)
  const point = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    }
  }
  const start = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    drawing.current = true
    const ctx = canvasRef.current?.getContext("2d")
    const p = point(event)
    ctx?.beginPath()
    ctx?.moveTo(p.x, p.y)
  }
  const move = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    const ctx = canvasRef.current?.getContext("2d")
    const p = point(event)
    if (ctx) {
      ctx.lineWidth = 2.2
      ctx.lineCap = "round"
      ctx.strokeStyle = "#26354c"
      ctx.lineTo(p.x, p.y)
      ctx.stroke()
      setSigned(true)
    }
  }
  const clear = () => {
    const canvas = canvasRef.current
    canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height)
    setSigned(false)
  }
  return (
    <div className="signing-layer">
      <div className="signing-shell">
        <header>
          <div className="signing-brand">
            <BrandLogo className="brand-logo-small" />
            <div>
              <strong>Golden Touch</strong>
              <span>Document signature portal</span>
            </div>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={19} />
          </button>
        </header>
        <main>
          <div className="signing-context">
            <span>Signature requested for</span>
            <h1>{document.name}</h1>
            <p>
              {document.client} · {document.jobId}
            </p>
          </div>
          <div className="signing-document">
            <h2>{document.template}</h2>
            <p>{document.content}</p>
            <small>
              Review the complete document content above before signing.
            </small>
          </div>
          <div className="signature-section">
            <div>
              <h2>Your signature</h2>
              <p>Draw using your mouse, trackpad, or touch screen.</p>
            </div>
            <canvas
              ref={canvasRef}
              width={700}
              height={180}
              onPointerDown={start}
              onPointerMove={move}
              onPointerUp={() => (drawing.current = false)}
              onPointerLeave={() => (drawing.current = false)}
            />
            <button className="text-button" onClick={clear}>
              Clear and redraw
            </button>
            <label className="consent-check">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
              />
              <span>
                I confirm that I have reviewed this document and intend this
                simulated signature to complete the prototype workflow.
              </span>
            </label>
            <button
              className="button primary submit-signature"
              disabled={!signed || !consent}
              onClick={onComplete}
            >
              <FileSignature size={16} /> Submit Signature
            </button>
            <p className="signature-disclaimer">
              This is a prototype simulation and does not provide a secure
              public link, cryptographic evidence, or legally compliant
              electronic signature.
            </p>
          </div>
        </main>
      </div>
    </div>
  )
}
