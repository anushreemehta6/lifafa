# Lifafa

A sender puts money in a digital envelope using private ZEC, shares one link in a group chat, and many people each claim USDT on BNB Chain without connecting a wallet or paying gas.

- `PRD.md` is the source of truth. If something is not in it, do not build it.
- `theme-reference.html` is the approved look. Match it or beat it, never go simpler.
- The owner is a software developer who is new to crypto. Explain crypto ideas in one or two simple sentences.

## How to work

- Build only the module that was asked for. Do not start the next one.
- Show a short plan first (files, packages, blocking questions) and wait for an OK.
- Before using a library, read its README in `node_modules` or the link in PRD section 11. Do not write API calls from memory.
- Pin `prisma`, `@prisma/client` and `@prisma/adapter-neon` to version 7.
- TypeScript strict. No `any`, no ignored errors, no placeholder code.
- After 3 failed attempts at the same problem, stop, write what was tried in `docs/DECISIONS.md`, and ask.
- Commit after each working step with a clear message.

## Money and keys

- Never fake success. Simulated steps say "Simulated" in both the UI and the code. Never invent a transaction hash or explorer link.
- Never print, log or commit a private key. `.env` is git-ignored; `.env.example` has empty values only.
- Never send a mainnet transaction or spend real money. Prepare it, state the exact amount and address, and let the owner do it.
- Never use floating point for token amounts. ZEC has 8 decimals; USDT on BNB Chain has 18.

## Design rules that are easy to break

- Animate only `transform` and `opacity`. Do not put `overflow: hidden`, `filter` or `opacity` below 1 on a 3D parent.
- Text sits on solid paper, never directly on a pattern. Contrast is at least 4.5:1.
- Draw every pattern in code. Do not download or copy images.
- Respect `prefers-reduced-motion`.
- Avoid purple-blue gradients, glass cards, neon, emoji icons and feature grids.

## Commands

These are created in Module 0. If `package.json` does not exist yet, that module has not been built.

| Task | Command |
|---|---|
| Run | `npm run dev` |
| Build | `npm run build` |
| Type check | `npm run typecheck` |
| Lint | `npm run lint` |
| Unit tests | `npm test` |
| Browser tests | `npm run test:e2e` |
| Apply database migrations | `npm run db:migrate` |
| Swap price preview, spends nothing | `npm run dry-quote` |
