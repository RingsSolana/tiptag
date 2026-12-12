import { Buffer } from 'node:buffer'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'

import { homeBody, privacyBody, termsBody } from './pages.mjs'

const PORT = Number(process.env.PORT ?? 8787)
const HOST = process.env.HOST ?? '127.0.0.1'
const CG_KEY = process.env.COINGECKO_PRO_API_KEY
const HELIUS_KEY = process.env.HELIUS_API_KEY
if (!CG_KEY || !HELIUS_KEY) {
  console.error('set COINGECKO_PRO_API_KEY and HELIUS_API_KEY')
  process.exit(1)
}

const HELIUS = { mainnet: 'https://mainnet.helius-rpc.com', devnet: 'https://devnet.helius-rpc.com' }

// Where this server is reachable; tip links and the page's fallback point here.
const PUBLIC_URL = (process.env.PUBLIC_URL ?? 'https://rings.run/tiptag').replace(/\/+$/, '')
const APK_URL = process.env.TIPTAG_APK_URL ?? ''
// SHA-256 of the release signing certificate, for Android App Links. Comma-separated if there are several.
const CERT_SHA256 = process.env.ANDROID_CERT_SHA256 ?? ''
// The app's wallet identity points here for its icon.
const ICON = readFileSync(new URL('./icon.png', import.meta.url))

const RPC_METHODS = new Set([
  'getAccountInfo',
  'getBalance',
  'getBlockHeight',
  'getBlockTime',
  'getFeeForMessage',
  'getLatestBlockhash',
  'getMinimumBalanceForRentExemption',
  'getMultipleAccounts',
  'getProgramAccounts',
  'getSignaturesForAddress',
  'getSignatureStatuses',
  'getSlot',
  'getTokenAccountBalance',
  'getTokenAccountsByOwner',
  'getTransaction',
  'isBlockhashValid',
  'sendTransaction',
  'simulateTransaction',
])

// Paths the SPR client calls under /v1/spr: indexer reads, then the prover's.
const SPR_PATHS = [
  /^get(EncryptedUtxosByTags|InputMerkleProofs|MerkleProofs|NonInclusionProofs|UserRecords)$/,
  /^getShieldedTransactionsBy(Tags|Nullifiers|Signature)$/,
  /^prove\/[a-z0-9_]+(\/indexed|\/status)?$/,
  /^(attestation|health|proving-keys)$/,
]

const CG_PATHS = [
  /^exchange_rates$/,
  /^onchain\/simple\/networks\/solana\/token_price\/[1-9A-HJ-NP-Za-km-z,]+$/,
  /^onchain\/networks\/solana\/tokens\/[1-9A-HJ-NP-Za-km-z]+$/,
  /^onchain\/wallets\/[1-9A-HJ-NP-Za-km-z]+\/balances$/,
]

const cache = new Map()
const hits = new Map()
const airdrops = new Map()

// Expired cache entries, rate counters and faucet records are dropped, as the privacy page says.
setInterval(() => {
  const now = Date.now()
  for (const [key, hit] of cache) if (now - hit.at > 300_000) cache.delete(key)
  for (const [ip, bucket] of hits) if (now - bucket.since > 60_000) hits.delete(ip)
  for (const [who, at] of airdrops) if (now - at > 3600_000) airdrops.delete(who)
}, 30_000).unref()

// Logs keep no addresses or signatures.
const hideKeys = (text) => text.replace(/[1-9A-HJ-NP-Za-km-z]{32,}/g, '…')

function tooMany(ip) {
  const now = Date.now()
  const bucket = hits.get(ip)
  if (!bucket || now - bucket.since > 60_000) {
    hits.set(ip, { since: now, n: 1 })
    return false
  }
  return ++bucket.n > 600
}

async function body(req, limit = 4 << 20) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw Object.assign(new Error('body too large'), { status: 413 })
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

function send(res, status, data, type = 'application/json') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' })
  res.end(typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data))
}

