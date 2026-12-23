import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { ChevronLeft, FileSignature } from "lucide-react"
import type { VaultDocument } from "@/types/document"

export function ClientSigning({
  document,
  onClose,
  onComplete,
}: {
  document: VaultDocument
  onClose: () => void
  /** Receives the drawn signature as a PNG data URL. */
  onComplete: (signatureImage: string | null) => void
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
    const p = point(event)
    const ctx = canvasRef.current?.getContext("2d")
    ctx?.beginPath()
    ctx?.moveTo(p.x, p.y)
  }
  const move = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    const p = point(event)
    const ctx = canvasRef.current?.getContext("2d")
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
    <div className="client-sign-layer">
      <div className="client-sign-shell">
        <header>
          <button onClick={onClose}>
            <ChevronLeft size={18} /> Back to documents
          </button>
          <span>Golden Touch · Signature Request</span>
        </header>
        <main>
          <div className="client-sign-title">
            <span>{document.jobId}</span>
            <h1>{document.template}</h1>
            <p>Requested for {document.client}</p>
          </div>
          <section className="client-sign-document">
            <h2>{document.name}</h2>
            <p>{document.content}</p>
            <small>
              Please review this document completely before signing below.
            </small>
          </section>
          <section className="client-signature-box">
            <h2>Sign document</h2>
            <p>Draw your signature using touch, mouse, or trackpad.</p>
            <canvas
              ref={canvasRef}
              width={700}
              height={180}
              onPointerDown={start}
              onPointerMove={move}
              onPointerUp={() => (drawing.current = false)}
              onPointerLeave={() => (drawing.current = false)}
            />
            <button onClick={clear}>Clear and redraw</button>
            <label>
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
              />
              <span>
                I have reviewed this document and agree to sign it
                electronically.
              </span>
            </label>
            <button
              className="button primary"
              disabled={!signed || !consent}
              onClick={() => onComplete(canvasRef.current?.toDataURL("image/png") ?? null)}
            >
              <FileSignature size={16} /> Submit Signature
            </button>
            <small>
              Your signature, name, time and IP address are recorded with the
              document.
            </small>
          </section>
        </main>
      </div>
    </div>
  )
}
