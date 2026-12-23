// Vercel serverless entry: every request (see vercel.json rewrites) goes to the Express app.
// `npm run vercel-build` compiles src/ to dist/ first.
import { createApp } from "../dist/app.js"

export default createApp()
