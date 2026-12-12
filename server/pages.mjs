// Tip Tag's public pages: the app's home, its terms of use and its privacy policy.
// Links are relative so the pages work both at /tiptag/ behind nginx and at / in development.

const CONTACT = 'ringssol@proton.me'
const REPO = 'https://github.com/RingsSolana/tiptag'
const UPDATED = '12 December 2026'

const footer = `<p class="links"><a href="./">Tip Tag</a> <a href="terms">Terms of use</a> <a href="privacy">Privacy policy</a>
<a href="${REPO}">Source code</a></p>`

export function homeBody(apkUrl) {
  return `<div class="label">Tip Tag</div>
<h1>A tip jar for Solana</h1>
<p>Make a tag with a name, a currency and up to three suggested amounts, then show its QR code or share its link.
Anyone can tip it from their Mobile Wallet Adapter wallet, in any token they hold, priced live by CoinGecko. Each tag
has its own private address, so tippers never see your wallet. Move tips into your private balance, tip others
privately, or cash out to your wallet whenever you like.</p>
${apkUrl ? `<a class="open" href="${apkUrl}">Get the Android app</a>` : ''}
<p class="small">For the Seeker and any Android phone with a Mobile Wallet Adapter wallet. Open source under the
Apache License 2.0. Questions: <a href="mailto:${CONTACT}">${CONTACT}</a></p>
<p class="links"><a href="terms">Terms of use</a> <a href="privacy">Privacy policy</a> <a href="${REPO}">Source code</a></p>`
}

export const termsBody = `<div class="label">Tip Tag</div>
<h1>Terms of use</h1>
<p class="date">Last updated: ${UPDATED}</p>
<p>These terms cover your use of Tip Tag. They are written to be read: short clauses, plain words.</p>

<h2>About these terms</h2>
<ol>
<li>These terms govern your use of Tip Tag, a tip jar app for Solana made by Rings (rings.run), and of the Tip Tag
server at rings.run/tiptag that the app and tip links use.</li>
<li>By installing or using Tip Tag, you agree to these terms. If you don't agree, don't use it.</li>
<li>How Tip Tag handles your data is set out in the <a href="privacy">Tip Tag privacy policy</a>.</li>
<li>Tip Tag's private balance runs on Solana Privacy Rings, built and operated by Helius under its own terms. Prices
come from CoinGecko. Rings is independent and not affiliated with Helius, CoinGecko or Solana Mobile.</li>
<li>Tip Tag's code is open source under the Apache License 2.0, at <a href="${REPO}">${REPO.slice(8)}</a>. These terms
cover the app as Rings publishes it and the Tip Tag server.</li>
</ol>

<h2>Who can use Tip Tag</h2>
<ol>
<li>You must be of legal age where you live and able to enter a binding agreement.</li>
<li>You may not use Tip Tag from a place, or on behalf of a person, that sanctions or local law prohibit.</li>
</ol>

<h2>Your wallet and your keys</h2>
<ol>
<li>Tip Tag is self-custodial. It connects to a wallet app you choose through Mobile Wallet Adapter and never sees your
wallet's recovery phrase or keys.</li>
<li>Unlocking your tags signs a message with your wallet, not a transaction. Tip Tag makes the keys of your tags and of
your private balance from that signature and keeps them on your phone. Rings never has them.</li>
<li>Anyone who controls your wallet can make the same keys. If you lose your wallet, Rings can't restore your tags or
your funds.</li>
<li>If you reinstall Tip Tag and unlock it with the same wallet, the tags you make again get their old addresses back,
with their tips.</li>
<li>You're responsible for your phone, your wallet and everything you approve.</li>
</ol>

<h2>Tips</h2>
<ol>
<li>A tip is a payment from the tipper to the tag's owner. Rings isn't a party to it, never holds it, and can't refund
it.</li>
<li>You approve every tip: in your wallet, or in Tip Tag when you tip from your private balance. Transactions on Solana
are final. Rings can't stop, change or reverse one.</li>
<li>Amounts in dollars, euros or other currencies are converted with CoinGecko's prices at the time. Prices can be
wrong or late. They are information, not advice.</li>
<li>When a tag's fee balance runs low, a tip also sends it up to 0.004 SOL, so its owner can move the tips later. The tip
screen shows this before you pay. It goes to the tag, not to Rings.</li>
<li>Tip Tag doesn't give investment, legal or tax advice. You're responsible for taxes and reporting that apply to tips
you send or receive.</li>
</ol>

<h2>Private balance</h2>
<ol>
<li>Private transfers hide their amounts and tokens, but moving coins into or out of a private balance is public, as
the privacy policy explains.</li>
<li>Cashing out sends your private balance to the connected wallet. That transfer is public.</li>
<li>Solana Privacy Rings is new software, run by Helius. It can be slow, change or stop.</li>
</ol>

<h2>Fees</h2>
<ol>
<li>Tip Tag charges no fees.</li>
<li>Network fees, including those of private actions, are not paid to Rings.</li>
</ol>

<h2>What you may not do</h2>
<ol>
<li>Use Tip Tag to evade sanctions or any law, or to move funds you know or suspect come from crime.</li>
<li>Interfere with the Tip Tag server, or use it for anything but Tip Tag.</li>
</ol>

<h2>Risks and liability</h2>
<ol>
<li>Crypto assets are volatile and can lose all their value. Software, networks and third-party services can fail, be
attacked or go offline.</li>
<li>Tip Tag is provided as is and as available, without warranties. To the extent the law allows, Rings isn't liable for
losses from the Solana network, Solana Privacy Rings, Helius, CoinGecko, your wallet app, your phone or your keys.</li>
<li>Nothing in these terms limits liability that can't be limited by law.</li>
</ol>

<h2>Changes and ending</h2>
<ol>
<li>We may update Tip Tag and these terms. Changes are published on this page, and the date at the top shows what
applies.</li>
<li>You can stop using Tip Tag at any time by uninstalling it. Your funds stay on the Solana network, under keys your
wallet can make again.</li>
<li>Rings may change or stop the Tip Tag server. Tip Tag can't send tips or show prices while it is down.</li>
</ol>

<h2>Contact</h2>
<p>Questions about these terms: <a href="mailto:${CONTACT}">${CONTACT}</a></p>
${footer}`

