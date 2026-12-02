import { Panel } from '../shell/Panel';
import { statusFromTimestamp, useNow } from '../shell/StatusDot';
import { Sparkline } from './Sparkline';
import { useBtcDifficulty, useBtcHashrate } from '../../hooks/data';
import { useLive } from '../../store/live';
import { clsDelta, fmtHashrate, fmtInt, fmtPct, timeAgo } from '../../lib/format';

export function BtcNetwork({ idx, compact }: { idx?: number; compact?: boolean }) {
  const fees = useLive((s) => s.btcFees);
  const stats = useLive((s) => s.btcStats);
  const blocks = useLive((s) => s.btcBlocks);
  const last = useLive((s) => s.lastMsg.mempool);
  const btcUsd = useLive((s) => s.ticks.BTC?.price);
  const diff = useBtcDifficulty();
  const hash = useBtcHashrate();
  const now = useNow();
  // typical 1-in/2-out segwit tx ≈ 140 vB
  const txUsd = (satVb?: number) => (satVb && btcUsd ? ((satVb * 140) / 1e8) * btcUsd : undefined);

  return (
    <Panel
      id="btc"
      idx={idx}
      title="BTC NETWORK"
      sub={blocks[0] ? `HEIGHT ${fmtInt(blocks[0].height)}` : 'MEMPOOL.SPACE'}
      status={{ status: statusFromTimestamp(last, now, false, 60), updatedAt: last }}
    >
      <div className="section">FEE RATE (sat/vB) · ≈ $ PER TX</div>
      <div className="tiers">
        {([
          ['NEXT BLK', fees?.fastest],
          ['30 MIN', fees?.halfHour],
          ['1 HOUR', fees?.hour],
          ['ECONOMY', fees?.economy],
        ] as const).map(([l, v]) => (
          <div className="tier" key={l}>
            <div className="lbl">{l}</div>
            <div className="val">{v !== undefined ? (v < 10 ? v.toFixed(1) : Math.round(v)) : '—'}</div>
            <div className="unit">{txUsd(v) !== undefined ? `$${txUsd(v)!.toFixed(2)}` : ''}</div>
          </div>
        ))}
      </div>

      <div className={compact ? '' : 'cols'}>
        <div>
          <div className="section">MEMPOOL</div>
          <dl className="kv">
            <dt>UNCONFIRMED TX</dt>
            <dd>{fmtInt(stats?.count)}</dd>
            <dt>SIZE</dt>
            <dd>{stats ? `${stats.vsizeMB.toFixed(1)} MvB` : '—'}</dd>
            <dt>PENDING FEES</dt>
            <dd>{stats ? `${stats.totalFeeBtc.toFixed(3)} BTC` : '—'}</dd>
            <dt>INFLOW</dt>
            <dd>{stats ? `${fmtInt(stats.vBytesPerSec)} vB/s` : '—'}</dd>
          </dl>
        </div>
        <div>
          <div className="section">MINING</div>
          <dl className="kv">
            <dt>HASHRATE</dt>
            <dd>{fmtHashrate(hash.data?.current)}</dd>
            <dt>DIFF ADJ</dt>
            <dd className={clsDelta(diff.data?.changePct)}>{fmtPct(diff.data?.changePct)}</dd>
            <dt>EPOCH</dt>
            <dd>
              {diff.data ? `${diff.data.progressPct.toFixed(1)}% · ${fmtInt(diff.data.remainingBlocks)} blk left` : '—'}
            </dd>
            <dt>AVG BLOCK</dt>
            <dd>{diff.data ? `${(diff.data.avgBlockTimeSec / 60).toFixed(2)} min` : '—'}</dd>
          </dl>
          {diff.data && (
            <div className="bar" style={{ marginTop: 3 }} title="Difficulty epoch progress">
              <span style={{ width: `${diff.data.progressPct}%` }} />
            </div>
          )}
        </div>
      </div>
      {!compact && hash.data && (
        <>
          <div className="section">HASHRATE 1M</div>
          <Sparkline values={hash.data.series.map((h) => h.value)} height={44} color="#f7931a" />
        </>
      )}

      <div className="section">LATEST BLOCKS</div>
      <table className="t">
        <thead>
          <tr>
            <th>HEIGHT</th>
            <th>AGE</th>
            <th>TXS</th>
            <th>MED FEE</th>
            <th>SIZE MB</th>
            {!compact && <th>POOL</th>}
          </tr>
        </thead>
        <tbody>
          {blocks.slice(0, compact ? 4 : 12).map((b) => (
            <tr key={b.hash}>
              <td>
                <a className="amber" href={`https://mempool.space/block/${b.hash}`} target="_blank" rel="noreferrer">
                  {b.height}
                </a>
              </td>
              <td className="num muted">{timeAgo(b.timestamp, now)}</td>
              <td className="num">{fmtInt(b.txCount)}</td>
              <td className="num">{b.medianFee !== undefined ? b.medianFee.toFixed(1) : '—'}</td>
              <td className="num">{(b.size / 1e6).toFixed(2)}</td>
              {!compact && <td className="muted" style={{ textAlign: 'right' }}>{b.pool ?? '—'}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}
