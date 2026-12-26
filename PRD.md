# Lifafa: Product Plan (PRD)

> **Drop real money in any group chat. Nobody can trace it to your wallet.**

| | |
|---|---|
| Hackathon | BNB Privacy Hackathon (HackQuest), track: **Shielded Labs × NoirWallet, Bringing ZEC to BNB Chain** |
| Deadline | 15 Jan 2027, 23:59 UTC = **16 Jan, 5:29 am IST**. Our own deadline: **14 Jan** |
| Network order | BNB testnet first, mainnet later. The swap is the one exception (see section 6) |
| Status | Nothing built yet |

---

## 1. What we are building

A lifafa is a money envelope, the kind you give at birthdays and weddings. This is that, for a group chat.

1. The sender chooses an amount and a number of people, for example **$25 for 25 people**.
2. The sender pays with private ZEC from Noir Wallet.
3. The ZEC becomes USDT and lands inside the envelope on BNB Chain.
4. The sender shares one link in Telegram, WhatsApp or X.
5. The first 25 people open it, paste a BNB address, and get $1 each. No wallet connection, no gas.
6. After it expires, leftover USDT goes back to the sender as ZEC.
7. Every payment has a link to a public explorer, saved in the user's history, called **Your letters**.

### Why it is different from the rivals

| Rival | What it does | What Lifafa adds |
|---|---|---|
| Payhatch | Pays a fixed list of addresses you already have | You need no addresses. Strangers claim from one link |
| Benchdrop | One secret link, one receiver | One link, many receivers, and leftovers returned |
| Red-packet demos (VeilPay BNB, AnomaEnvelope) | No real payments shown | Real money claimed by real people |

### Not in version 1
Accounts and passwords, mobile app, tokens other than USDT, chains other than BNB Chain, NFTs, AI features. **If it is not in this file, do not build it.**

---

## 2. Words to know

| Word | Simple meaning |
|---|---|
| ZEC, shielded | A coin that can be sent without showing who paid |
| USDT | A coin worth about $1 |
| Noir Wallet | Chrome wallet that sends the ZEC |
| NEAR Intents / 1Click | The money changer. Turns ZEC into USDT |
| Smart contract | The program on BNB Chain that holds the USDT and gives out shares |
| Relayer | Our server wallet. It pays the gas so claimers pay nothing |
| Gate | Our server key that says "this person may claim once" |
| tBNB | Free test money for gas on BNB testnet |

---

## 3. Design: the UI does the talking

**The rule:** the envelope is the interface. It is not a picture next to a form. Folding it means creating. Opening it means claiming. Tearing it means it is finished. If the text were removed, a person should still understand what happened.

### 3.1 Look: modern gift stationery, one theme per occasion

**`theme-reference.html` in this folder is the approved look. Open it in a browser first.** Match its look, patterns, fonts and theme switch, then improve the finish. Port its code to React; do not paste the whole page in.

It is Western gift stationery: textured paper, patterned linings, ribbon bows, wax seals and bold retro wallpaper. It is **not** a traditional red-and-gold Indian shagun envelope. No rupee coins and no Hindi lettering.

| Theme | Wallpaper | Envelope and flap | Closed with | Lining | Display font |
|---|---|---|---|---|---|
| Birthday | Soft white satin | White textured paper, diagonal flap | Sheer pink bow | Pink hearts | Pinyon Script |
| Valentine | Red hearts on cream linen | Blush pink, pointed flap | Red heart wax seal | Red with pink hearts | Playfair Display 700 |
| Christmas | Green and cream wavy stripes | Cherry red, round flap | Cream and gold bow | Red and cream waves | Berkshire Swash |
| Halloween | Orange and aubergine swirls | Purple, bat-wing flap | Orange moon wax seal | Orange and dark checks | Grenze Gotisch 600 |
| Wedding | Deep green lattice with pink lotus | Pink stripes, sage scalloped flap | Gold heart wax seal | Pink stripes | Italiana |
| Party | Warped red and pink checks | Butter yellow, square flap | White daisy sticker | Yellow swirls | Bagel Fat One |
| Just because | Yellow swirls | Cream, pointed flap | Orange daisy sticker | Green and cream waves | Shrikhand |

Exact colours are in the `T` array in the reference. Keep all themes as data in one file, so adding one means adding one entry. Lunar New Year (6 Feb 2027) is the first one to add later.