// JSON-RPC bodies may be batches; every call in one must be allowed.
function allowed(raw, methods) {
  let parsed
  try {
    parsed = JSON.parse(raw.toString('utf8'))
  } catch {
    return false
  }
  const calls = Array.isArray(parsed) ? parsed : [parsed]
  return calls.length > 0 && calls.length <= 50 && calls.every((c) => c && methods.has(c.method))
}

// fetch already undid any compression, so those headers would lie.
const DROP = new Set(['connection', 'content-encoding', 'content-length', 'keep-alive', 'transfer-encoding'])

async function forward(res, url, init) {
  const upstream = await fetch(url, { ...init, signal: AbortSignal.timeout(60_000) })
  const data = Buffer.from(await upstream.arrayBuffer())
  if (res.rpcMethod && data.subarray(0, 120).includes('"error"')) {
    console.log(new Date().toISOString(), 'rpc error', res.rpcMethod, hideKeys(data.subarray(0, 300).toString('utf8')))
  }
  const headers = { 'cache-control': 'no-store' }
  for (const [name, value] of upstream.headers) if (!DROP.has(name)) headers[name] = value
  res.writeHead(upstream.status, headers)
  res.end(data)
}

// The prover's TEE session rides on Spr-Tee* headers; X-Sync/X-Async pick the delivery.
function sprHeaders(req) {
  const out = {}
  for (const [name, value] of Object.entries(req.headers)) {
    if (
      name === 'content-type' ||
      name === 'accept' ||
      name.startsWith('spr-tee') ||
      name === 'x-sync' ||
      name === 'x-async'
    ) {
      out[name] = value
    }
  }
  return out
}

async function coingecko(res, path, search) {
  if (!CG_PATHS.some((p) => p.test(path))) return send(res, 404, { error: 'not proxied' })
  const key = path + search
  const ttl = path.startsWith('onchain/networks') ? 300_000 : 30_000
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < ttl) return send(res, 200, hit.data)

  const upstream = await fetch(`https://pro-api.coingecko.com/api/v3/${path}${search}`, {
    headers: { 'x-cg-pro-api-key': CG_KEY, accept: 'application/json' },
    signal: AbortSignal.timeout(20_000),
  })
  const data = Buffer.from(await upstream.arrayBuffer())
  if (upstream.ok) {
    cache.set(key, { at: Date.now(), data })
    if (cache.size > 5000) cache.delete(cache.keys().next().value)
  }
  send(res, upstream.status, data)
}

const PAGE_CSS = `
:root { color-scheme: dark; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0a0a0a; color: #f3f1ec;
  font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
main { box-sizing: border-box; width: min(420px, calc(100% - 32px)); padding: 28px 24px; background: #111;
  border: 1px solid #222; border-radius: 24px; text-align: center; }
.label { color: #8e8a83; font-size: 12px; font-weight: 600; letter-spacing: 0.18em; text-transform: uppercase; }
h1 { margin: 8px 0 10px; font-size: 26px; line-height: 1.2; overflow-wrap: anywhere; }
p { margin: 0 0 20px; color: #a6a29b; }
.open { display: block; padding: 16px; border-radius: 999px; background: #e84125; color: #0e0e0e; font-weight: 600;
  text-decoration: none; }
.open:active { background: #b8341d; }
.small, .note { margin: 16px 0 0; font-size: 14px; color: #8e8a83; }
.small a { color: #ff5a3c; }
.note { display: none; color: #e3b341; }
.note:target { display: block; }
main a { color: #ff5a3c; }
.links { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 18px; margin: 24px 0 0; font-size: 14px; }
main.wide { width: min(720px, calc(100% - 32px)); margin: 32px 0; text-align: left; }
.wide h1 { margin-bottom: 4px; }
.wide h2 { margin: 28px 0 10px; font-size: 18px; }
.wide ol, .wide ul { margin: 0 0 16px; padding-left: 22px; color: #a6a29b; }
.wide li { margin: 0 0 10px; }
.wide li ul { margin: 10px 0 0; }
.wide strong { color: #f3f1ec; font-weight: 600; }
.date { font-size: 14px; color: #8e8a83; }
`

