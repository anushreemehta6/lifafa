/**
 * Asks 1Click what it would cost to put $2, $10 and $25 of USDT in an envelope.
 * Every request uses `dry: true`: no deposit address is created and nothing is spent.
 */
import { config } from "dotenv";
import { z } from "zod";
import { ONECLICK_BASE_URL, USDT_BSC, ZEC } from "../lib/swap/assets";
import { formatUnits, fromBaseUnits, toBaseUnits } from "../lib/swap/units";

config({ path: [".env.local", ".env"], quiet: true });

const AMOUNTS_USDT = ["2", "10", "25"];
const SLIPPAGE_BPS = 100;
const USD_PLACES = 6;

// Public addresses that only satisfy the API's format check. They are not ours and never receive
// anything: the first is a Zcash protocol address, the second is the example from EIP-55.
const EXAMPLE_ZEC_REFUND = "t3Vz22vK5z2LcKEdg16Yv4FFneEL1zg9ojd";
const EXAMPLE_BSC_RECIPIENT = "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed";

const integer = z.string().regex(/^\d+$/);
const usd = z.string().regex(/^\d+(\.\d+)?$/);
const tokensSchema = z.array(
  z.object({ assetId: z.string(), decimals: z.number().int(), blockchain: z.string(), symbol: z.string() }),
);
const quoteSchema = z.object({
  correlationId: z.string(),
  quote: z.object({
    amountIn: integer,
    minAmountIn: integer,
    amountInUsd: usd,
    amountOut: integer,
    amountOutUsd: usd,
    withdrawFee: integer.optional(),
    refundFee: integer.optional(),
    timeEstimate: z.number(),
  }),
});
const errorSchema = z.object({ message: z.string() });

const parseUsd = (value: string): bigint => {
  const [whole = "0", fraction = ""] = value.split(".");
  return toBaseUnits(`${whole}.${fraction.slice(0, USD_PLACES).padEnd(1, "0")}`, USD_PLACES);
};

async function checkAssets(): Promise<void> {
  const response = await fetch(`${ONECLICK_BASE_URL}/v0/tokens`, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`Token list request failed with HTTP ${response.status}`);
  const tokens = tokensSchema.parse(await response.json());
  for (const asset of [ZEC, USDT_BSC]) {
    const live = tokens.find((token) => token.assetId === asset.assetId);
    if (
      !live ||
      live.decimals !== asset.decimals ||
      live.blockchain !== asset.blockchain ||
      live.symbol !== asset.symbol
    ) {
      throw new Error(`${asset.symbol} no longer matches the PRD. Stop and check ${ONECLICK_BASE_URL}/v0/tokens`);
    }
  }
}

async function dryQuote(amount: string): Promise<string> {
  const apiKey = process.env.ONECLICK_API_KEY;
  const response = await fetch(`${ONECLICK_BASE_URL}/v0/quote`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(apiKey ? { "X-API-Key": apiKey } : {}) },
    body: JSON.stringify({
      dry: true,
      swapType: "EXACT_OUTPUT",
      slippageTolerance: SLIPPAGE_BPS,
      originAsset: ZEC.assetId,
      depositType: "ORIGIN_CHAIN",
      destinationAsset: USDT_BSC.assetId,
      amount: toBaseUnits(amount, USDT_BSC.decimals).toString(),
      refundTo: EXAMPLE_ZEC_REFUND,
      refundType: "ORIGIN_CHAIN",
      recipient: EXAMPLE_BSC_RECIPIENT,
      recipientType: "DESTINATION_CHAIN",
      deadline: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      quoteWaitingTimeMs: 3000,
    }),
    signal: AbortSignal.timeout(30_000),
  });
  const body: unknown = await response.json();
  if (!response.ok) {
    const parsed = errorSchema.safeParse(body);
    const message = parsed.success ? parsed.data.message : JSON.stringify(body);
    const label = /too low|minimum/i.test(message) ? "TOO LOW" : "REJECTED";
    return `$${amount} USDT\n  ${label} (HTTP ${response.status}): ${message}`;
  }

  const { quote, correlationId } = quoteSchema.parse(body);
  const amountIn = BigInt(quote.amountIn);
  const minAmountIn = BigInt(quote.minAmountIn);
  // amountIn includes the slippage buffer, which is refunded when unused. minAmountIn is the swap itself.
  const minInUsd = (parseUsd(quote.amountInUsd) * minAmountIn) / amountIn;
  const cost = minInUsd - parseUsd(quote.amountOutUsd);
  return [
    `$${amount} USDT`,
    `  ZEC to send:       ${fromBaseUnits(amountIn, ZEC.decimals)} (about $${formatUnits(parseUsd(quote.amountInUsd), USD_PLACES, 2)}, includes a ${SLIPPAGE_BPS / 100}% buffer)`,
    `  Minimum ZEC:       ${fromBaseUnits(minAmountIn, ZEC.decimals)} (about $${formatUnits(minInUsd, USD_PLACES, 2)})`,
    `  Envelope receives: ${fromBaseUnits(BigInt(quote.amountOut), USDT_BSC.decimals)} USDT`,
    `  Total fee:         about $${formatUnits(cost, USD_PLACES, 3)}`,
    `  Of which bridge:   ${quote.withdrawFee ? `${formatUnits(BigInt(quote.withdrawFee), USDT_BSC.decimals, 4)} USDT` : "not reported"}`,
    `  Fee if refunded:   ${quote.refundFee ? `${fromBaseUnits(BigInt(quote.refundFee), ZEC.decimals)} ZEC` : "not reported"}`,
    `  Time after deposit: about ${quote.timeEstimate} s`,
    `  Correlation ID:    ${correlationId}`,
  ].join("\n");
}

async function main(): Promise<void> {
  await checkAssets();
  console.log("PRICE PREVIEW ONLY. Nothing is sent or spent.\n");
  const results = await Promise.allSettled(AMOUNTS_USDT.map(dryQuote));
  for (const [index, result] of results.entries()) {
    if (result.status === "fulfilled") {
      console.log(`${result.value}\n`);
    } else {
      process.exitCode = 1;
      console.error(`$${AMOUNTS_USDT[index]} USDT\n  Request failed: ${String(result.reason)}\n`);
    }
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
