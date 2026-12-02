import { Panel } from '../shell/Panel';
import { queryStatus, useNow } from '../shell/StatusDot';
import { useChains, useDex, useProtocols, useStables } from '../../hooks/data';
import { clsDelta, fmtPct, fmtUsdCompact } from '../../lib/format';

export function DefiProtocols({ idx, compact }: { idx?: number; compact?: boolean }) {
  const q = useProtocols();
  const now = useNow();
  return (
    <Panel id="defi-protocols" idx={idx} title="DEFI PROTOCOLS" sub="TVL · DEFILLAMA" status={queryStatus([q], now, 900)} flush>
      <table className="t">
        <thead>
          <tr>
            <th>#</th>
            <th style={{ textAlign: 'left' }}>PROTOCOL</th>
            {!compact && <th style={{ textAlign: 'left' }}>CATEGORY</th>}
            <th>TVL</th>
            <th>1D</th>
            <th>7D</th>
          </tr>
        </thead>
        <tbody>
          {(q.data ?? []).slice(0, compact ? 15 : 40).map((p, i) => (
            <tr key={p.name} title={p.chains.slice(0, 8).join(', ')}>
              <td className="muted">{i + 1}</td>
              <td className="amber" style={{ textAlign: 'left' }}>{p.name}</td>
              {!compact && <td className="muted" style={{ textAlign: 'left' }}>{p.category}</td>}
              <td className="num">{fmtUsdCompact(p.tvl)}</td>
              <td className={`num ${clsDelta(p.change1d)}`}>{fmtPct(p.change1d, 1)}</td>
              <td className={`num ${clsDelta(p.change7d)}`}>{fmtPct(p.change7d, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

export function DefiChains({ idx }: { idx?: number }) {
  const q = useChains();
  const now = useNow();
  const data = q.data ?? [];
  const total = data.reduce((a, c) => a + c.tvl, 0);
  const max = data[0]?.tvl ?? 1;
  return (
    <Panel id="defi-chains" idx={idx} title="TVL BY CHAIN" sub={`TOP ${data.length} · Σ ${fmtUsdCompact(total)}`} status={queryStatus([q], now, 900)}>
      {data.map((c) => (
        <div className="hbar" key={c.name}>
          <span className="amber" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</span>
          <div className="bar"><span style={{ width: `${(c.tvl / max) * 100}%` }} /></div>
          <span className="num">{fmtUsdCompact(c.tvl)}</span>
        </div>
      ))}
    </Panel>
  );
}

export function DexAndStables({ idx, compact }: { idx?: number; compact?: boolean }) {
  const dex = useDex();
  const st = useStables();
  const now = useNow();
  const stTotal = (st.data ?? []).reduce((a, s) => a + s.circulating, 0);
  return (
    <Panel id="defi-dex" idx={idx} title="DEX VOLUME / STABLECOINS" sub="DEFILLAMA" status={queryStatus([dex, st], now, 900)}>
      <div className="row">
        <span className="muted">DEX 24H</span>
        <span className="big yellow" style={{ fontSize: 16 }}>{fmtUsdCompact(dex.data?.total24h)}</span>
        <span className={clsDelta(dex.data?.change1d)}>1D {fmtPct(dex.data?.change1d, 1)}</span>
        <span className={clsDelta(dex.data?.change7d)}>7D {fmtPct(dex.data?.change7d, 1)}</span>
      </div>
      <table className="t">
        <tbody>
          {(dex.data?.top ?? []).slice(0, compact ? 5 : 10).map((d) => (
            <tr key={d.name}>
              <td className="amber">{d.name}</td>
              <td className="num">{fmtUsdCompact(d.volume24h)}</td>
              <td className={`num ${clsDelta(d.change1d)}`}>{fmtPct(d.change1d, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="section">
        STABLECOIN SUPPLY <span className="muted" style={{ fontWeight: 400 }}>Σ {fmtUsdCompact(stTotal)}</span>
      </div>
      <table className="t">
        <thead>
          <tr>
            <th>COIN</th>
            <th>SUPPLY</th>
            <th>1D</th>
            <th>7D</th>
          </tr>
        </thead>
        <tbody>
          {(st.data ?? []).slice(0, compact ? 5 : 10).map((s) => (
            <tr key={s.symbol + s.name} title={s.name}>
              <td className="cyan">{s.symbol}</td>
              <td className="num">{fmtUsdCompact(s.circulating)}</td>
              <td className={`num ${clsDelta(s.change1d)}`}>{fmtPct(s.change1d, 2)}</td>
              <td className={`num ${clsDelta(s.change7d)}`}>{fmtPct(s.change7d, 2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

/** Compact one-panel DeFi summary for the MAIN screen. */
export function DefiSummary({ idx }: { idx?: number }) {
  const chains = useChains();
  const dex = useDex();
  const st = useStables();
  const protos = useProtocols();
  const now = useNow();
  const tvl = (chains.data ?? []).reduce((a, c) => a + c.tvl, 0);
  const stTotal = (st.data ?? []).reduce((a, s) => a + s.circulating, 0);
  return (
    <Panel id="defi-summary" idx={idx} title="DEFI" sub="TVL · DEX · STABLES" status={queryStatus([chains, dex, st, protos], now, 900)}>
      <dl className="kv">
        <dt>TVL (TOP CHAINS)</dt>
        <dd className="yellow">{fmtUsdCompact(tvl)}</dd>
        <dt>DEX VOL 24H</dt>
        <dd>
          {fmtUsdCompact(dex.data?.total24h)} <span className={clsDelta(dex.data?.change1d)}>{fmtPct(dex.data?.change1d, 1)}</span>
        </dd>
        <dt>STABLECOINS</dt>
        <dd>{fmtUsdCompact(stTotal)}</dd>
      </dl>
      <div className="section">TOP PROTOCOLS</div>
      <table className="t">
        <tbody>
          {(protos.data ?? []).slice(0, 8).map((p) => (
            <tr key={p.name}>
              <td className="amber">{p.name}</td>
              <td className="num">{fmtUsdCompact(p.tvl)}</td>
              <td className={`num ${clsDelta(p.change1d)}`}>{fmtPct(p.change1d, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="section">TOP CHAINS</div>
      <table className="t">
        <tbody>
          {(chains.data ?? []).slice(0, 5).map((c) => (
            <tr key={c.name}>
              <td className="amber">{c.name}</td>
              <td className="num">{fmtUsdCompact(c.tvl)}</td>
              <td className="num muted">{tvl ? ((c.tvl / tvl) * 100).toFixed(1) : '—'}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}
