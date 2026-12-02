import { ENDPOINTS } from './endpoints';
import { getJson } from './http';

export interface BtcFees {
  fastest: number;
  halfHour: number;
  hour: number;
  economy: number;
  minimum: number;
}

export interface BtcBlock {
  height: number;
  hash: string;
  timestamp: number; // ms
  txCount: number;
  size: number;
  medianFee?: number;
  pool?: string;
  rewardBtc?: number;
}

export interface DifficultyAdj {
  progressPct: number;
  changePct: number;
  remainingBlocks: number;
  estimatedRetargetMs: number;
  avgBlockTimeSec: number;
}

export interface MempoolStats {
  count: number;
  vsizeMB: number;
  totalFeeBtc: number;
  vBytesPerSec: number;
}

export interface BtcTx {
  txid: string;
  valueBtc: number;
  feeSat: number;
  vsize: number;
}

const BASE = ENDPOINTS.mempoolRest;

export const fetchFees = () => getJson<BtcFees & Record<string, number>>(`${BASE}/v1/fees/recommended`).then(mapFees);

export function mapFees(r: Record<string, number>): BtcFees {
  return {
    fastest: r.fastestFee,
    halfHour: r.halfHourFee,
    hour: r.hourFee,
    economy: r.economyFee,
    minimum: r.minimumFee,
  };
}

interface RawBlock {
  id: string;
  height: number;
  timestamp: number;
  tx_count: number;
  size: number;
  extras?: { medianFee?: number; reward?: number; pool?: { name?: string } };
}

export function mapBlock(b: RawBlock): BtcBlock {
  return {
    height: b.height,
    hash: b.id,
    timestamp: b.timestamp * 1000,
    txCount: b.tx_count,
    size: b.size,
    medianFee: b.extras?.medianFee,
    pool: b.extras?.pool?.name,
    rewardBtc: b.extras?.reward !== undefined ? b.extras.reward / 1e8 : undefined,
  };
}

export const fetchBlocks = () => getJson<RawBlock[]>(`${BASE}/v1/blocks`).then((r) => r.map(mapBlock));

interface RawDiff {
  progressPercent: number;
  difficultyChange: number;
  remainingBlocks: number;
  estimatedRetargetDate: number;
  timeAvg: number;
}

export function mapDifficulty(r: RawDiff): DifficultyAdj {
  return {
    progressPct: r.progressPercent,
    changePct: r.difficultyChange,
    remainingBlocks: r.remainingBlocks,
    estimatedRetargetMs: r.estimatedRetargetDate,
    avgBlockTimeSec: r.timeAvg / 1000,
  };
}

export const fetchDifficulty = () => getJson<RawDiff>(`${BASE}/v1/difficulty-adjustment`).then(mapDifficulty);

export interface HashrateInfo {
  current: number;
  series: { time: number; value: number }[];
}

export const fetchHashrate = () =>
  getJson<{ currentHashrate: number; hashrates: { timestamp: number; avgHashrate: number }[] }>(
    `${BASE}/v1/mining/hashrate/1m`,
  ).then(
    (r): HashrateInfo => ({
      current: r.currentHashrate,
      series: r.hashrates.map((h) => ({ time: h.timestamp, value: h.avgHashrate })),
    }),
  );

/** Parse a mempool.space websocket frame into typed parts (any may be absent). */
export function parseWsFrame(raw: unknown): {
  stats?: MempoolStats;
  blocks?: BtcBlock[];
  block?: BtcBlock;
  txs?: BtcTx[];
  fees?: BtcFees;
} {
  const f = raw as Record<string, any>;
  const out: ReturnType<typeof parseWsFrame> = {};
  if (f.mempoolInfo) {
    out.stats = {
      count: f.mempoolInfo.size,
      vsizeMB: f.mempoolInfo.bytes / 1e6,
      totalFeeBtc: f.mempoolInfo.total_fee,
      vBytesPerSec: f.vBytesPerSecond ?? 0,
    };
  }
  if (Array.isArray(f.blocks)) out.blocks = f.blocks.map(mapBlock);
  if (f.block) out.block = mapBlock(f.block);
  if (Array.isArray(f.transactions)) {
    out.txs = f.transactions.map((t: any) => ({
      txid: t.txid,
      valueBtc: t.value / 1e8,
      feeSat: t.fee,
      vsize: t.vsize,
    }));
  }
  if (f.fees) out.fees = mapFees(f.fees);
  return out;
}

export const MEMPOOL_WANT = { action: 'want', data: ['blocks', 'stats', 'mempool-blocks'] };
