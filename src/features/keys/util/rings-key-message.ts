// Must match rings.run byte for byte, or the same wallet opens a different Rings balance.
export function ringsKeyMessage(wallet: string) {
  return [
    'Rings key v1',
    '',
    'Domain: rings.run',
    `Wallet: ${wallet}`,
    '',
    'Sign to unlock your Rings keys on this device.',
    'This signature stays in your browser and moves no funds.',
    'Never sign this message on any other site.',
  ].join('\n')
}
