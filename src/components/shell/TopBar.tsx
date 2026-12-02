import { useRef, useState, useEffect } from 'react';
import { parseCommand } from '../../commands/parser';
import { useUi } from '../../store/ui';
import { useLive } from '../../store/live';
import { useProducts } from '../../hooks/data';
import { utcClock } from '../../lib/format';
import { statusFromTimestamp, useNow, StatusDot } from './StatusDot';

export function TopBar() {
  const [cmd, setCmd] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [hIdx, setHIdx] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const ui = useUi();
  const { data: products } = useProducts();
  const now = useNow();
  const lastMsg = useLive((s) => s.lastMsg);
  const wsState = useLive((s) => s.wsState);

  // Any printable key while not typing in an input focuses the command line.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length === 1 && /[a-z0-9]/i.test(e.key)) inputRef.current?.focus();
      if (e.key === '/' ) { e.preventDefault(); inputRef.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const run = () => {
    const text = cmd.trim();
    if (!text) return;
    setHistory((h) => [text, ...h.filter((x) => x !== text)].slice(0, 30));
    setHIdx(-1);
    setCmd('');
    const a = parseCommand(text, products);
    switch (a.type) {
      case 'view':
        ui.setView(a.view);
        break;
      case 'chart':
        ui.setSymbol(a.symbol);
        if (a.timeframe) ui.setTimeframe(a.timeframe);
        if (ui.view !== 'MAIN') ui.setView('MKT');
        ui.flash(`CHART ${a.symbol}-USD ${a.timeframe ?? ''}`);
        break;
      case 'timeframe':
        ui.setTimeframe(a.timeframe);
        break;
      case 'watchAdd':
        ui.addWatch(a.symbol);
        ui.flash(`ADDED ${a.symbol} TO WATCHLIST`);
        break;
      case 'watchRemove':
        ui.removeWatch(a.symbol);
        ui.flash(`REMOVED ${a.symbol}`);
        break;
      case 'error':
        ui.flash(a.message, 'error');
        break;
    }
  };

  const feed = (id: 'coinbase' | 'mempool', label: string) => {
    const st = wsState[id] !== 'open' && !lastMsg[id] ? 'load' : statusFromTimestamp(lastMsg[id], now, wsState[id] === 'closed', 30);
    return (
      <span title={`${label} websocket: ${wsState[id]}`}>
        <span className="muted">{label} </span>
        <StatusDot info={{ status: st, updatedAt: 0 }} now={now} />
      </span>
    );
  };

  return (
    <div className="topbar">
      <span className="brand">CHAIN//TERM</span>
      <form
        className="cmd"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        <label htmlFor="cmd">CMD&gt;</label>
        <input
          id="cmd"
          ref={inputRef}
          value={cmd}
          autoComplete="off"
          spellCheck={false}
          placeholder="TYPE A COMMAND — e.g. SOL · ETH GAS · BTC NET · DEFI · W ADD AVAX · HELP"
          onChange={(e) => setCmd(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' && history.length) {
              e.preventDefault();
              const i = Math.min(hIdx + 1, history.length - 1);
              setHIdx(i);
              setCmd(history[i]);
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              const i = hIdx - 1;
              setHIdx(Math.max(-1, i));
              setCmd(i >= 0 ? history[i] : '');
            } else if (e.key === 'Escape') {
              setCmd('');
              inputRef.current?.blur();
            }
          }}
        />
        <button type="submit" className="go">
          &lt;GO&gt;
        </button>
        {ui.message && <span className={`cmd-msg ${ui.message.kind}`}>{ui.message.text}</span>}
      </form>
      <div className="feeds">
        {feed('coinbase', 'PX')}
        {feed('mempool', 'BTC')}
      </div>
      <span className="clock">{utcClock(new Date(now))} UTC</span>
    </div>
  );
}
