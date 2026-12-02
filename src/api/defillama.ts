import { ENDPOINTS } from './endpoints';
import { getJson } from './http';

export interface Protocol {
  name: string;
  symbol: string;
  category: string;
  tvl: number;
  change1d: number | null;
  change7d: number | null;
  chains: string[];
}

export interface ChainTvl {
  name: string;
  tvl: number;
  token: string | null;
}

export interface DexOverview {
  total24h: number;
  change1d: number;
  change7d: number;
  top: { name: string; volume24h: number; change1d: number | null }[];
}

export interface Stablecoin {
  symbol: string;
  name: string;
  circulating: number;
  change1d: number;
  change7d: number;
}

/** Categories that are not DeFi protocols (centralized exchanges, etc.). */
const EXCLUDED = new Set(['CEX', 'Chain']);

interface RawProtocol {
  name: string;
  symbol: string;
  category: string;
  tvl: number | null;
  change_1d: number | null;
  change_7d: number | null;
  chains: string[];
}

export function mapProtocols(raw: RawProtocol[], limit = 40): Protocol[] {
  return raw
    .filter((p) => !EXCLUDED.has(p.category) && typeof p.tvl === 'number' && p.tvl > 0)
    .sort((a, b) => (b.tvl ?? 0) - (a.tvl ?? 0))
    .slice(0, limit)
    .map((p) => ({
      name: p.name,
      symbol: p.symbol,
      category: p.category,
      tvl: p.tvl!,
      change1d: p.change_1d,
      change7d: p.change_7d,
      chains: p.chains,
    }));
}

export function mapChains(raw: { name: string; tvl: number; tokenSymbol: string | null }[], limit = 20): ChainTvl[] {
  return raw
    .filter((c) => c.tvl > 0)
    .sort((a, b) => b.tvl - a.tvl)
    .slice(0, limit)
    .map((c) => ({ name: c.name, tvl: c.tvl, token: c.tokenSymbol }));
}

interface RawDex {
  total24h: number;
  change_1d: number;
  change_7d: number;
  protocols: { name: string; displayName?: string; total24h: number | null; change_1d: number | null }[];
}

export function mapDex(raw: RawDex, limit = 15): DexOverview {
  return {
    total24h: raw.total24h,
    change1d: raw.change_1d,
    change7d: raw.change_7d,
    top: raw.protocols
      .filter((p) => (p.total24h ?? 0) > 0)
      .sort((a, b) => (b.total24h ?? 0) - (a.total24h ?? 0))
      .slice(0, limit)
      .map((p) => ({ name: p.displayName || p.name, volume24h: p.total24h!, change1d: p.change_1d })),
  };
}

interface RawStable {
  name: string;
  symbol: string;
  circulating?: { peggedUSD?: number };
  circulatingPrevDay?: { peggedUSD?: number };
  circulatingPrevWeek?: { peggedUSD?: number };
}

export function mapStables(raw: { peggedAssets: RawStable[] }, limit = 10): Stablecoin[] {
  const pct = (now: number, prev?: number) => (prev ? ((now - prev) / prev) * 100 : 0);
  return raw.peggedAssets
    .map((s) => {
      const c = s.circulating?.peggedUSD ?? 0;
      return {
        symbol: s.symbol,
        name: s.name,
        circulating: c,
        change1d: pct(c, s.circulatingPrevDay?.peggedUSD),
        change7d: pct(c, s.circulatingPrevWeek?.peggedUSD),
      };
    })
    .filter((s) => s.circulating > 0)
    .sort((a, b) => b.circulating - a.circulating)
    .slice(0, limit);
}

export const fetchProtocols = async () => mapProtocols(await getJson<RawProtocol[]>(`${ENDPOINTS.llama}/protocols`, undefined, 30_000));
export const fetchChains = async () => mapChains(await getJson(`${ENDPOINTS.llama}/v2/chains`));
export const fetchDex = async () =>
  mapDex(
    await getJson<RawDex>(
      `${ENDPOINTS.llama}/overview/dexs?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true`,
      undefined,
      30_000,
    ),
  );
export const fetchStables = async () =>
  mapStables(await getJson(`${ENDPOINTS.llamaStables}/stablecoins?includePrices=false`, undefined, 30_000));

export interface FearGreed {
  value: number;
  label: string;
  history: { ts: number; value: number }[];
}

export async function fetchFearGreed(): Promise<FearGreed> {
  const r = await getJson<{ data: { value: string; value_classification: string; timestamp: string }[] }>(
    `${ENDPOINTS.fng}?limit=30`,
  );
  return {
    value: +r.data[0].value,
    label: r.data[0].value_classification,
    history: r.data.map((d) => ({ ts: +d.timestamp * 1000, value: +d.value })).reverse(),
  };
}
