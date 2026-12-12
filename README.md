# Tip Tag

A tip jar for Solana. Make a tag, put its QR code on your counter or share its link, and people tip you with whatever
token they hold. CoinGecko prices every token, wallets connect through the Mobile Wallet Adapter, and tips collect at a
private address instead of your public wallet.

<p>
  <img src="docs/tip.png" width="200" alt="The Tip tab">
  <img src="docs/tag.png" width="200" alt="A tag and its QR code">
  <img src="docs/pay.png" width="200" alt="Tipping a tag">
  <img src="docs/wallet.png" width="200" alt="Wallet and private balance">
</p>

**[Download the APK](../../releases/latest)** for Android. It runs on the Seeker and on any Android phone with a wallet
that speaks the Mobile Wallet Adapter (Seed Vault Wallet, Phantom, Solflare and others).

## What it does

- **Tags.** A tag is a tip jar with its own private address. Give it a name, a currency and up to three suggested
  amounts. Show its QR code or share its link. The link carries everything a payer needs, so a printed code keeps
  working without any server lookup.
- **Tipping.** Scan a code or open a link, pick an amount in the tag's currency and pay with any token in your wallet.
  CoinGecko turns €5 into the right amount of SOL, USDC, BONK or whatever else you hold. One approval in the wallet
  and the tip is on its way.
- **Private balance.** Tips wait on the tag until you move them into your private balance. From there you can tip
  someone else privately, or cash out to your wallet. Top it up from the wallet at any time.
- **Mainnet, with devnet for trying it out.** The app starts on mainnet. Switch to devnet in Settings to try
  everything with free test SOL from the built-in faucet.

## Try it

1. Install the APK and a Mobile Wallet Adapter wallet. On an emulator, Fake Wallet does the job:
   `npx solana-mobile@latest device install fakewallet`.
2. Open **Settings**, tap **Network** and pick **Devnet**, so no real money is involved.
3. Open **Wallet**, connect, and tap **Get devnet SOL** (0.5 SOL, once an hour). If the faucet is dry, copy your
   address from the Wallet tab and get devnet SOL at [faucet.solana.com](https://faucet.solana.com).
4. Open **My tags**, tap **Sign to unlock** (a message signature, not a transaction), then **New tag**.
5. On the tag, tap **Try it** to tip it from the same phone. With a second phone, scan its QR code from the **Tip** tab
   instead, or send it the link.
6. Pick an amount and a token, approve in the wallet. The tip appears on the tag a few seconds later.
7. Tap **Move to private balance** on the tag, then **Cash out** from the Wallet tab when you want the money back.

## How CoinGecko API is used

Every price in the app comes from the CoinGecko API. The app never holds the key: it calls the Tip Tag server, which
adds the key, allows only these paths and caches answers for 30 seconds (five minutes for token details).

| Endpoint                                                  | What Tip Tag does with it                                                                               |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `GET /onchain/simple/networks/solana/token_price/{mints}` | USD price of every token the payer can tip with, to turn the tag's amount into an exact token amount    |
| `GET /exchange_rates`                                     | The tag's currency against USD. Tags are priced in USD, EUR, GBP, CHF, JPY, INR, BRL or NGN             |
| `GET /onchain/wallets/{address}/balances`                 | On mainnet, the payer's tokens and their values, so the pay screen lists everything they could tip with |
| `GET /onchain/networks/solana/tokens/{mint}`              | Name, symbol, decimals and logo of the tokens the app lists                                             |

The code is in [src/features/prices](src/features/prices). Screens that show prices carry a "Prices by CoinGecko" link.

## How Solana Mobile is used

- **Mobile Wallet Adapter**, through [@wallet-ui/react-native-kit](https://wallet-ui.dev/). Connecting authorizes the
  app with the wallet. Tips and top-ups go to the wallet as sign-and-send requests, one approval each. On the Seeker
  that is Seed Vault Wallet, so the seed phrase stays in the Seed Vault.
- **One signed message instead of a new seed phrase.** Unlocking asks the wallet to sign a fixed message once. The app
  derives the keys of each tag and of the private balance from that signature (HKDF) and keeps them in the phone's
  secure storage. A reinstall loses only the tag names: tags made again get the same addresses, and their tips.
- **.skr domains.** The Wallet tab shows the connected wallet's .skr name when it has one
  ([@solana-mobile/skr-domain](https://www.npmjs.com/package/@solana-mobile/skr-domain)).
- **Native Android app.** Started from the Solana Mobile Expo Kit Wallet template (`npx solana-mobile create`); no web
  view.
  Tip links are Android App Links, so `https://rings.run/tiptag/pay?...` opens straight in the app when it's installed.

The private balance and the tags' private addresses use Helius's
[Solana Privacy Rings](https://www.npmjs.com/package/@heliuslabs/spr) pool.

## What stays private

- A tag is its own account, made from your signature. The tip screen shows the tag, never your wallet or what it holds.
- A tip paid from a wallet is a public deposit: anyone can see that this wallet sent this amount to this tag.
- A tip paid from the private balance hides the amount and the token. The paying account still shows, and it is tied to
  the wallets that topped it up.
- Moving tips into your private balance hides their amounts, but the move itself links the tag to your private balance.
  Cashing out links the private balance to the wallet that receives it.

So a tag keeps your wallet out of sight of the people who tip you; it is not a mixer. The app says the same next to each
button.

## Run it yourself

You need Node 22 or newer, the Android SDK with a JDK 17 or 21, and an Android device or emulator with a Mobile Wallet
Adapter wallet. Expo Go won't work: the wallet adapter needs a development build.

```bash
npm install
cp .env.example .env    # fill in COINGECKO_PRO_API_KEY and HELIUS_API_KEY
npm run server          # the Tip Tag server on localhost:8787
adb reverse tcp:8787 tcp:8787
npm run android         # builds and installs the development build, starts Metro
```

The server in [server/index.mjs](server/index.mjs) has no dependencies. It forwards a short list of Solana RPC methods
and the private pool's indexer and prover calls to Helius, the price calls to CoinGecko, runs the devnet faucet, and
serves the web page behind tip links for people who don't have the app yet.

Release builds read the server address from `.env.production` and are signed with the key named in
`~/Android/keys/tiptag-release.properties` (or the file `TIPTAG_RELEASE_KEYS` points to):

```bash
npx expo prebuild -p android
cd android && ./gradlew assembleRelease
```

Without that file, release builds fall back to the debug key.

## Code layout

- `src/app`: routes (expo-router). Tabs: Tip, My tags, Wallet, Settings.
- `src/features/tag`: making tags, their QR codes and links, moving tips out.
- `src/features/pay`: the tip screen, the scanner, building the deposit.
- `src/features/spr`: the private balance (sync, top-up, private transfers, cash-out).
- `src/features/prices`: CoinGecko calls and fiat conversion.
- `src/features/keys`: the unlock signature and key derivation.
- `server`: the Tip Tag server.

## License

Apache 2.0, see [LICENSE](LICENSE).
