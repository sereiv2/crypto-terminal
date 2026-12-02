import { create } from 'zustand';
import type { Tick } from '../api/coinbase';
import type { BtcBlock, BtcFees, BtcTx, MempoolStats } from '../api/mempool';
import type { EthBlock, Transfer } from '../api/ethRpc';
import { THRESHOLDS } from '../api/endpoints';

export type SourceId = 'coinbase' | 'mempool';
export type WsState = 'connecting' | 'open' | 'closed';

interface LiveState {
  ticks: Record<string, Tick>;
  prevPrice: Record<string, number>;
  btcStats?: MempoolStats;
  btcFees?: BtcFees;
  btcBlocks: BtcBlock[];
  whales: Transfer[];
  ethBlocks: EthBlock[];
  wsState: Record<SourceId, WsState>;
  lastMsg: Record<SourceId, number>;
  pushTick: (t: Tick) => void;
  pushMempool: (p: { stats?: MempoolStats; fees?: BtcFees; blocks?: BtcBlock[]; block?: BtcBlock; txs?: BtcTx[] }) => void;
  pushWhales: (w: Transfer[]) => void;
  pushEthBlock: (b: EthBlock) => void;
  setWsState: (id: SourceId, s: WsState) => void;
}

const MAX_WHALES = 200;

export function mergeWhales(existing: Transfer[], incoming: Transfer[]): Transfer[] {
  if (!incoming.length) return existing;
  const seen = new Set(existing.map((w) => `${w.hash}:${w.asset}:${w.amount}`));
  const fresh = incoming.filter((w) => !seen.has(`${w.hash}:${w.asset}:${w.amount}`));
  if (!fresh.length) return existing;
  return [...fresh, ...existing].sort((a, b) => b.ts - a.ts).slice(0, MAX_WHALES);
}

export const useLive = create<LiveState>()((set, get) => ({
  ticks: {},
  prevPrice: {},
  btcBlocks: [],
  whales: [],
  ethBlocks: [],
  wsState: { coinbase: 'connecting', mempool: 'connecting' },
  lastMsg: { coinbase: 0, mempool: 0 },
  pushTick: (t) =>
    set((s) => ({
      ticks: { ...s.ticks, [t.symbol]: t },
      prevPrice: { ...s.prevPrice, [t.symbol]: s.ticks[t.symbol]?.price ?? t.price },
      lastMsg: { ...s.lastMsg, coinbase: Date.now() },
    })),
  pushMempool: (p) => {
    const s = get();
    const patch: Partial<LiveState> = { lastMsg: { ...s.lastMsg, mempool: Date.now() } };
    if (p.stats) patch.btcStats = p.stats;
    if (p.fees) patch.btcFees = p.fees;
    if (p.blocks) patch.btcBlocks = [...p.blocks].sort((a, b) => b.height - a.height).slice(0, 15);
    if (p.block) {
      const base = patch.btcBlocks ?? s.btcBlocks;
      patch.btcBlocks = [p.block, ...base.filter((b) => b.height !== p.block!.height)]
        .sort((a, b) => b.height - a.height)
        .slice(0, 15);
    }
    if (p.txs) {
      const btcUsd = s.ticks.BTC?.price;
      const whales = p.txs
        .filter((t) => t.valueBtc >= THRESHOLDS.btcWhale)
        .map(
          (t): Transfer => ({
            chain: 'BTC',
            asset: 'BTC',
            amount: t.valueBtc,
            usd: btcUsd ? t.valueBtc * btcUsd : undefined,
            hash: t.txid,
            ts: Date.now(),
          }),
        );
      patch.whales = mergeWhales(s.whales, whales);
    }
    set(patch);
  },
  pushWhales: (w) => set((s) => ({ whales: mergeWhales(s.whales, w) })),
  pushEthBlock: (b) =>
    set((s) =>
      s.ethBlocks[0]?.number === b.number
        ? s
        : { ethBlocks: [b, ...s.ethBlocks.filter((x) => x.number !== b.number)].sort((x, y) => y.number - x.number).slice(0, 15) },
    ),
  setWsState: (id, st) => set((s) => ({ wsState: { ...s.wsState, [id]: st } })),
}));
