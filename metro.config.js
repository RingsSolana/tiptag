const { getDefaultConfig } = require('expo/metro-config')
const { withUniwindConfig } = require('uniwind/metro') // make sure this import exists
const path = require('path')

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname)

// Apply uniwind modifications before exporting
const uniwindConfig = withUniwindConfig(config, {
  // relative path to your global.css file
  cssEntryFile: './src/global.css',
  // optional: path to typings
  dtsFile: './src/uniwind-types.d.ts',
})

// Cache transforms per project; the machine-wide Metro cache can serve stale transforms from other projects.
uniwindConfig.cacheStores = ({ FileStore }) => [
  new FileStore({ root: path.join(__dirname, 'node_modules', '.cache', 'metro') }),
]

// SPR's hasher is WASM, and its TEE code pulls in a few Node modules (only used on the dstack path).
const shims = {
  '@lightprotocol/hasher.rs': path.join(__dirname, 'shims', 'light-hasher.js'),
  'node-fetch': path.join(__dirname, 'shims', 'node-fetch.js'),
}
const aliases = {
  buffer: '@craftzdog/react-native-buffer',
  crypto: 'react-native-quick-crypto',
}
// Drop-ins that wrap the originals: faster codecs, and wallet sessions that stay with one wallet.
// They import the originals, so don't redirect their own imports.
const standIns = {
  '@noble/curves/ed25519.js': path.join(__dirname, 'shims', 'noble-ed25519.js'),
  '@solana/codecs-strings': path.join(__dirname, 'shims', 'solana-codecs-strings.js'),
  '@solana-mobile/mobile-wallet-adapter-protocol-kit': path.join(
    __dirname,
    'src',
    'features',
    'wallet',
    'data-access',
    'wallet-session.ts',
  ),
}
// poseidon-lite doesn't export its constants; the hasher shim needs them.
const poseidonTables = path.join(path.dirname(require.resolve('poseidon-lite')), 'constants')
const poseidonTable = /^poseidon-lite\/constants\/(\d+)$/

const resolveRequest = uniwindConfig.resolver.resolveRequest
uniwindConfig.resolver.resolveRequest = (context, moduleName, platform) => {
  if (shims[moduleName]) {
    return { filePath: shims[moduleName], type: 'sourceFile' }
  }
  const standIn = standIns[moduleName]
  if (standIn && context.originModulePath !== standIn) {
    return { filePath: standIn, type: 'sourceFile' }
  }
  const table = poseidonTable.exec(moduleName)
  if (table) {
    return { filePath: path.join(poseidonTables, `${table[1]}.js`), type: 'sourceFile' }
  }
  const name = aliases[moduleName] ?? moduleName
  return resolveRequest ? resolveRequest(context, name, platform) : context.resolveRequest(context, name, platform)
}

module.exports = uniwindConfig
