/** Asset IDs from PRD section 6, checked against the live 1Click token list. */
export const ONECLICK_BASE_URL = "https://1click.chaindefuser.com";

export const ZEC = {
  assetId: "nep141:zec.omft.near",
  blockchain: "zec",
  symbol: "ZEC",
  decimals: 8,
} as const;

export const USDT_BSC = {
  assetId: "nep141:bnb-0x55d398326f99059ff775485246999027b3197955.omdep.near",
  blockchain: "bsc",
  symbol: "USDT",
  decimals: 18,
} as const;