**Rules**
- The theme colours the **whole website**: wallpaper, bottom bar, buttons, text, history page, link preview image.
- An envelope keeps the theme its sender chose. Everyone who opens the link sees that theme.
- All patterns are drawn by our own code. Do not use the Pinterest images themselves in the app; they belong to other people.
- Text always sits on solid paper, never straight on a pattern. Contrast at least 4.5:1.

**Do not use:** purple-blue gradients, glass cards, neon crypto style, floating 3D coins, emoji as icons, or a grid of feature cards.

### 3.2 Theme switching on hover

This is a signature moment of the site. On hover, tap or keyboard focus of a small envelope:

1. After a 90 ms pause (so passing over does not flicker), the new wallpaper opens as a **growing circle** from that small envelope. 950 ms.
2. The big envelope **turns over** and comes back in the new paper. 240 ms out, 480 ms back.
3. The headline flips **letter by letter** into the new font. Fonts cannot blend, so the flip hides the change.
4. Bar, text and button colours blend over 800 ms, using CSS `@property`.
5. The last theme stays selected. Moving quickly across several must never leave a half-changed page.

The big envelope also leans slightly towards the mouse. On phones the small envelopes are a swipeable row, and a tap switches.

**Fonts:** Figtree for all interface text in every theme. Only the display font changes. Load the current theme's font first and the others after the page is ready. Show the new font only once it has loaded. Addresses use IBM Plex Mono, 13px and up.

### 3.3 The `<Lifafa />` component

This is the most important component. **Build it first, alone, on `/lab`, before any screen.**

```ts
type LifafaState =
  | 'flat'      // unfolded paper sheet
  | 'folding'   // four flaps fold in
  | 'open'      // flap up, empty
  | 'filled'    // note is inside
  | 'sealed'    // flap down, tied with a bow, wax seal or sticker
  | 'opening'   // closure comes off, flap lifts, letter rises
  | 'claimed'   // note fully out, amount shown
  | 'torn'      // everything claimed
  | 'scrapped'; // expired or cancelled, crumpled

interface LifafaProps {
  theme: ThemeId; // from lib/themes.ts
  state: LifafaState;
  amount?: string;
  message?: string;
  from?: string;
  size?: 'sm' | 'md' | 'hero';
  onStateComplete?: (s: LifafaState) => void;
}
```

Layers, back to front: back panel → inside lining → note → side flaps → bottom flap → top flap → closure (bow, wax seal or sticker). Every piece is an SVG or div in one `preserve-3d` scene.

### 3.4 Animations

| Moment | What happens | Time |
|---|---|---|
| **Fold** (create) | A flat paper sheet folds: left, right, bottom, each with a crease shadow | 1.4 s |
| **Fill** | A note with the amount slides in while the envelope dips slightly from the weight | 0.6 s |
| **Seal** | Letter slides in, flap folds down with `rotateX`, then the ribbon wraps across and the bow ties, or the wax seal presses in | 1.8 s |
| **Waiting for the swap** | The envelope travels along a ribbon through each step: ZEC sent → changing → USDT arrived | Real progress only |
| **Unfold** (claim) | Pull the bow or break the seal → flap lifts → letter rises → amount counts up → theme pieces fly out (petals, hearts, snow, tiny bats) | 2.2 s |
| **Torn** (all claimed) | The top edge tears off as a strip and drops | 0.9 s |
| **Scrap** (expired) | Envelope crumples into a paper ball. In the history it is shown flattened, with creases | 1.1 s |
| **Share** | Envelope tilts and slides off as if thrown into a chat | 0.7 s |

**Motion rules**
- Animate `transform` and `opacity` only. Aim for 60 fps on a mid-range Android phone.
- `overflow: hidden`, `filter` and `opacity` below 1 on a 3D parent flatten the scene. Put them on children.
- The flap must drop behind the note after it passes 90 degrees. Swap its `z-index` at the halfway point.
- Respect `prefers-reduced-motion`: use a simple fade and show the final state.
- An animation never delays the money. The claim request starts when the seal is opened, and the animation covers the wait.
- If a claim fails, the envelope closes again gently and shows why.
- Sound (paper, ribbon) is optional and **off** by default.

### 3.5 Screens

