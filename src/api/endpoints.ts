// Single source of truth for every external data source and tuning threshold.
// All endpoints are free, keyless and send `Access-Control-Allow-Origin: *`.

export const ENDPOINTS = {
  coinbaseWs: 'wss://ws-feed.exchange.coinbase.com',
  coinbaseRest: 'https://api.exchange.coinbase.com',
  coingecko: 'https://api.coingecko.com/api/v3',
  mempoolRest: 'https://mempool.space/api',
  mempoolWs: 'wss://mempool.space/api/v1/ws',
  ethRpc: [
    'https://ethereum-rpc.publicnode.com',
    'https://eth.drpc.org',
  ],
  llama: 'https://api.llama.fi',
  llamaStables: 'https://stablecoins.llama.fi',
  fng: 'https://api.alternative.me/fng/',
} as const;

/** Symbols streamed on the ticker tape by default (Coinbase product base). */
export const DEFAULT_WATCHLIST = ['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'ADA', 'AVAX', 'LINK', 'LTC', 'DOT'];

export const THRESHOLDS = {
  /** BTC tx total output value, in BTC, to count as a whale. */
  btcWhale: 20,
  /** Native ETH transfer, in ETH, to count as a whale. */
  ethWhale: 250,
  /** USDT/USDC transfer, in USD, to count as a whale. */
  stableWhaleUsd: 2_000_000,
  /** Seconds after which a panel's data is shown as STALE. */
  staleAfterSec: 120,
};

/** ERC-20 stablecoins tracked on Ethereum mainnet for large transfers. */
export const ETH_STABLES = [
  { symbol: 'USDT', address: '0xdac17f958d2ee523a2206206994597c13d831ec7', decimals: 6 },
  { symbol: 'USDC', address: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', decimals: 6 },
] as const;

/** keccak256("Transfer(address,address,uint256)") */
export const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

export const POLL = {
  coingeckoMs: 90_000,
  btcRestMs: 30_000,
  ethMs: 12_000,
  defiMs: 5 * 60_000,
  fngMs: 60 * 60_000,
};
