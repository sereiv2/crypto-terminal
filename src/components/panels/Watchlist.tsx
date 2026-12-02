import { useEffect, useState } from 'react';
import { Panel } from '../shell/Panel';
import { statusFromTimestamp, useNow } from '../shell/StatusDot';
import { Flash } from '../shell/Flash';
import { useLive } from '../../store/live';
import { useUi } from '../../store/ui';
import { clsDelta, fmtCompact, fmtPct, fmtPrice } from '../../lib/format';

export function Watchlist({ idx }: { idx?: number }) {
  const watchlist = useUi((s) => s.watchlist);
  const symbol = useUi((s) => s.symbol);
  const setSymbol = useUi((s) => s.setSymbol);
  const removeWatch = useUi((s) => s.removeWatch);
  const ticks = useLive((s) => s.ticks);
  const lastMsg = useLive((s) => s.lastMsg.coinbase);
  const now = useNow();
  const [sel, setSel] = useState(() => Math.max(0, watchlist.indexOf(symbol)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'ArrowDown') setSel((i) => Math.min(i + 1, watchlist.length - 1));
      else if (e.key === 'ArrowUp') setSel((i) => Math.max(i - 1, 0));
      else if (e.key === 'Enter' && watchlist[sel]) setSymbol(watchlist[sel]);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [watchlist, sel, setSymbol]);

  return (
    <Panel
      id="watch"
      idx={idx}
      title="WATCHLIST"
      sub="↑↓ ENTER · W ADD <SYM>"
      status={{ status: statusFromTimestamp(lastMsg, now, false, 30), updatedAt: lastMsg }}
      flush
    >
      <table className="t">
        <thead>
          <tr>
            <th>SYM</th>
            <th>LAST</th>
            <th>CHG%</th>
            <th>HIGH</th>
            <th>LOW</th>
            <th>VOL 24H $</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {watchlist.map((s, i) => {
            const t = ticks[s];
            return (
              <tr key={s} className={`click ${i === sel ? 'sel' : ''}`} onClick={() => { setSel(i); setSymbol(s); }}>
                <td className="amber">{s === symbol ? '▶ ' : ''}{s}</td>
                <td className="num"><Flash value={t?.price}>{fmtPrice(t?.price)}</Flash></td>
                <td className={`num ${clsDelta(t?.changePct)}`}>{fmtPct(t?.changePct)}</td>
                <td className="num muted">{fmtPrice(t?.high24h)}</td>
                <td className="num muted">{fmtPrice(t?.low24h)}</td>
                <td className="num">{t ? fmtCompact(t.volume24h * t.price) : '—'}</td>
                <td>
                  <button className="dim" title={`Remove ${s}`} aria-label={`Remove ${s}`} onClick={(e) => { e.stopPropagation(); removeWatch(s); }}>
                    ×
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!watchlist.length && <div className="empty">EMPTY — TYPE "W ADD BTC"</div>}
    </Panel>
  );
}