const escapeHtml = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

function sendPage(res, status, title, body, { wide = false, listed = false } = {}) {
  res.writeHead(status, {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'content-security-policy':
      "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    // The link carries the tag's private address; don't pass it on to wherever the visitor goes next.
    'referrer-policy': 'no-referrer',
  })
  res.end(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${listed ? '' : '<meta name="robots" content="noindex">\n'}<title>${escapeHtml(title)}</title>
<style>${PAGE_CSS}</style>
</head>
<body><main${wide ? ' class="wide"' : ''}>${body}</main></body>
</html>
`)
}

const SYMBOLS = { eur: '€', gbp: '£', usd: '$' }

// A tip link opened in a browser: the app isn't installed, or App Links aren't verified on this phone.
function payPage(res, url) {
  const q = url.searchParams
  const to = q.get('to') ?? ''
  if (!/^[1-9A-HJ-NP-Za-km-z]{100,160}$/.test(to)) {
    return sendPage(
      res,
      404,
      'Not a Tip Tag link',
      `<div class="label">Tip Tag</div><h1>Not a Tip Tag link</h1>
<p>This link is missing the tag's private address. Ask the owner for a fresh one.</p>`,
    )
  }

  const name = (q.get('name') || 'Tip jar').slice(0, 40)
  const cur = (q.get('cur') || 'usd').toLowerCase().slice(0, 3)
  const amounts = (q.get('amt') ?? '')
    .split(',')
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0)
    .slice(0, 4)
  const net = q.get('net') === 'mainnet' ? 'mainnet' : 'devnet'
  const query = new URLSearchParams({ to, name, cur, amt: amounts.join(','), net })
  const fallback = APK_URL || `${PUBLIC_URL}/pay?${query}#get`
  const intent = `intent://pay?${query}#Intent;scheme=tiptag;package=run.rings.tiptag;S.browser_fallback_url=${encodeURIComponent(fallback)};end`
  // No-break space before each dot, so a wrapped line never starts with one.
  const suggested = amounts
    .map((n) => (SYMBOLS[cur] ? `${SYMBOLS[cur]}${n}` : `${n}\u00a0${cur.toUpperCase()}`))
    .join('\u00a0· ')

  sendPage(
    res,
    200,
    `Tip ${name} · Tip Tag`,
    `<div class="label">Tip Tag</div>
<h1>Tip ${escapeHtml(name)}</h1>
<p>A private tip jar on Solana. Pay with any token in the Tip Tag app.${suggested ? ` Suggested: ${escapeHtml(suggested)}.` : ''}</p>
<a class="open" href="${escapeHtml(intent)}">Open in Tip Tag</a>
<p class="note" id="get">Tip Tag isn't on this phone yet. Install it, then open this link again.</p>
${APK_URL ? `<p class="small">No Tip Tag yet? <a href="${escapeHtml(APK_URL)}">Get the Android app</a></p>` : ''}
<p class="small">Tip Tag runs on Android. On a computer, open this link on your phone.</p>`,
  )
}

// Lets Android open https tip links straight in the app, for builds signed with our release key.
function assetLinks(res) {
  if (!CERT_SHA256) return send(res, 404, { error: 'not found' })
  send(res, 200, [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: 'run.rings.tiptag',
        sha256_cert_fingerprints: CERT_SHA256.split(','),
      },
    },
  ])
}