| Route | Purpose | Main thing on screen |
|---|---|---|
| `/` | Home | One sealed envelope. Tap it, it opens, and the note is the "Make a lifafa" button |
| `/new` | Create | The envelope updates live as you type. Steps: amount → people → design and message → pay |
| `/e/[slug]` | Claim | The sealed envelope, sender's nickname, message, "14 of 25 left" |
| `/e/[slug]/proof` | Public proof | Every public transaction for that envelope |
| `/letters` | Your letters, history | A tray of envelopes, each in its own theme |
| `/letters/[slug]` | One entry | Full receipt trail, share again, return leftovers |
| `/lab` | Development only | Every envelope state with controls |

**Details that make it feel real**
- Amount presets are **$5, $10, $25, $50**. $50 is the version 1 limit.
- The letter shows a short greeting in the theme font: "Trick or treat", "Drinks on me", "Be mine".
- The link preview image (Open Graph) shows the envelope on its theme wallpaper with the sender's message. This is what people see in Telegram, so it must look excellent.
- Empty history: an open envelope with a blank letter saying "No lifafas yet. Give the first one."

### 3.6 Your letters: history with scan links

The user must be able to see every payment and check it.

**Each receipt row:** what happened, amount, time, short hash, copy button, and **View on explorer**.

| Step | Link | Who sees it |
|---|---|---|
| 1. ZEC sent | `https://mainnet.zcashexplorer.app/transactions/{txid}` | **Sender only** |
| 2. Swap | `explorerUrl` values returned by 1Click, plus NEAR tx hashes | **Sender only** |
| 3. USDT arrived in the envelope | `https://bscscan.com/tx/{hash}` | Everyone |
| 4. Envelope created | BscScan tx, and `/address/{envelope}` | Everyone |
| 5. Each claim | BscScan tx | Everyone |
| 6. Leftovers returned | BscScan tx for everyone; ZEC tx for sender only | Mixed |

On testnet, use `https://testnet.bscscan.com`.

- **Why steps 1 and 2 are private:** publishing them next to the envelope makes it easier to study the sender. The sender can switch on "Show full proof" for one envelope. We use that for our demo so judges can check the whole path.
- **Never fake a link.** In testnet mode, the swap row reads "Simulated on testnet" and has no explorer link.
- History needs no login. Envelopes are stored in the browser and can be restored with the **keep link** (section 5.3).
- A claimer sees their own claim on the claim page and in their own history.

---

## 4. Tech stack

Versions checked on 23 Dec 2026.

