import { describe, expect, it } from 'vitest';
import candles from './fixtures/coinbase-candles.json';
import blocks from './fixtures/mempool-blocks.json';
import global from './fixtures/cg-global.json';
import feeHistory from './fixtures/eth-feehistory.json';
import stables from './fixtures/llama-stables.json';
import { mapCandles, mapTicker } from '../src/api/coinbase';
import { mapBlock, parseWsFrame } from '../src/api/mempool';
import { mapGlobal } from '../src/api/coingecko';
import { mapFeeHistory, mapStableLogs, whaleEthTxs } from '../src/api/ethRpc';
import { mapStables, mapProtocols } from '../src/api/defillama';
import { mergeWhales } from '../src/store/live';
import { TRANSFER_TOPIC } from '../src/api/endpoints';

describe('coinbase', () => {
  it('maps candles ascending', () => {
    const c = mapCandles(candles as number[][]);
    expect(c).toHaveLength(5);
    expect(c[0].time).toBeLessThan(c[4].time);
    for (const k of c) expect(k.high).toBeGreaterThanOrEqual(k.low);
  });
  it('maps ticker messages and ignores others', () => {
    const t = mapTicker({
      type: 'ticker', product_id: 'BTC-USD', price: '110', open_24h: '100', high_24h: '120', low_24h: '90',
      volume_24h: '5', best_bid: '109', best_ask: '111', time: '2026-12-02T17:23:40.712Z',
    });
    expect(t).toMatchObject({ symbol: 'BTC', price: 110, changePct: 10, bid: 109 });
    expect(mapTicker({ type: 'subscriptions' })).toBeNull();
  });
});

describe('mempool', () => {
  it('maps blocks', () => {
    const b = mapBlock((blocks as any[])[0]);
    expect(b.height).toBeGreaterThan(900_000);
    expect(b.timestamp).toBeGreaterThan(1e12);
    expect(typeof b.pool).toBe('string');
  });
  it('parses websocket frames', () => {
    const f = parseWsFrame({
      mempoolInfo: { size: 70000, bytes: 31_000_000, total_fee: 0.09 },
      vBytesPerSecond: 1200,
      transactions: [{ txid: 'aa', value: 2_500_000_000, fee: 300, vsize: 140 }],
      fees: { fastestFee: 3, halfHourFee: 2, hourFee: 1, economyFee: 1, minimumFee: 1 },
    });
    expect(f.stats).toEqual({ count: 70000, vsizeMB: 31, totalFeeBtc: 0.09, vBytesPerSec: 1200 });
    expect(f.txs?.[0].valueBtc).toBe(25);
    expect(f.fees?.fastest).toBe(3);
    expect(f.blocks).toBeUndefined();
  });
});

describe('coingecko', () => {
  it('maps global stats', () => {
    const g = mapGlobal(global as any);
    expect(g.totalMcap).toBeGreaterThan(1e11);
    expect(g.btcDominance).toBeGreaterThan(10);
  });
});

describe('ethereum', () => {
  it('maps fee history', () => {
    const f = mapFeeHistory(feeHistory as any);
    expect(f.baseFeeHistory).toHaveLength(5);
    expect(f.tipsWei[0]).toBeLessThanOrEqual(f.tipsWei[2]);
    expect(f.nextBaseFeeWei).toBeGreaterThan(0n);
  });
  it('filters whale ETH transfers', () => {
    const block = {
      number: '0x10', timestamp: '0x6b105477', gasUsed: '0x1', gasLimit: '0x2', baseFeePerGas: '0x1',
      transactions: [
        { hash: '0xa', from: '0x1', to: '0x2', value: '0x' + (300n * 10n ** 18n).toString(16) },
        { hash: '0xb', from: '0x1', to: '0x2', value: '0x' + (1n * 10n ** 18n).toString(16) },
      ],
    };
    const w = whaleEthTxs(block, 2000);
    expect(w).toHaveLength(1);
    expect(w[0]).toMatchObject({ asset: 'ETH', amount: 300, usd: 600_000 });
  });
  it('decodes large stablecoin Transfer logs', () => {
    const pad = (a: string) => '0x' + a.replace('0x', '').padStart(64, '0');
    const logs = [
      { address: '0xdAC17F958D2ee523a2206206994597C13D831ec7', topics: [TRANSFER_TOPIC, pad('0xaaaa'), pad('0xbbbb')], data: pad((5_000_000n * 10n ** 6n).toString(16)), transactionHash: '0xt1', blockTimestamp: '0x6b105477' },
      { address: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', topics: [TRANSFER_TOPIC, pad('0x1'), pad('0x2')], data: pad((10n * 10n ** 6n).toString(16)), transactionHash: '0xt2' },
    ];
    const out = mapStableLogs(logs);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ asset: 'USDT', amount: 5_000_000, from: '0x' + '0'.repeat(36) + 'aaaa' });
  });
});

describe('defillama', () => {
  it('maps stablecoins sorted by supply', () => {
    const s = mapStables(stables as any);
    expect(s[0].circulating).toBeGreaterThanOrEqual(s[1].circulating);
  });
  it('excludes CEX entries from protocols', () => {
    const p = mapProtocols([
      { name: 'Binance CEX', symbol: 'BNB', category: 'CEX', tvl: 1e11, change_1d: 0, change_7d: 0, chains: [] },
      { name: 'Aave', symbol: 'AAVE', category: 'Lending', tvl: 1e10, change_1d: 1, change_7d: 2, chains: ['Ethereum'] },
      { name: 'Dead', symbol: '-', category: 'Dexs', tvl: null, change_1d: null, change_7d: null, chains: [] },
    ]);
    expect(p.map((x) => x.name)).toEqual(['Aave']);
  });
});

describe('mergeWhales', () => {
  it('dedupes and sorts newest first', () => {
    const a = { chain: 'ETH' as const, asset: 'ETH', amount: 1, hash: 'x', ts: 1 };
    const b = { ...a, hash: 'y', ts: 2 };
    const merged = mergeWhales([a], [a, b]);
    expect(merged.map((w) => w.hash)).toEqual(['y', 'x']);
  });
});