async function airdrop(res, raw, ip) {
  const { address } = JSON.parse(raw.toString('utf8') || '{}')
  if (typeof address !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address))
    return send(res, 400, { error: "That isn't a Solana address." })
  const last = Math.max(airdrops.get(address) ?? 0, airdrops.get(ip) ?? 0)
  if (Date.now() - last < 3600_000) return send(res, 429, { error: 'You already asked this hour. Try again later.' })
  airdrops.set(address, Date.now())
  airdrops.set(ip, Date.now())
  // Solana's public devnet RPC no longer airdrops; faucet.solana.com is the one fallback.
  const upstream = await fetch(`${HELIUS.devnet}/?api-key=${HELIUS_KEY}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'requestAirdrop', params: [address, 500_000_000] }),
    signal: AbortSignal.timeout(30_000),
  }).catch(() => null)
  const reply = await upstream?.json().catch(() => null)
  if (!reply?.result) {
    // A dry faucet shouldn't cost anyone their hour.
    airdrops.delete(address)
    airdrops.delete(ip)
    return send(res, 503, { error: 'The devnet faucet is dry right now. Try faucet.solana.com, or again later.' })
  }
  send(res, 200, reply)
}

createServer(async (req, res) => {
  const ip = (req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '').toString().split(',')[0].trim()
  res.on('finish', () => {
    if (res.statusCode >= 400)
      console.log(
        new Date().toISOString(),
        res.statusCode,
        req.method,
        hideKeys(req.url?.split('?')[0] ?? ''),
        res.rpcMethod ?? '',
      )
  })
  try {
    if (tooMany(ip)) return send(res, 429, { error: 'Too many requests. Try again in a minute.' })
    const url = new URL(req.url ?? '/', 'http://local')
    const [, kind, net, ...rest] = url.pathname.split('/')
    // Link checkers often send HEAD; Node leaves the body off by itself.
    const readOnly = req.method === 'GET' || req.method === 'HEAD'

    if (kind === 'health') return send(res, 200, 'ok', 'text/plain')

    if (kind === 'pay' && readOnly) return payPage(res, url)

    if (readOnly && net === undefined) {
      if (kind === '') return sendPage(res, 200, 'Tip Tag', homeBody(APK_URL && escapeHtml(APK_URL)), { listed: true })
      if (kind === 'terms') return sendPage(res, 200, 'Terms of use · Tip Tag', termsBody, { wide: true, listed: true })
      if (kind === 'privacy')
        return sendPage(res, 200, 'Privacy policy · Tip Tag', privacyBody, { wide: true, listed: true })
      if (kind === 'icon.png') {
        res.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' })
        return res.end(ICON)
      }
    }

    if (kind === '.well-known' && net === 'assetlinks.json' && readOnly) return assetLinks(res)

    if (kind === 'cg' && req.method === 'GET') {
      return await coingecko(res, url.pathname.slice('/cg/'.length), url.search)
    }

    if (kind === 'airdrop' && req.method === 'POST') return await airdrop(res, await body(req, 1024), ip)

    if (!(net in HELIUS)) return send(res, 404, { error: 'unknown network' })

    if (kind === 'rpc' && req.method === 'POST') {
      const raw = await body(req)
      res.rpcMethod = raw.toString('utf8').match(/"method"\s*:\s*"(\w+)"/)?.[1]
      if (!allowed(raw, RPC_METHODS)) return send(res, 403, { error: 'method not allowed' })
      return await forward(res, `${HELIUS[net]}/?api-key=${HELIUS_KEY}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: raw,
      })
    }

    if (kind === 'spr') {
      const path = rest.join('/')
      if (!SPR_PATHS.some((p) => p.test(path))) return send(res, 403, { error: 'path not allowed' })
      const params = new URLSearchParams(url.search)
      params.set('api-key', HELIUS_KEY)
      const target = `${HELIUS[net]}/v1/spr/${path}?${params}`
      if (req.method === 'GET') return await forward(res, target, { method: 'GET', headers: sprHeaders(req) })
      if (req.method !== 'POST') return send(res, 405, { error: 'method' })
      return await forward(res, target, { method: 'POST', headers: sprHeaders(req), body: await body(req) })
    }

    send(res, 404, { error: 'not found' })
  } catch (e) {
    if (!res.headersSent) send(res, e.status ?? 502, { error: e.status ? e.message : 'upstream failed' })
    else res.end()
  }
}).listen(PORT, HOST, () => console.log(`proxy on ${HOST}:${PORT}`))
