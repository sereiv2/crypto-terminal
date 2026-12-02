import { ENDPOINTS } from './endpoints';
import { getJson } from './http';

export interface MarketCoin {
  id: string;
  symbol: string;
  name: string;
  price: number;
  marketCap: number;
  volume24h: number;
  change24h: number;
  change7d: number;
  rank: number;
}

export interface GlobalStats {
  totalMcap: number;
  totalVolume: number;
  mcapChange24h: number;
  btcDominance: number;
  ethDominance: number;
  stableDominance: number;
}

interface RawMarket {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  market_cap: number;
  total_volume: number;
  market_cap_rank: number;
  price_change_percentage_24h_in_currency?: number;
  price_change_percentage_24h?: number;
  price_change_percentage_7d_in_currency?: number;
}

export function mapMarkets(raw: RawMarket[]): MarketCoin[] {
  return raw.map((c) => ({
    id: c.id,
    symbol: c.symbol.toUpperCase(),
    name: c.name,
    price: c.current_price,
    marketCap: c.market_cap,
    volume24h: c.total_volume,
    change24h: c.price_change_percentage_24h_in_currency ?? c.price_change_percentage_24h ?? 0,
    change7d: c.price_change_percentage_7d_in_currency ?? 0,
    rank: c.market_cap_rank,
  }));
}

interface RawGlobal {
  data: {
    total_market_cap: Record<string, number>;
    total_volume: Record<string, number>;
    market_cap_percentage: Record<string, number>;
    market_cap_change_percentage_24h_usd: number;
  };
}

export function mapGlobal(raw: RawGlobal): GlobalStats {
  const p = raw.data.market_cap_percentage;
  return {
    totalMcap: raw.data.total_market_cap.usd,
    totalVolume: raw.data.total_volume.usd,
    mcapChange24h: raw.data.market_cap_change_percentage_24h_usd,
    btcDominance: p.btc ?? 0,
    ethDominance: p.eth ?? 0,
    stableDominance: (p.usdt ?? 0) + (p.usdc ?? 0),
  };
}

export const fetchMarkets = async () =>
  mapMarkets(
    await getJson<RawMarket[]>(
      `${ENDPOINTS.coingecko}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&price_change_percentage=24h,7d`,
    ),
  );

export const fetchGlobal = async () => mapGlobal(await getJson<RawGlobal>(`${ENDPOINTS.coingecko}/global`));
