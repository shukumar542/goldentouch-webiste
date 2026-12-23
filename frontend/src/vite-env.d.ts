/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Deployed backend address; empty in local development (Vite proxy). */
  readonly VITE_API_URL?: string
}
