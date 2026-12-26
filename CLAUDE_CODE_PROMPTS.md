# Claude Code prompts for Lifafa

**How to use this**
1. Make an empty folder called `lifafa` and put `PRD.md` and `theme-reference.html` inside it.
2. Open Claude Code in that folder.
3. Paste **Prompt 1**. When it finishes, test the result yourself.
4. Then paste the prompt for the next module. **One module at a time.**
5. Start a fresh session (`/clear`) for each module. The files carry the memory.

---

## Prompt 1: start (Setup and the envelope)

```text
You are building Lifafa, a hackathon project. Read PRD.md fully before doing anything. It is the source of truth. Then open theme-reference.html in a browser: hover every theme, seal and open the envelope, and read its code. That is the approved look.

In one line: a sender puts money in a digital envelope using private ZEC, shares one link in a group chat, and many people each claim USDT on BNB Chain without connecting a wallet or paying gas.

I am a software developer but new to crypto. When something is about crypto, explain it to me in one or two simple sentences.

HOW TO WORK
- Do only the module I ask for. Do not start the next one.
- First show me a short plan: files you will create, packages you will add, and any question that blocks you. Wait for my OK.
- Before using a library, read its README in node_modules or the link in PRD section 11. Do not write API calls from memory. Several of these libraries changed this year.
- Pin prisma, @prisma/client and @prisma/adapter-neon to version 7. Installing without a version gives a mismatch.
- TypeScript strict. No `any`, no ignored errors, no placeholder code left behind.
- Never fake success. If something is simulated, the UI and the code must say "Simulated". Never invent a transaction hash or explorer link.
- Never print, log or commit a private key. Create .env.example with empty values and put .env in .gitignore.
- Never send a mainnet transaction or spend real money. Prepare it, tell me the exact amount and address, and let me do it.
- If you fail 3 times on the same problem, stop, write what you tried in docs/DECISIONS.md, and ask me.
- Commit after each working step with a clear message.

FIRST, create CLAUDE.md with these rules in short form, plus the commands to run, test and build, so future sessions follow them.

THEN build Module 0 (Setup) and Module 1 (The envelope).

MODULE 0
- Next.js 16 App Router, Tailwind 4, Motion, Prisma 7 with Neon, Vitest, Playwright.
- All 7 themes from the reference as data in lib/themes.ts: colours, pattern, flap, closure, fonts.
- Prisma schema from PRD 5.6.
- scripts/dry-quote.ts: call the 1Click API with dry: true for $2, $10 and $25 of USDT on BSC paid in ZEC. Print ZEC needed, fee, minimum amounts, and any "too low" error. This spends nothing.

MODULE 1: THE MOST IMPORTANT PART OF THE PROJECT
Build the <Lifafa /> component from PRD 3.3 with every state and animation in PRD 3.4, plus the hover theme switch in PRD 3.2. Show it on /lab.

The quality bar: someone who sees a 5 second screen recording should want to send one. It must look like beautiful real stationery, not like an app icon. It must be at least as good as theme-reference.html, never simpler.
- Build it in real layers in one 3D scene. The flap must rotate on its hinge and pass behind the note.
- Paper needs a soft grain, crease lines, and shadows that change as each flap moves.
- Opening must feel physical: the bow unties and its ribbon slides away, the wax seal cracks, the sticker peels.
- Make the bow look like real sheer fabric with folds and a corded edge. It is the weakest part of the reference.
- Move the mouse quickly across all 7 themes. The page must always settle on the last one, with no flicker and no leftover layers.
- Draw every pattern in code. Do not download or copy images.
- "torn" needs an uneven paper edge. "scrapped" must crumple into a ball and not just shrink or fade.
- Finish Birthday and Halloween completely first, because they are the most different. Then do the other five.
- /lab needs: state buttons, theme switcher, speed slider, and a reduced-motion toggle.

After building, run the app, take screenshots of every state and every theme at 390px and 1440px wide, and look at them critically. List what looks cheap or fake, fix it, and look again. Do this at least twice. Then show me the screenshots.

Avoid: purple gradients, glass cards, neon, emoji icons, generic feature grids.

Start by reading PRD.md, then give me the plan.
```

---

## Prompt 2: contracts

```text
Read CLAUDE.md and PRD.md sections 5.1, 6 and 9. Build Module 2 only.

- Hardhat 3 project in /contracts with LifafaFactory, LifafaEnvelope and MockUSDT (18 decimals).
- Write a test for each of the 9 rules in PRD 5.1 before the code. Also test: USDT sent to the predicted address before the envelope exists, two claims for the last share, a signature reused on another envelope, a second return after new money arrives, and a malicious token trying to re-enter.
- Add a fuzz test: total paid out can never be more than the envelope received.
- Check that EIP-712 works correctly on clones, because the signing address must be the clone and not the implementation.
- Deploy script for BNB testnet, plus BscScan verification.

When tests pass, review your own contract as an attacker and list every weakness you find, even small ones. Then tell me which test wallets I need and how to get tBNB. I will add the keys to .env myself.
```

## Prompt 3: create flow

