import { ENDPOINTS } from './endpoints';
import { getJson } from './http';

export interface Tick {
  symbol: string;
  price: number;
  open24h: number;
  high24h: number;
  low24h: number;
  volume24h: number; // base units
  changePct: number;
  bid: number;
  ask: number;
  ts: number;
}

export interface Candle {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export const TIMEFRAMES = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '1h': 3600,
  '6h': 21600,
  '1D': 86400,
} as const;
export type Timeframe = keyof typeof TIMEFRAMES;

export const productId = (symbol: string) => `${symbol.toUpperCase()}-USD`;

interface CoinbaseTickerMsg {
  type: 'ticker';
  product_id: string;
  price: string;
  open_24h: string;
  high_24h: string;
  low_24h: string;
  volume_24h: string;
  best_bid: string;
  best_ask: string;
  time: string;
}

export function mapTicker(msg: unknown): Tick | null {
  const m = msg as CoinbaseTickerMsg;
  if (!m || m.type !== 'ticker' || !m.product_id) return null;
  const price = +m.price;
  const open = +m.open_24h;
  return {
    symbol: m.product_id.split('-')[0],
    price,
    open24h: open,
    high24h: +m.high_24h,
    low24h: +m.low_24h,
    volume24h: +m.volume_24h,
    changePct: open ? ((price - open) / open) * 100 : 0,
    bid: +m.best_bid,
    ask: +m.best_ask,
    ts: Date.parse(m.time) || Date.now(),
  };
}

/** Coinbase rows are [time, low, high, open, close, volume], newest first. */
export function mapCandles(rows: number[][]): Candle[] {
  return rows
    .map(([time, low, high, open, close, volume]) => ({ time, low, high, open, close, volume }))
    .sort((a, b) => a.time - b.time);
}

export async function fetchCandles(symbol: string, tf: Timeframe): Promise<Candle[]> {
  const rows = await getJson<number[][]>(
    `${ENDPOINTS.coinbaseRest}/products/${productId(symbol)}/candles?granularity=${TIMEFRAMES[tf]}`,
  );
  return mapCandles(rows);
}

export const subscribeMsg = (symbols: string[]) => ({
  type: 'subscribe',
  product_ids: symbols.map(productId),
  channels: ['ticker'],
});

/** All online Coinbase spot products quoted in USD -> set of base symbols. */
export async function fetchUsdProducts(): Promise<Set<string>> {
  const rows = await getJson<{ base_currency: string; quote_currency: string; status: string; trading_disabled?: boolean }[]>(
    `${ENDPOINTS.coinbaseRest}/products`,
  );
  return new Set(
    rows.filter((r) => r.quote_currency === 'USD' && r.status === 'online' && !r.trading_disabled).map((r) => r.base_currency),
  );
}