| Part | Choice | Note |
|---|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript strict | |
| Runtime | **Node 22.18 or newer** | Prisma and Vitest need a recent Node 22 |
| Styling | Tailwind CSS 4 | Tokens in CSS `@theme` |
| Animation | `motion` (import from `motion/react`) | One library only. Do not add GSAP as well |
| Database | Neon Postgres + **Prisma 7** | **Pin `prisma@7 @prisma/client@7 @prisma/adapter-neon@7`.** `npm i prisma` now installs version 8 while the client is still 7, and they will not match |
| Chain | `viem` | No wagmi. Claimers never connect a wallet |
| Contracts | Solidity 0.8.28, OpenZeppelin 5.6, Hardhat 3 | `evmVersion: cancun` (OpenZeppelin's Clones uses `mcopy`) |
| Zcash wallet | `@rhea-finance/zcash-wallet-adapter` | The adapter the track encourages |
| Swap | 1Click REST API or `@defuse-protocol/one-click-sdk-typescript` | |
| Checks | `zod`, Cloudflare Turnstile, `grammy` for Telegram | |
| Tests | Vitest, Playwright, Hardhat tests | |
| Hosting | Vercel + Neon | |

```
/app            routes and API
/components     lifafa/  letters/  ui/
/contracts      Solidity, tests, deploy scripts (own package.json)
/lib            chain/  swap/  gate/  relayer/  db/
/prisma
/docs           DECISIONS.md  TESTLOG.md
PRD.md  CLAUDE.md  theme-reference.html
```

---

## 5. How it works

### 5.1 Contracts

**`LifafaFactory`** creates one small `LifafaEnvelope` per gift, at an address we can **know before it exists** (CREATE2 clone with immutable args).

Why this matters: the swap can send USDT straight to the envelope's address. No middle account ever holds the money.

```solidity
struct Terms {
    address token;        // USDT
    uint256 shareAmount;  // each person's share
    uint32  shares;       // number of people
    uint64  expiry;       // unix time
    address gate;         // server key that approves claimers
    address owner;        // throwaway key made in the sender's browser
}

interface ILifafaFactory {
    event EnvelopeCreated(address indexed envelope, bytes32 indexed salt);
    function predict(Terms calldata t, bytes32 salt) external view returns (address);
    function create(Terms calldata t, bytes32 salt) external returns (address);
}

interface ILifafaEnvelope {
    event Claimed(bytes32 indexed claimantHash, address indexed recipient, uint256 amount);
    event Returned(address indexed to, uint256 amount);
    function claim(bytes32 claimantHash, address recipient, uint256 deadline, bytes calldata gateSig) external;
    function returnLeftover(address to, uint256 deadline, bytes calldata ownerSig) external;
}
```

**Rules the contract must enforce, each with a test**
1. A `claimantHash` can claim once. A `recipient` can claim once.
2. Never more than `shares` claims.
3. No claims at or after `expiry`. No returns before `expiry`.
4. A claim needs a valid EIP-712 gate signature for this envelope, this chain, this recipient, and before `deadline`.
5. A return needs a valid EIP-712 owner signature. It sends the **whole** remaining balance, and it can be called again if more money arrives later.
6. A signature for one envelope must fail on another envelope.
7. Nobody has an admin key. We cannot pause, change or take the money.
8. If the envelope holds less than one share, the claim reverts with a clear error.
9. Use `SafeERC20` and a reentrancy guard. Reject the zero address and the envelope itself as recipient.

**Watch out:** real USDT on BNB Chain has **18 decimals**, not 6. Read decimals from the token.

### 5.2 Creating an envelope

1. The browser makes a random `owner` key and `salt`.
2. The server fills in the gate address, and the app predicts the envelope address. The browser recalculates it and refuses to continue if it does not match.
3. The user saves the keep link (5.3). **This happens before paying.**
4. Swap quote: `swapType: EXACT_OUTPUT`, ZEC to BSC USDT, `recipient` = envelope address.
5. Noir Wallet sends ZEC to the quote's deposit address.
6. The server checks swap status until it succeeds, then calls `create()` and confirms the USDT balance.
7. The envelope seals and the share link appears.

### 5.3 The two links

| Link | Contains | Who gets it |
|---|---|---|
| **Share link** `/e/{slug}` | Nothing secret | The group |
| **Keep link** `/letters/{slug}#k={ownerKey}` | The key that returns leftovers | Sender only |

The key sits after `#`, so browsers do not send it to our server. Never log it, store it in the database, or send it to analytics. **If the sender loses it and clears the browser, leftovers are stuck.** Say this clearly and offer copy and download.

### 5.4 Claiming

1. The person opens the link and sees the sealed envelope.
2. They paste a BNB address. Validate the checksum. The check runs quietly (Turnstile, plus Telegram once Module 8 is ready).
3. **They open the seal. This sends the claim.** It stays locked until the address is valid.
4. The server reserves a slot in a database transaction, signs the gate approval, and the relayer sends `claim()`.
5. The server waits for the receipt, saves it, and the note rises with a BscScan link.

`claimantHash = keccak256(envelope, HMAC(SERVER_SECRET, claimantId))`, so nobody can match a claim to a Telegram account by looking at the chain. Until Module 8, `claimantId` is a random ID in a cookie. That is easy to cheat, so do not run a real giveaway before Module 8 works.

If a relayer transaction fails, free the reserved slot. If the result is unknown, check the chain first and never send it again blindly.

### 5.5 Returning leftovers

1. After expiry, the sender opens the keep link and enters a ZEC address.
2. The app gets a quote from BSC USDT to ZEC and receives a BNB Chain deposit address. Set the quote's `refundTo` to the envelope address, so a failed swap goes back into the envelope and can be tried again.
3. The browser signs `returnLeftover(depositAddress)` and the relayer sends it.
4. If the leftover is too small to swap, offer to send it as USDT to a BNB address. Warn that this is public.

### 5.6 Database

```prisma
model Envelope {
  id           String   @id @default(cuid())
  slug         String   @unique
  chainId      Int
  address      String   @unique
  ownerAddress String              // public address only, never the key
  salt         String
  shareAmount  String              // base units, as text
  shares       Int
  expiry       DateTime
  design       String
  fromName     String?
  message      String?
  status       EnvelopeStatus @default(DRAFT)
  showProof    Boolean  @default(false)
  createdAt    DateTime @default(now())
  claims       Claim[]
  swaps        Swap[]
  receipts     Receipt[]
}
enum EnvelopeStatus { DRAFT AWAITING_ZEC SWAPPING READY EMPTY EXPIRED RETURNED FAILED }

model Claim {
  id           String  @id @default(cuid())
  envelopeId   String
  envelope     Envelope @relation(fields: [envelopeId], references: [id])
  claimantHash String
  recipient    String
  status       ClaimStatus @default(RESERVED)
  txHash       String? @unique
  createdAt    DateTime @default(now())
  @@unique([envelopeId, claimantHash])
  @@unique([envelopeId, recipient])
}
enum ClaimStatus { RESERVED SENT CONFIRMED FAILED }

model Swap {
  id             String @id @default(cuid())
  envelopeId     String
  envelope       Envelope @relation(fields: [envelopeId], references: [id])
  direction      String              // IN or OUT
  depositAddress String @unique
  quote          Json                // keep the signed quote for disputes
  status         String
  simulated      Boolean @default(false)
  updatedAt      DateTime @updatedAt
}

model Receipt {
  id         String  @id @default(cuid())
  envelopeId String
  envelope   Envelope @relation(fields: [envelopeId], references: [id])
  kind       String               // ZEC_IN SWAP FUND CREATE CLAIM RETURN ZEC_OUT
  chain      String               // zcash near bsc bsc-testnet
  txHash     String
  explorerUrl String
  isPublic   Boolean
  amount     String?
  createdAt  DateTime @default(now())
  @@unique([chain, txHash, kind])
}
```

The chain is the truth and the database is a copy. If they disagree, trust the chain. Do not save the sender's Zcash address, IP addresses or raw Telegram IDs.

---

## 6. What works on testnet and what does not

| Part | Testnet | How |
|---|---|---|
| Contracts, claims, expiry, bot checks | Yes | BNB testnet (chain 97) with our own `MockUSDT`, 18 decimals |
| Noir Wallet | Yes | Testnet Mode is in the wallet's Developer Settings. The app cannot switch it |
| ZEC to USDT swap | **No** | NEAR Intents has no testnet |

Put the swap behind one interface with two versions:

```ts
interface SwapProvider {
  quote(input: QuoteInput): Promise<Quote>;
  status(depositAddress: string): Promise<SwapStatus>;
}
// SimulatedSwap: testnet. Mints MockUSDT to the envelope. Always labelled "Simulated".
// OneClickSwap:  mainnet. Real money.
```

`NEXT_PUBLIC_NETWORK=testnet | mainnet` selects everything. **The app must refuse to start if a mainnet setting and a testnet setting are mixed.** Show a visible "Testnet, not real money" ribbon on testnet.

**Swap facts, checked 23 Dec 2026**
- ZEC: `nep141:zec.omft.near`, 8 decimals
- USDT on BSC: `nep141:bnb-0x55d398326f99059ff775485246999027b3197955.omdep.near`, 18 decimals. Ignore the entry marked DEPRECATED.
- Fetch `/v0/tokens` at start-up and compare. Stop if they have changed.
- No API key is needed to start, but without one each swap costs an extra 0.25%. Get a key at partners.near-intents.org.
- No dollar minimum is listed for ZEC or BNB Chain, but the bridge can still reject small amounts with "Amount is too low for bridge, try at least". Show that amount to the user.
- `dry: true` gives a free price preview with no commitment.
- A `confidentiality` setting (`basic` or `advanced`) exists. It may be invite-only. Try it in Module 5, and do not depend on it.

---

## 7. Modules, in order

Finish one, test it, commit it, then start the next. **The envelope comes first because the UI is what wins. The real swap comes early because it is the biggest risk.**

| # | Module | Dates | Done when |
|---|---|---|---|
| 0 | **Setup** | 24 Dec | App runs, database connects, deployed on Vercel, `scripts/dry-quote.ts` prints a real price for $2, $10 and $25 |
| 1 | **The envelope** | 24–27 Dec | `/lab` shows all 9 states in all 7 themes, the hover theme switch matches `theme-reference.html`, smooth on a phone, reduced motion works |
| 2 | **Contracts** | 27–28 Dec | All 9 rules tested, deployed and verified on BNB testnet |
| 3 | **Create flow** | 29–30 Dec | On testnet, a user makes an envelope and gets a share link and a keep link |
| 4 | **Claim flow** | 31 Dec–1 Jan | Five phones claim from one link. A second try is refused nicely |
| 5 | **Real swap test** | **by 2 Jan** | One real $1–$2 swap from Noir Wallet reaches a mainnet envelope. **Go or no-go point** |
| 6 | **Your letters (history)** | 3–4 Jan | Every step shows a working explorer link. The keep link restores an envelope in a new browser |
| 7 | **Leftovers** | 5–6 Jan | An expired envelope returns real USDT as ZEC |
| 8 | **Telegram and bot protection** | 7–8 Jan | One Telegram account gets one share. `/lifafa` posts the envelope in a group |
| 9 | **Mainnet and giveaway** | 9–11 Jan | A small real giveaway, claimed by people outside the team |
| 10 | **Submission** | 12–14 Jan | Video, X post, README, transaction list, submitted |

**If we run late, cut in this order:** sound → crumple animation (use a fade) → Telegram bot command (keep the account check) → envelope lean.
**Never cut:** the envelope animation, the hover theme switch, real mainnet claims, explorer links, leftover return.

### If the real swap fails on 2 Jan
1. Try a larger amount ($5), then a different `slippageTolerance`.
2. Try the wallet adapter's own aggregation route (`/aggregation`, RHEA API).
3. Ask in the NEAR Intents Telegram and the hackathon group the same day. Include the deposit address and correlation ID.

---

## 8. Risks, and what we say honestly

| Risk | What we do |
|---|---|
| Bots take every share | Turnstile, one claim per Telegram account, one per address, rate limits. A person with many accounts can still cheat. We say so |
| Our gate key is stolen | The thief could approve claims to themselves. Small limits, a separate key per network, stored only on the server |
| Relayer runs out of BNB | Alert at a low balance. Claims pause with a clear message, and the money stays safe |
| Swap is slow or fails | Show real status. ZEC refunds go to the sender's address |
| Sender loses the keep link | Leftovers are stuck. Warned before paying |
| Contracts are not audited | Maximum **$50 per envelope** on mainnet. "Unaudited beta" shown in the app |

**Privacy, stated truthfully in the app:**
- Hidden: which wallet paid. Shielded ZEC does not show the sender.
- **Not hidden:** the envelope, its amount, claimers' addresses and times. The ZEC deposit and the USDT payout are both public and can often be matched by amount and time. The swap service sees both sides.
- Never write "untraceable", "100% anonymous" or "unlinkable".

---

## 9. Security rules
- Private keys only in server environment variables. Different keys for testnet and mainnet. Never commit `.env`.
- Three separate keys: deployer, relayer, gate.
- The claim page never asks for a wallet connection, a signature, an approval or a seed phrase. Say this on the page, because fake red packets are a known scam.
- Escape the sender's name and message. No links allowed inside messages.
- Validate every API input with `zod`. Rate-limit create and claim.
- Relayer transactions go through a queue so two claims never use the same nonce.
- Running the same status check twice must never pay twice.

---

## 10. Environment variables

```
NEXT_PUBLIC_NETWORK=testnet
NEXT_PUBLIC_APP_URL=
DATABASE_URL=              # Neon pooled connection, for the app
DIRECT_URL=                # Neon direct connection, for migrations
BSC_RPC_URL=
FACTORY_ADDRESS=
USDT_ADDRESS=              # MockUSDT on testnet
DEPLOYER_PRIVATE_KEY=
RELAYER_PRIVATE_KEY=
GATE_PRIVATE_KEY=
CLAIMANT_HMAC_SECRET=
ONECLICK_API_KEY=          # optional at first
TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=
TELEGRAM_BOT_TOKEN=        # Module 8
ETHERSCAN_API_KEY=         # contract verification
```

---

## 11. Resources: where to look when stuck

**Rule: open the official doc before guessing.** These libraries changed a lot this year, so old examples are often wrong. The README inside `node_modules` always matches the installed version.

### Swap
| Problem | Look here |
|---|---|
| How the API works | https://docs.near-intents.org/integration/distribution-channels/1click-api/about-1click-api.md |
| First request | https://docs.near-intents.org/integration/distribution-channels/1click-api/quickstart/making-a-request.md |
| Every quote field | https://docs.near-intents.org/api-reference/oneclick/request-a-swap-quote |
| Status values and tx hashes | https://docs.near-intents.org/api-reference/oneclick/check-swap-execution-status.md |
| Tell them the deposit was sent | https://docs.near-intents.org/api-reference/oneclick/submit-deposit-transaction-hash.md |
| "Amount too low" | https://docs.near-intents.org/resources/swap-limits.md |
| API key and fees | https://docs.near-intents.org/integration/distribution-channels/1click-api/authentication.md |
| Confidential option | https://docs.near-intents.org/integration/distribution-channels/1click-api/quickstart/confidential-swaps.md |
| Full index for AI tools | https://docs.near-intents.org/llms.txt |
| TypeScript SDK | https://github.com/defuse-protocol/one-click-sdk-typescript |

### Noir Wallet and Zcash
| Problem | Look here |
|---|---|
| Connect and send | `node_modules/@rhea-finance/zcash-wallet-adapter/README.md` |
| Adapter source | https://github.com/NoirWallet/zcash-wallet-adapter |
| Wallet SDK and Testnet Mode | https://github.com/NoirWallet/noir-wallet (the older `noir-wallet-sdk` repo is archived) |
| Provider methods and responses | https://docs.zknoir.com/developers/provider-api |
| Install the wallet | https://chromewebstore.google.com/detail/noir-wallet/mfoghjbpfanobmnoemoepenjjcmfpmdn |
| Zcash explorers | https://zechub.wiki/using-zcash/blockchain-explorers |

Send ZEC like this. Amounts are decimal **strings**, never numbers:

```ts
const txid = await noir.signAndSendTransaction({
  to: quote.depositAddress,
  amount: quote.amountInFormatted,
  fundingSource: 'shielded',
});
```

### BNB Chain and contracts
| Problem | Look here |
|---|---|
| Test money (tBNB) | https://www.bnbchain.org/en/testnet-faucet (may ask for a little real BNB). Others: https://faucet.quicknode.com/bnb/testnet and https://thirdweb.com/binance-testnet |
| Testnet RPC | `https://data-seed-prebsc-1-s1.bnbchain.org:8545`, chain 97 |
| Predictable addresses | https://docs.openzeppelin.com/contracts/5.x/api/proxy#Clones |
| Signatures (EIP-712) | https://docs.openzeppelin.com/contracts/5.x/api/utils/cryptography |
| Hardhat 3 | https://hardhat.org/docs |
| viem | https://viem.sh |

### Database and app
| Problem | Look here |
|---|---|
| Prisma 7 with Neon | https://neon.com/docs/guides/prisma |
| Migrations use the wrong connection | https://neon.com/docs/guides/prisma-migrate. From 7.10, `prisma7.config.ts` wins if both config files exist |
| Next.js | https://nextjs.org/docs |
| Link preview images | https://nextjs.org/docs/app/api-reference/file-conventions/metadata/opengraph-image |
| Turnstile | https://developers.cloudflare.com/turnstile/ |
| Telegram bot | https://grammy.dev |

### Envelope design and animation
| Problem | Look here |
|---|---|
| 3D looks flat or broken | https://motion.dev/docs/3d-transforms |
| Folding paper in React | https://joshwcomeau.com/react/folding-the-dom/ |
| Flap open and close example | https://codepen.io/MrBlank/pen/JjXxovL |
| Approved look and working code | `theme-reference.html` in this folder |
| Growing circle reveal | https://developer.mozilla.org/en-US/docs/Web/CSS/clip-path |
| Colours that blend | https://developer.mozilla.org/en-US/docs/Web/CSS/@property |

Use the CodePen for the idea only. Write our own code.

### If still stuck
1. Read the full error and find the exact line.
2. Make the smallest script that shows the problem.
3. Check the installed version against the doc version.
4. After **3 failed tries**, stop. Write what was tried in `docs/DECISIONS.md` and ask Anushree.

---

## 12. Submission checklist
- [ ] Public code with a README and setup steps
- [ ] Live website
- [ ] Video pitch. Open on a group chat with strangers claiming live, not on a technical diagram
- [ ] X post
- [ ] Transaction list: ZEC in, swap, envelope funded, at least 5 outside claims, leftover returned
- [ ] "What is private and what is not" page
- [ ] Contracts verified on BscScan
- [ ] Gallery checked again for new red-packet projects
- [ ] Project submitted under **Shielded Labs × NoirWallet**
