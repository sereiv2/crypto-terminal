import { Panel } from '../shell/Panel';
import { statusFromTimestamp, useNow } from '../shell/StatusDot';
import { useLive } from '../../store/live';
import { THRESHOLDS } from '../../api/endpoints';
import { fmtCompact, fmtUsdCompact, shortHash, timeAgo } from '../../lib/format';

const txUrl = (chain: 'BTC' | 'ETH', hash: string) =>
  chain === 'BTC' ? `https://mempool.space/tx/${hash}` : `https://etherscan.io/tx/${hash}`;

export function WhaleFeed({ idx, chain, compact }: { idx?: number; chain?: 'BTC' | 'ETH'; compact?: boolean }) {
  const raw = useLive((s) => s.whales);
  const btcUsd = useLive((s) => s.ticks.BTC?.price);
  const ethUsd = useLive((s) => s.ticks.ETH?.price);
  // Fill in USD for transfers seen before the first price tick arrived.
  const all = raw.map((w) =>
    w.usd !== undefined ? w : { ...w, usd: w.asset === 'BTC' && btcUsd ? w.amount * btcUsd : w.asset === 'ETH' && ethUsd ? w.amount * ethUsd : undefined },
  );
  const lastBtc = useLive((s) => s.lastMsg.mempool);
  const now = useNow();
  const rows = chain ? all.filter((w) => w.chain === chain) : all;
  const total = rows.reduce((a, w) => a + (w.usd ?? 0), 0);

  return (
    <Panel
      id={`whale-${chain ?? 'all'}`}
      idx={idx}
      title={chain ? `${chain} WHALE FLOW` : 'WHALE FLOW'}
      sub={`≥${THRESHOLDS.btcWhale} BTC · ≥${THRESHOLDS.ethWhale} ETH · ≥$${fmtCompact(THRESHOLDS.stableWhaleUsd, 0)} STBL · Σ ${fmtUsdCompact(total)}`}
      status={{ status: statusFromTimestamp(lastBtc, now, false, 60), updatedAt: lastBtc }}
      flush
    >
      <table className="t">
        <thead>
          <tr>
            <th>AGE</th>
            <th style={{ textAlign: 'left' }}>ASSET</th>
            <th>AMOUNT</th>
            <th>USD</th>
            {!compact && <th style={{ textAlign: 'left' }}>FROM → TO</th>}
            <th>TX</th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, compact ? 40 : 200).map((w) => (
            <tr key={`${w.hash}-${w.asset}-${w.amount}`}>
              <td className="muted">{timeAgo(w.ts, now)}</td>
              <td>
                <span className={`tag ${w.asset.toLowerCase()}`}>{w.asset}</span>
              </td>
              <td className="num">{fmtCompact(w.amount, w.amount >= 1000 ? 2 : 1)}</td>
              <td className={`num ${(w.usd ?? 0) >= 10_000_000 ? 'yellow' : ''}`}>{fmtUsdCompact(w.usd)}</td>
              {!compact && (
                <td className="muted">
                  {w.from ? `${shortHash(w.from)} → ${w.to ? shortHash(w.to) : 'contract'}` : 'mempool'}
                </td>
              )}
              <td className="num">
                <a className="cyan" href={txUrl(w.chain, w.hash)} target="_blank" rel="noreferrer">
                  {shortHash(w.hash, 6, 4)}
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <div className="empty">LISTENING FOR LARGE TRANSFERS…</div>}
    </Panel>
  );
}
