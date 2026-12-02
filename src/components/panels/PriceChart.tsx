import { useEffect, useRef } from 'react';
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts';
import { Panel } from '../shell/Panel';
import { queryStatus, useNow } from '../shell/StatusDot';
import { Flash } from '../shell/Flash';
import { useCandles } from '../../hooks/data';
import { useUi } from '../../store/ui';
import { useLive } from '../../store/live';
import { TIMEFRAMES, type Timeframe } from '../../api/coinbase';
import { clsDelta, fmtCompact, fmtPct, fmtPrice } from '../../lib/format';

const UP = '#22d36b';
const DOWN = '#ff4747';

/** `symbol` pins the chart to a coin (e.g. ETH on the ETH screen); otherwise it follows the selected symbol. */
export function PriceChart({ idx, symbol: pinned }: { idx?: number; symbol?: string }) {
  const selected = useUi((s) => s.symbol);
  const symbol = pinned ?? selected;
  const tf = useUi((s) => s.timeframe);
  const setTf = useUi((s) => s.setTimeframe);
  const tick = useLive((s) => s.ticks[symbol]);
  const q = useCandles(symbol, tf);
  const now = useNow();

  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<IChartApi | null>(null);
  const candles = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const vol = useRef<ISeriesApi<'Histogram'> | null>(null);
  const last = useRef<{ time: number; open: number; high: number; low: number; close: number } | null>(null);

  // create chart once
  useEffect(() => {
    if (!el.current) return;
    const c = createChart(el.current, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: '#05070a' },
        textColor: '#7d8794',
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: 11,
        attributionLogo: false,
      },
      grid: { vertLines: { color: '#10161d' }, horzLines: { color: '#10161d' } },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: '#2c3642' },
      timeScale: { borderColor: '#2c3642', timeVisible: true, secondsVisible: false },
    });
    candles.current = c.addSeries(CandlestickSeries, {
      upColor: UP,
      downColor: DOWN,
      borderUpColor: UP,
      borderDownColor: DOWN,
      wickUpColor: UP,
      wickDownColor: DOWN,
    });
    vol.current = c.addSeries(HistogramSeries, {
      priceScaleId: 'vol',
      priceFormat: { type: 'volume' },
      lastValueVisible: false,
      priceLineVisible: false,
    });
    c.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    chart.current = c;
    return () => {
      c.remove();
      chart.current = null;
    };
  }, []);

  // drop streaming state from the previous symbol/timeframe (must run before the load effect)
  useEffect(() => {
    last.current = null;
    candles.current?.setData([]);
    vol.current?.setData([]);
  }, [symbol, tf]);

  // load candles
  useEffect(() => {
    if (!q.data || !candles.current || !vol.current) return;
    candles.current.setData(q.data.map((d) => ({ ...d, time: d.time as UTCTimestamp })));
    vol.current.setData(
      q.data.map((d) => ({
        time: d.time as UTCTimestamp,
        value: d.volume,
        color: d.close >= d.open ? 'rgba(34,211,107,0.35)' : 'rgba(255,71,71,0.35)',
      })),
    );
    last.current = q.data.at(-1) ?? null;
  }, [q.data]);

  // fit when symbol/timeframe changes
  useEffect(() => {
    if (q.data) chart.current?.timeScale().fitContent();
  }, [symbol, tf, q.data === undefined]); // eslint-disable-line react-hooks/exhaustive-deps

  // stream live price into the last candle
  useEffect(() => {
    if (!tick || !candles.current || !last.current) return;
    const step = TIMEFRAMES[tf];
    const bucket = Math.floor(tick.ts / 1000 / step) * step;
    const l = last.current;
    const next =
      bucket > l.time
        ? { time: bucket, open: l.close, high: tick.price, low: tick.price, close: tick.price }
        : { ...l, high: Math.max(l.high, tick.price), low: Math.min(l.low, tick.price), close: tick.price };
    last.current = next;
    candles.current.update({ ...next, time: next.time as UTCTimestamp });
  }, [tick, tf]);

  const status = queryStatus([q], now);
  return (
    <Panel
      id={pinned ? `chart-${pinned}` : 'chart'}
      idx={idx}
      title={`${symbol}-USD`}
      sub="COINBASE · CANDLES"
      status={status}
      flush
      actions={
        <span className="tf-btns" role="group" aria-label="Timeframe">
          {(Object.keys(TIMEFRAMES) as Timeframe[]).map((k) => (
            <button key={k} className={k === tf ? 'on' : ''} onClick={() => setTf(k)}>
              {k}
            </button>
          ))}
        </span>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <div className="quote-strip">
          <Flash value={tick?.price} className="big yellow">
            {fmtPrice(tick?.price ?? last.current?.close)}
          </Flash>
          <span className={`big ${clsDelta(tick?.changePct)}`} style={{ fontSize: 14 }}>
            {fmtPct(tick?.changePct)}
          </span>
          <span><span className="k">H</span><span className="num">{fmtPrice(tick?.high24h)}</span></span>
          <span><span className="k">L</span><span className="num">{fmtPrice(tick?.low24h)}</span></span>
          <span><span className="k">VOL</span><span className="num">{fmtCompact(tick?.volume24h)}</span></span>
          <span><span className="k">BID</span><span className="num up">{fmtPrice(tick?.bid)}</span></span>
          <span><span className="k">ASK</span><span className="num down">{fmtPrice(tick?.ask)}</span></span>
        </div>
        <div style={{ flex: 1, minHeight: 0 }}>
          <div ref={el} className="chart-wrap" />
        </div>
      </div>
    </Panel>
  );
}
