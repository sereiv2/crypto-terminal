import { useEffect, type ReactNode } from 'react';
import { TopBar } from './components/shell/TopBar';
import { TickerTape } from './components/shell/TickerTape';
import { FunctionKeyBar } from './components/shell/FunctionKeyBar';
import { PriceChart } from './components/panels/PriceChart';
import { BtcNetwork } from './components/panels/BtcNetwork';
import { EthNetwork } from './components/panels/EthNetwork';
import { WhaleFeed } from './components/panels/WhaleFeed';
import { Movers } from './components/panels/Movers';
import { Watchlist } from './components/panels/Watchlist';
import { DefiChains, DefiProtocols, DefiSummary, DexAndStables } from './components/panels/Defi';
import { Help } from './components/panels/Help';
import { useLiveFeeds } from './hooks/data';
import { useUi, type View } from './store/ui';

/** Each screen: grid class + panels (ids in order, for Shift+N maximize). */
const SCREENS: Record<View, { grid: string; ids: string[]; render: () => ReactNode }> = {
  MAIN: {
    grid: 'main',
    ids: ['chart', 'btc', 'eth', 'whale-all', 'defi-summary', 'movers'],
    render: () => (
      <>
        <PriceChart idx={1} />
        <BtcNetwork idx={2} compact />
        <EthNetwork idx={3} compact />
        <WhaleFeed idx={4} compact />
        <DefiSummary idx={5} />
        <Movers idx={6} compact />
      </>
    ),
  },
  MKT: {
    grid: 'two',
    ids: ['chart', 'watch', 'movers'],
    render: () => (
      <>
        <PriceChart idx={1} />
        <Watchlist idx={2} />
        <Movers idx={3} />
      </>
    ),
  },
  BTC: {
    grid: 'two',
    ids: ['btc', 'whale-BTC', 'chart-BTC'],
    render: () => (
      <>
        <BtcNetwork idx={1} />
        <WhaleFeed idx={2} chain="BTC" />
        <PriceChart idx={3} symbol="BTC" />
      </>
    ),
  },
  ETH: {
    grid: 'two',
    ids: ['eth', 'whale-ETH', 'chart-ETH'],
    render: () => (
      <>
        <EthNetwork idx={1} />
        <WhaleFeed idx={2} chain="ETH" />
        <PriceChart idx={3} symbol="ETH" />
      </>
    ),
  },
  DEFI: {
    grid: 'two',
    ids: ['defi-protocols', 'defi-chains', 'defi-dex'],
    render: () => (
      <>
        <DefiProtocols idx={1} />
        <DefiChains idx={2} />
        <DexAndStables idx={3} />
      </>
    ),
  },
  WHALE: { grid: 'single', ids: ['whale-all'], render: () => <WhaleFeed idx={1} /> },
  WATCH: {
    grid: 'two',
    ids: ['watch', 'chart', 'movers'],
    render: () => (
      <>
        <Watchlist idx={1} />
        <PriceChart idx={2} />
        <Movers idx={3} compact />
      </>
    ),
  },
  HELP: { grid: 'single', ids: ['help'], render: () => <Help idx={1} /> },
};

export default function App() {
  useLiveFeeds();
  const view = useUi((s) => s.view);
  const screen = SCREENS[view] ?? SCREENS.MAIN;

  // Shift+1..9 maximizes the Nth panel on the current screen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.shiftKey || (e.target as HTMLElement).tagName === 'INPUT') return;
      const m = /^Digit([1-9])$/.exec(e.code);
      if (!m) return;
      const id = screen.ids[+m[1] - 1];
      if (!id) return;
      e.preventDefault();
      const st = useUi.getState();
      st.setMaximized(st.maximized === id ? null : id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);

  return (
    <div className="app">
      <TopBar />
      <TickerTape />
      <main className={`grid ${screen.grid}`} key={view}>
        {screen.render()}
      </main>
      <FunctionKeyBar />
    </div>
  );
}
