import { Panel } from '../shell/Panel';
import { queryStatus, useNow } from '../shell/StatusDot';
import { Sparkline } from './Sparkline';
import { useFearGreed, useGlobal, useMarkets } from '../../hooks/data';
import { useUi } from '../../store/ui';
import { clsDelta, fmtPct, fmtPrice, fmtUsdCompact } from '../../lib/format';
import type { MarketCoin } from '../../api/coingecko';

function MoverTable({ rows, title }: { rows: MarketCoin[]; title: string }) {
  const setSymbol = useUi((s) => s.setSymbol);
  return (
    <div>
      <div className="section">{title}</div>
      <table className="t">
        <tbody>
          {rows.map((c) => (
            <tr key={c.id} className="click" onClick={() => setSymbol(c.symbol)} title={c.name}>
              <td className="amber">{c.symbol}</td>
              <td className="num">{fmtPrice(c.price)}</td>
              <td className={`num ${clsDelta(c.change24h)}`}>{fmtPct(c.change24h, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Movers({ idx, compact }: { idx?: number; compact?: boolean }) {
  const markets = useMarkets();
  const global = useGlobal();
  const fng = useFearGreed();
  const now = useNow();
  const g = global.data;
  const sorted = [...(markets.data ?? [])].filter((c) => !['USDT', 'USDC', 'DAI', 'USDE', 'FDUSD', 'USDS'].includes(c.symbol));
  sorted.sort((a, b) => b.change24h - a.change24h);
  const n = compact ? 6 : 12;
  const gainers = sorted.slice(0, n);
  const losers = sorted.slice(-n).reverse();

  return (
    <Panel id="movers" idx={idx} title="MARKET / MOVERS" sub="TOP 100 · COINGECKO" status={queryStatus([markets, global], now, 300)}>
      <dl className="kv">
        <dt>TOTAL MCAP</dt>
        <dd>
          {fmtUsdCompact(g?.totalMcap)} <span className={clsDelta(g?.mcapChange24h)}>{fmtPct(g?.mcapChange24h)}</span>
        </dd>
        <dt>24H VOLUME</dt>
        <dd>{fmtUsdCompact(g?.totalVolume)}</dd>
        <dt>DOMINANCE</dt>
        <dd>
          <span style={{ color: '#f7931a' }}>BTC {g?.btcDominance.toFixed(1) ?? '—'}%</span>{' '}
          <span style={{ color: '#8c9eff' }}>ETH {g?.ethDominance.toFixed(1) ?? '—'}%</span>{' '}
          <span className="cyan">STBL {g?.stableDominance.toFixed(1) ?? '—'}%</span>
        </dd>
      </dl>
      {fng.data && (
        <>
          <div className="section">FEAR &amp; GREED</div>
          <div className="gauge">
            <span className="big yellow" style={{ fontSize: 16 }}>{fng.data.value}</span>
            <span style={{ width: 90 }}>{fng.data.label.toUpperCase()}</span>
            <div className="meter"><i style={{ left: `${fng.data.value}%` }} /></div>
          </div>
          {!compact && <Sparkline values={fng.data.history.map((h) => h.value)} height={30} color="var(--yellow)" />}
        </>
      )}
      <div className="cols">
        <MoverTable rows={gainers} title="▲ GAINERS 24H" />
        <MoverTable rows={losers} title="▼ LOSERS 24H" />
      </div>
    </Panel>
  );
}
