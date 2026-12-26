// Copies the tesseract.js worker and OCR engine from node_modules into public/ocr/,
// so cheque scanning loads everything from this site (no third-party CDN).
// Runs before `dev` and `build`; the copied files are not committed (see .gitignore).
import { copyFileSync, mkdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const target = join(root, "public", "ocr")
mkdirSync(target, { recursive: true })

const files = [
  ["tesseract.js/dist/worker.min.js", "worker.min.js"],
  // LSTM-only engine builds; the browser picks the fastest one it supports.
  ["tesseract.js-core/tesseract-core-lstm.wasm.js", "tesseract-core-lstm.wasm.js"],
  ["tesseract.js-core/tesseract-core-simd-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js"],
  ["tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"],
]
for (const [from, to] of files) copyFileSync(join(root, "node_modules", from), join(target, to))
