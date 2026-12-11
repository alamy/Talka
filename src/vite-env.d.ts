/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_NTT_AI_ENDPOINT: string;
  readonly VITE_NTT_AI_API_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}