export const privacyBody = `<div class="label">Tip Tag</div>
<h1>Privacy policy</h1>
<p class="date">Last updated: ${UPDATED}</p>
<p>Tip Tag is a tip jar app for Solana, made by Rings (rings.run). This policy says what the app does with your data,
who receives it, and why.</p>

<h2>What stays on your phone</h2>
<ul>
<li>The keys of your tags and of your private balance. They are made from a message your wallet signs, kept in the
phone's secure storage, encrypted by Android Keystore, and they never leave the phone.</li>
<li>Your tags: their names, currencies and suggested amounts, in storage only the app can read.</li>
<li>What the app last read of your private balance and of each tag (the notes they hold and their history), so
it can show them at once and only fetch what changed. It is encrypted with a key made from that balance's own
keys, in storage only the app can read.</li>
<li>The wallet you connected (its address and the authorization your wallet app gave Tip Tag) and your network
setting.</li>
<li>The camera is used only to read QR codes. No picture is kept or sent.</li>
</ul>
<p>Settings &gt; Tag keys &gt; Forget keys removes the keys and that saved history. Uninstalling the app removes
all of the above.</p>

<h2>What is sent, to whom, and why</h2>
<p>The app sends only what each feature needs.</p>
<ul>
<li><strong>The Tip Tag server (rings.run/tiptag)</strong>, run by Rings. It holds the API keys, so the app doesn't,
and passes these requests on:
<ul>
<li>to Helius: Solana network requests, with your wallet's and your tags' addresses, to show balances and tips, and
the transactions you approve, to send them;</li>
<li>to Helius: what your private balance needs, its indexer lookups and its proofs. A proof's inputs are encrypted so
that only Helius' attested prover can read them;</li>
<li>to CoinGecko: the tokens and currency a tip screen prices, and your connected wallet's address, to list the tokens
you hold and their value. CoinGecko sees the Tip Tag server, not you;</li>
<li>on devnet, a faucet request with your wallet's address.</li>
</ul></li>
<li><strong>Helius' prover policy</strong> (d3gbdb0egjwcw9.cloudfront.net), downloaded straight from your phone, so it
can check the prover before sending it anything.</li>
<li><strong>Solana's public network service</strong> (api.mainnet-beta.solana.com), straight from your phone: your
connected wallet's address, to show its .skr name.</li>
<li><strong>Your wallet app</strong>: Tip Tag's name and address when it connects, and the messages and transactions
you approve. Your wallet app's own policy covers what it does with them.</li>
<li><strong>The Solana network</strong>: everything sent to it is public, as on any blockchain. A tip from a wallet
shows that wallet, the tag's address, the token and the amount. Moving coins into or out of a private balance shows the
coin, the amount and the wallet. Private transfers, private tips and moving tips into your private balance hide their
amounts and tokens, but they carry the receiving account's key: anyone can count the tips a tag got, and your top-ups
and cash-outs tie your private balance to your wallet.</li>
<li><strong>People you share a tag with</strong>: its QR code and link carry the tag's private address, name, currency,
suggested amounts and network. Anyone who has the link can see them.</li>
</ul>
<p>Every service you reach sees your phone's IP address, as any website does.</p>
<p>Tip Tag has no accounts, no analytics, no tracking and no advertising. Your data is not sold, and it is not used for
anything but the features above.</p>

<h2>What Rings keeps on its servers</h2>
<ul>
<li>The web server's request logs, with no IP address and no link details: time, page and status, kept 14 days. For a
balance lookup, the page includes the wallet's address.</li>
<li>The Tip Tag server's error log: for requests that fail, the time, status, page and Solana method, with addresses
removed.</li>
<li>In memory only: your IP address for a minute or two, to stop abuse; CoinGecko's answers, including wallet balances,
for about five minutes; on devnet, a faucet request's wallet address and IP address for an hour.</li>
</ul>

<h2>Contact</h2>
<p><a href="mailto:${CONTACT}">${CONTACT}</a></p>
<p>Changes to this policy are published on this page, with the date above.</p>
${footer}`
