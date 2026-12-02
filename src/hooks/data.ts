import { useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS, POLL } from '../api/endpoints';
import { reconnectingWs } from '../api/ws';
import { fetchCandles, fetchUsdProducts, mapTicker, productId, subscribeMsg } from '../api/coinbase';
import { fetchGlobal, fetchMarkets } from '../api/coingecko';
import { MEMPOOL_WANT, fetchBlocks, fetchDifficulty, fetchFees, fetchHashrate, parseWsFrame } from '../api/mempool';
import { fetchEthSnapshot, fetchRecentEthBlocks } from '../api/ethRpc';
import { fetchChains, fetchDex, fetchFearGreed, fetchProtocols, fetchStables } from '../api/defillama';
import { useUi } from '../store/ui';
import { useLive } from '../store/live';

// ---------- REST queries ----------

export const useProducts = () =>
  useQuery({ queryKey: ['cb-products'], queryFn: fetchUsdProducts, staleTime: 6 * 3600_000, retry: 3 });

export const useCandles = (symbol: string, tf: Parameters<typeof fetchCandles>[1]) =>
  useQuery({
    queryKey: ['candles', symbol, tf],
    queryFn: () => fetchCandles(symbol, tf),
    refetchInterval: tf === '1m' ? 20_000 : 60_000,
  });

export const useMarkets = () => useQuery({ queryKey: ['cg-markets'], queryFn: fetchMarkets, refetchInterval: POLL.coingeckoMs });
export const useGlobal = () => useQuery({ queryKey: ['cg-global'], queryFn: fetchGlobal, refetchInterval: POLL.coingeckoMs });
export const useFearGreed = () => useQuery({ queryKey: ['fng'], queryFn: fetchFearGreed, refetchInterval: POLL.fngMs });

export const useBtcDifficulty = () =>
  useQuery({ queryKey: ['btc-diff'], queryFn: fetchDifficulty, refetchInterval: POLL.btcRestMs });
export const useBtcHashrate = () =>
  useQuery({ queryKey: ['btc-hash'], queryFn: fetchHashrate, refetchInterval: 10 * 60_000 });

export const useEthSnapshot = () =>
  useQuery({
    queryKey: ['eth-snapshot'],
    queryFn: () => fetchEthSnapshot(useLive.getState().ticks.ETH?.price),
    refetchInterval: POLL.ethMs,
  });

export const useProtocols = () => useQuery({ queryKey: ['llama-protocols'], queryFn: fetchProtocols, refetchInterval: POLL.defiMs });
export const useChains = () => useQuery({ queryKey: ['llama-chains'], queryFn: fetchChains, refetchInterval: POLL.defiMs });
export const useDex = () => useQuery({ queryKey: ['llama-dex'], queryFn: fetchDex, refetchInterval: POLL.defiMs });
export const useStables = () => useQuery({ queryKey: ['llama-stables'], queryFn: fetchStables, refetchInterval: POLL.defiMs });

// ---------- Live feeds (mounted once in App) ----------

export function useLiveFeeds() {
  const watchlist = useUi((s) => s.watchlist);
  const chartSymbol = useUi((s) => s.symbol);
  const { data: products } = useProducts();

  const wanted = useMemo(() => {
    const all = Array.from(new Set(['BTC', 'ETH', chartSymbol, ...watchlist]));
    return products ? all.filter((s) => products.has(s)) : ['BTC', 'ETH'];
  }, [watchlist, chartSymbol, products]);

  const wantedRef = useRef(wanted);
  const subscribed = useRef<Set<string>>(new Set());
  const cbRef = useRef<ReturnType<typeof reconnectingWs> | null>(null);

  // Coinbase ticker websocket
  useEffect(() => {
    const live = useLive.getState();
    const ws = reconnectingWs({
      url: ENDPOINTS.coinbaseWs,
      idleTimeoutMs: 45_000,
      onOpenMessages: () => {
        subscribed.current = new Set(wantedRef.current);
        return [subscribeMsg(wantedRef.current)];
      },
      onMessage: (m) => {
        const t = mapTicker(m);
        if (t) useLive.getState().pushTick(t);
      },
      onStatus: (s) => live.setWsState('coinbase', s),
    });
    cbRef.current = ws;
    return () => ws.close();
  }, []);

  // Diff subscriptions when the wanted set changes
  useEffect(() => {
    wantedRef.current = wanted;
    const cur = subscribed.current;
    const add = wanted.filter((s) => !cur.has(s));
    const remove = [...cur].filter((s) => !wanted.includes(s));
    if (add.length) cbRef.current?.send(subscribeMsg(add));
    if (remove.length) cbRef.current?.send({ type: 'unsubscribe', product_ids: remove.map(productId), channels: ['ticker'] });
    subscribed.current = new Set(wanted);
  }, [wanted]);

  // mempool.space websocket + REST bootstrap
  useEffect(() => {
    const live = useLive.getState();
    fetchFees().then((fees) => useLive.getState().pushMempool({ fees })).catch(() => {});
    fetchBlocks().then((blocks) => useLive.getState().pushMempool({ blocks })).catch(() => {});
    const ws = reconnectingWs({
      url: ENDPOINTS.mempoolWs,
      idleTimeoutMs: 60_000,
      onOpenMessages: () => [MEMPOOL_WANT],
      onMessage: (m) => useLive.getState().pushMempool(parseWsFrame(m)),
      onStatus: (s) => live.setWsState('mempool', s),
    });
    return () => ws.close();
  }, []);

  // ETH block backfill (once)
  useEffect(() => {
    fetchRecentEthBlocks(12)
      .then((bs) => bs.forEach((b) => useLive.getState().pushEthBlock(b)))
      .catch(() => {});
  }, []);

  // ETH snapshot -> live store (blocks + whales)
  const eth = useEthSnapshot();
  useEffect(() => {
    if (!eth.data) return;
    const live = useLive.getState();
    live.pushEthBlock(eth.data.block);
    live.pushWhales(eth.data.whales);
  }, [eth.data]);
}
