import { requireOptionalNativeModule } from 'expo-modules-core'

export interface WalletApp {
  icon: string
  id: string
  name: string
}

const native = requireOptionalNativeModule<{
  list(): WalletApp[]
  pin(id: string | null): void
}>('TiptagWallets')

// The apps on this phone that answer wallet requests.
export function listWalletApps() {
  return native?.list() ?? []
}

// Every wallet request after this goes to that app, with no Android chooser. null goes back to the chooser.
export function pinWalletApp(id: string | null) {
  native?.pin(id)
}
