import { useLive } from '../../store/live';
import { useUi } from '../../store/ui';
import { clsDelta, fmtPct, fmtPrice } from '../../lib/format';

export function TickerTape() {
  const watchlist = useUi((s) => s.watchlist);
  const setSymbol = useUi((s) => s.setSymbol);
  const ticks = useLive((s) => s.ticks);
  const items = watchlist.map((s) => ticks[s]).filter(Boolean);
  if (!items.length) return <div className="tape"><div className="tape-track muted">&nbsp;CONNECTING TO PRICE FEED…</div></div>;
  const row = items.map((t) => (
    <button key={t.symbol} className="tape-item" onClick={() => setSymbol(t.symbol)}>
      <b>{t.symbol}</b>
      <span className="num">{fmtPrice(t.price)}</span>
      <span className={clsDelta(t.changePct)}>{fmtPct(t.changePct)}</span>
    </button>
  ));
  // Duplicate the row so the CSS marquee loops seamlessly.
  return (
    <div className="tape" aria-label="Ticker tape">
      <div className="tape-track">
        {row}
        <span aria-hidden style={{ display: 'contents' }}>{row}</span>
      </div>
    </div>
  );
}
