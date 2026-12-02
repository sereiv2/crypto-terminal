import { ENDPOINTS, ETH_STABLES, TRANSFER_TOPIC, THRESHOLDS } from './endpoints';
import { getJson } from './http';

type RpcCall = { method: string; params: unknown[] };
type RpcResp = { id: number; result?: unknown; error?: { message: string } };

let rpcIndex = 0;

/** JSON-RPC batch call with automatic failover across public endpoints. */
export async function rpcBatch(calls: RpcCall[]): Promise<unknown[]> {
  const body = JSON.stringify(calls.map((c, id) => ({ jsonrpc: '2.0', id, ...c })));
  let lastErr: unknown;
  for (let attempt = 0; attempt < ENDPOINTS.ethRpc.length; attempt++) {
    const url = ENDPOINTS.ethRpc[(rpcIndex + attempt) % ENDPOINTS.ethRpc.length];
    try {
      const res = await getJson<RpcResp[]>(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
      });
      const sorted = [...res].sort((a, b) => a.id - b.id);
      const err = sorted.find((r) => r.error);
      if (err) throw new Error(err.error!.message);
      rpcIndex = (rpcIndex + attempt) % ENDPOINTS.ethRpc.length;
      return sorted.map((r) => r.result);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

const hex = (h: string) => BigInt(h);
const hexNum = (h: string) => Number(BigInt(h));

export interface GasInfo {
  blockNumber: number;
  baseFeeWei: bigint;
  nextBaseFeeWei: bigint;
  /** priority fee percentiles (wei) averaged over recent blocks: slow/std/fast */
  tipsWei: [bigint, bigint, bigint];
  baseFeeHistory: { block: number; gwei: number; gasUsedRatio: number }[];
}

export interface EthBlock {
  number: number;
  timestamp: number; // ms
  txCount: number;
  gasUsedPct: number;
  baseFeeGwei: number;
  burntEth: number;
}

export interface Transfer {
  chain: 'BTC' | 'ETH';
  asset: string;
  amount: number;
  usd?: number;
  hash: string;
  from?: string;
  to?: string;
  ts: number;
}

interface RawFeeHistory {
  oldestBlock: string;
  baseFeePerGas: string[];
  gasUsedRatio: number[];
  reward: string[][];
}

export function mapFeeHistory(r: RawFeeHistory): Omit<GasInfo, 'blockNumber'> {
  const oldest = hexNum(r.oldestBlock);
  const base = r.baseFeePerGas.map(hex);
  const avg = (i: number) => {
    const vals = r.reward.map((row) => hex(row[i]));
    return vals.reduce((a, b) => a + b, 0n) / BigInt(Math.max(1, vals.length));
  };
  return {
    baseFeeWei: base[base.length - 2] ?? base[0],
    nextBaseFeeWei: base[base.length - 1],
    tipsWei: [avg(0), avg(1), avg(2)],
    baseFeeHistory: r.gasUsedRatio.map((ratio, i) => ({
      block: oldest + i,
      gwei: Number(base[i]) / 1e9,
      gasUsedRatio: ratio,
    })),
  };
}

interface RawTx {
  hash: string;
  from: string;
  to: string | null;
  value: string;
}
interface RawEthBlock {
  number: string;
  timestamp: string;
  gasUsed: string;
  gasLimit: string;
  baseFeePerGas: string;
  transactions: RawTx[];
}

export function mapEthBlock(b: RawEthBlock): EthBlock {
  const gasUsed = hexNum(b.gasUsed);
  const baseFee = hexNum(b.baseFeePerGas);
  return {
    number: hexNum(b.number),
    timestamp: hexNum(b.timestamp) * 1000,
    txCount: b.transactions.length,
    gasUsedPct: (gasUsed / hexNum(b.gasLimit)) * 100,
    baseFeeGwei: baseFee / 1e9,
    burntEth: (gasUsed * baseFee) / 1e18,
  };
}

export function whaleEthTxs(b: RawEthBlock, ethUsd?: number): Transfer[] {
  const ts = hexNum(b.timestamp) * 1000;
  return b.transactions
    .map((t) => ({ t, eth: Number(hex(t.value)) / 1e18 }))
    .filter(({ eth }) => eth >= THRESHOLDS.ethWhale)
    .map(({ t, eth }) => ({
      chain: 'ETH' as const,
      asset: 'ETH',
      amount: eth,
      usd: ethUsd ? eth * ethUsd : undefined,
      hash: t.hash,
      from: t.from,
      to: t.to ?? undefined,
      ts,
    }));
}

interface RawLog {
  address: string;
  topics: string[];
  data: string;
  transactionHash: string;
  blockTimestamp?: string;
}

export function mapStableLogs(logs: RawLog[], fallbackTs = Date.now()): Transfer[] {
  const out: Transfer[] = [];
  for (const l of logs) {
    const token = ETH_STABLES.find((s) => s.address === l.address.toLowerCase());
    if (!token || l.topics.length < 3 || l.data === '0x') continue;
    const amount = Number(hex(l.data)) / 10 ** token.decimals;
    if (amount < THRESHOLDS.stableWhaleUsd) continue;
    out.push({
      chain: 'ETH',
      asset: token.symbol,
      amount,
      usd: amount,
      hash: l.transactionHash,
      from: '0x' + l.topics[1].slice(26),
      to: '0x' + l.topics[2].slice(26),
      ts: l.blockTimestamp ? hexNum(l.blockTimestamp) * 1000 : fallbackTs,
    });
  }
  return out;
}

/** Backfill the N blocks before `latest` (headers only) for the blocks table. */
export async function fetchRecentEthBlocks(n = 12): Promise<EthBlock[]> {
  const [latestHex] = (await rpcBatch([{ method: 'eth_blockNumber', params: [] }])) as [string];
  const latest = hexNum(latestHex);
  const res = (await rpcBatch(
    Array.from({ length: n }, (_, i) => ({ method: 'eth_getBlockByNumber', params: ['0x' + (latest - i).toString(16), false] })),
  )) as (Omit<RawEthBlock, 'transactions'> & { transactions: string[] })[];
  return res.filter(Boolean).map((b) => mapEthBlock(b as unknown as RawEthBlock));
}

export interface EthSnapshot {
  gas: GasInfo;
  block: EthBlock;
  whales: Transfer[];
}

/** One poll: fee history + latest block (full txs) + stablecoin transfer logs for that block. */
export async function fetchEthSnapshot(ethUsd?: number): Promise<EthSnapshot> {
  const [fh, block] = (await rpcBatch([
    { method: 'eth_feeHistory', params: ['0x14', 'latest', [10, 50, 90]] },
    { method: 'eth_getBlockByNumber', params: ['latest', true] },
  ])) as [RawFeeHistory, RawEthBlock];
  const [logs] = (await rpcBatch([
    {
      method: 'eth_getLogs',
      params: [
        {
          fromBlock: block.number,
          toBlock: block.number,
          address: ETH_STABLES.map((s) => s.address),
          topics: [TRANSFER_TOPIC],
        },
      ],
    },
  ])) as [RawLog[]];
  const mapped = mapEthBlock(block);
  return {
    gas: { blockNumber: mapped.number, ...mapFeeHistory(fh) },
    block: mapped,
    whales: [...whaleEthTxs(block, ethUsd), ...mapStableLogs(logs, mapped.timestamp)],
  };
}
