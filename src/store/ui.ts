import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_WATCHLIST } from '../api/endpoints';
import type { Timeframe } from '../api/coinbase';

export type View = 'MAIN' | 'HELP' | 'MKT' | 'BTC' | 'ETH' | 'DEFI' | 'WHALE' | 'WATCH';

export const VIEWS: { key: string; view: View; label: string }[] = [
  { key: 'F1', view: 'HELP', label: 'HELP' },
  { key: 'F2', view: 'MKT', label: 'MKT' },
  { key: 'F3', view: 'BTC', label: 'BTC NET' },
  { key: 'F4', view: 'ETH', label: 'ETH NET' },
  { key: 'F5', view: 'DEFI', label: 'DEFI' },
  { key: 'F6', view: 'WHALE', label: 'WHALE' },
  { key: 'F7', view: 'MAIN', label: 'MAIN' },
  { key: 'F8', view: 'WATCH', label: 'WATCH' },
];

interface UiState {
  view: View;
  symbol: string;
  timeframe: Timeframe;
  watchlist: string[];
  maximized: string | null;
  message: { text: string; kind: 'info' | 'error' } | null;
  setView: (v: View) => void;
  setSymbol: (s: string) => void;
  setTimeframe: (t: Timeframe) => void;
  addWatch: (s: string) => void;
  removeWatch: (s: string) => void;
  setMaximized: (id: string | null) => void;
  flash: (text: string, kind?: 'info' | 'error') => void;
}

let flashTimer: ReturnType<typeof setTimeout> | undefined;

export const useUi = create<UiState>()(
  persist(
    (set) => ({
      view: 'MAIN',
      symbol: 'BTC',
      timeframe: '1h',
      watchlist: DEFAULT_WATCHLIST,
      maximized: null,
      message: null,
      setView: (view) => set({ view, maximized: null }),
      setSymbol: (symbol) => set({ symbol: symbol.toUpperCase() }),
      setTimeframe: (timeframe) => set({ timeframe }),
      addWatch: (s) =>
        set((st) => ({ watchlist: st.watchlist.includes(s) ? st.watchlist : [...st.watchlist, s.toUpperCase()] })),
      removeWatch: (s) => set((st) => ({ watchlist: st.watchlist.filter((w) => w !== s.toUpperCase()) })),
      setMaximized: (maximized) => set({ maximized }),
      flash: (text, kind = 'info') => {
        clearTimeout(flashTimer);
        set({ message: { text, kind } });
        flashTimer = setTimeout(() => set({ message: null }), 4000);
      },
    }),
    {
      name: 'chainterm-ui',
      partialize: (s) => ({ view: s.view, symbol: s.symbol, timeframe: s.timeframe, watchlist: s.watchlist }),
    },
  ),
);
