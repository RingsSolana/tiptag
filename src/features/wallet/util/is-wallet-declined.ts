// Wallet apps say no in a few ways: closing before they connect, or refusing to sign.
const DECLINED =
  /ASSOCIATION_CANCELLED|AUTHORIZATION_FAILED|NOT_SIGNED|CancellationException|cancelled by user|declined/i

export function isWalletDeclined(error: unknown) {
  if (!error || typeof error !== 'object') {
    return false
  }
  const { code, message } = error as { code?: unknown; message?: unknown }

  return DECLINED.test(`${String(code ?? '')} ${String(message ?? '')}`)
}
