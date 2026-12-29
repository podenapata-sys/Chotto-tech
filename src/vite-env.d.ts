/// <reference types="vite/client" />
declare const __SITE_URL__: string
interface ImportMetaEnv {
  readonly VITE_WHATSAPP_NUMBER?: string
  readonly VITE_ORDER_WEBHOOK?: string
}
