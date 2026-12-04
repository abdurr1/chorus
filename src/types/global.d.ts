export {}

declare global {
  interface Window {
    chorus?: {
      isDesktop: boolean
      platform: string
      /** Registers global shortcuts; resolves to an unsubscribe function. */
      onHotkey?: (handler: (key: string) => void) => () => void
    }
  }
}