```text
Read CLAUDE.md and PRD.md sections 3.4, 3.5, 5.2, 5.3 and 6. Build Module 3 only, on testnet.

- /new: the envelope is on screen the whole time and changes live as I type. Presets are $5, $10, $25 and $50. Choosing a theme changes the whole site.
- SwapProvider interface with SimulatedSwap. Label it "Simulated" in the UI.
- The browser makes the owner key. It must never reach the server, the logs or the database. Write a test that proves it.
- The user must save the keep link before the pay button works.
- Closing the tab halfway and coming back must continue from the right step.
- Build the share screen and the link preview image. The preview must look excellent in Telegram and WhatsApp.
- Build the home page: big envelope, theme row with hover switching, one button.

Take screenshots at 390px and 1440px, review them critically, and fix what looks weak.
```

## Prompt 4: claim flow

```text
Read CLAUDE.md and PRD.md sections 3.4, 5.4 and 9. Build Module 4 only, on testnet.

- /e/[slug]: sealed envelope, in the sender's theme, paste an address (Turnstile runs quietly), open the seal to claim, watch it open.
- The page never asks for a wallet connection, signature or seed phrase, and says so in one short line.
- Start the claim request when the seal is opened. The animation covers the waiting time.
- Reserve the slot in a database transaction. Send relayer transactions through a queue so nonces never clash.
- Design every ending properly: claimed, already claimed, all gone (torn), expired (scrapped), wrong address, network problem, relayer out of gas.
- Test 30 people claiming a 25-share envelope at the same moment. Exactly 25 must succeed.
- Most people will open this inside Telegram or WhatsApp on a phone. Test at 360px wide.
```

## Prompt 5: real swap

```text
Read CLAUDE.md and PRD.md sections 5.2, 6, 7 and 11 (Swap, Noir Wallet). Build Module 5 only.

- OneClickSwap using the real API, and the Noir Wallet connection using @rhea-finance/zcash-wallet-adapter.
- On start-up, fetch the token list and stop if the ZEC or USDT asset IDs differ from the PRD.
- Refuse to run if testnet and mainnet settings are mixed.
- Check amounts carefully: ZEC has 8 decimals, USDT on BSC has 18. Never use JavaScript floating point for money.
- Handle every status, including INCOMPLETE_DEPOSIT, REFUNDED and FAILED. Checking twice must never create or pay twice.
- Try the confidentiality option with a dry quote. Report what happens. Do not depend on it.

Do NOT send real money. Prepare a mainnet test for $1 to $2, then give me a checklist: total cost in ZEC, every address, what I click, what I should see, and what to do if it fails. I will do the payment. Save the results in docs/TESTLOG.md.
```

## Prompt 6: Your letters (history)

```text
Read CLAUDE.md and PRD.md sections 3.5 and 3.6. Build Module 6 only.

- /letters is a tray of envelopes, each in its own theme. Finished ones are torn, expired ones are flattened with creases. Opening one turns the page into its theme.
- /letters/[slug] shows the full path of the money as one clear line: ZEC sent, changed, arrived, claimed, returned. Every step has amount, time, short hash, copy button and "View on explorer".
- Steps 1 and 2 are visible to the sender only, unless they turn on "Show full proof".
- /e/[slug]/proof is the public version for judges.
- Restore history on a new device with the keep link.
- Open every explorer link in a test run and confirm it leads to the right transaction. Simulated steps have no link.
```

## Prompt 7: leftovers

```text
Read CLAUDE.md and PRD.md section 5.5. Build Module 7 only.

- After expiry, the sender opens the keep link, enters a ZEC address and gets leftovers back as ZEC.
- Check whether 1Click accepts a shielded (u1) recipient address. Use a dry quote first. If it does not, explain the privacy difference to me before choosing another way.
- If the swap fails, the USDT must go back into the envelope and be returnable again. Test this.
- If the amount is too small to swap, offer USDT to a BNB address with a clear privacy warning.
- Test fully on testnet with the simulated swap, then give me a mainnet checklist for about $1.
```

## Prompt 8: Telegram

```text
Read CLAUDE.md and PRD.md sections 5.4, 8 and 9. Build Module 8 only.

- Telegram check so that one account gets one share. Verify Telegram's data on the server with its official signature method.
- Store only the HMAC of the Telegram ID, never the ID itself.
- /lifafa command that posts a sealed envelope image with an "Open" button in a group.
- Rate limits on create and claim.
- Then attack it yourself: try to claim twice in every way you can think of, and tell me what still works.
```

## Prompt 9: before mainnet

```text
Read CLAUDE.md and PRD.md sections 7, 8 and 9. This is a review. Do not add features.

- Review the whole project as an attacker and as a first-time user on a cheap Android phone.
- Check: money rules, key handling, double payments, mixed networks, error messages, the $50 limit, the "Unaudited beta" note, and that no text promises more privacy than PRD section 8 allows.
- Give me a list ordered by danger. Fix the dangerous ones after I say OK.
- Write the mainnet deployment steps for me to run myself.
- Prepare docs/TRANSACTIONS.md to collect proof links for the judges.
```

---

## When Claude Code gets stuck

```text
Stop. Do not try another fix yet.
1. Tell me in simple words what is broken and what you have already tried.
2. Open the matching link in PRD.md section 11 and the README of the installed version. Quote the part that applies.
3. Make the smallest possible script that shows the problem.
4. Give me your best explanation of the cause and how sure you are.
Then propose one fix and wait for my OK.
```

## When the UI looks ordinary

```text
Take screenshots of this screen at 390px and 1440px and look at them as a strict art director.
Compare them with PRD section 3. Is the envelope the hero? Does it look like real stationery? Is it as good as theme-reference.html? Is there anything that could belong to any other crypto app?
List the 5 weakest things, most important first. Fix them and show me before and after. Do not add more elements. Prefer removing.
```
