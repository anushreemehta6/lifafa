# Test log

| Date | Test | Result |
|---|---|---|
| 2026-12-26 | `npm run dry-quote`, no API key | $2 USDT: 0.00253199 ZEC minimum, fee about $0.018. $10: 0.01261 ZEC, about $0.052. $25: 0.03150632 ZEC, about $0.115. No "too low" rejection. Nothing was spent |
| 2026-12-26 | First migration `20261226075052_init` applied to Neon, then `npm run db:check` | Database connected, 0 envelopes stored. Schema and database match, no drift |
