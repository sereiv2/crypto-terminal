import { TIMEFRAMES, type Timeframe } from '../api/coinbase';
import type { View } from '../store/ui';

export type Action =
  | { type: 'view'; view: View }
  | { type: 'chart'; symbol: string; timeframe?: Timeframe }
  | { type: 'timeframe'; timeframe: Timeframe }
  | { type: 'watchAdd'; symbol: string }
  | { type: 'watchRemove'; symbol: string }
  | { type: 'error'; message: string };

const VIEW_ALIASES: Record<string, View> = {
  HELP: 'HELP',
  H: 'HELP',
  '?': 'HELP',
  MAIN: 'MAIN',
  HOME: 'MAIN',
  MKT: 'MKT',
  TOP: 'MKT',
  MOV: 'MKT',
  MOVERS: 'MKT',
  DEFI: 'DEFI',
  TVL: 'DEFI',
  DEX: 'DEFI',
  STABLE: 'DEFI',
  STABLES: 'DEFI',
  WHALE: 'WHALE',
  WHALES: 'WHALE',
  WH: 'WHALE',
  FLOW: 'WHALE',
  WATCH: 'WATCH',
  W: 'WATCH',
  WL: 'WATCH',
  GAS: 'ETH',
  MEMPOOL: 'BTC',
  FEES: 'BTC',
  HASH: 'BTC',
};

/** Second-word suffixes that turn a chain symbol into its network view. */
const NET_SUFFIX: Record<string, Record<string, View>> = {
  BTC: { NET: 'BTC', MEMPOOL: 'BTC', FEES: 'BTC', FEE: 'BTC', CHAIN: 'BTC', HASH: 'BTC' },
  ETH: { NET: 'ETH', GAS: 'ETH', CHAIN: 'ETH', BURN: 'ETH' },
};

const tfLookup = (s: string): Timeframe | undefined =>
  (Object.keys(TIMEFRAMES) as Timeframe[]).find((k) => k.toUpperCase() === s.toUpperCase());

const SYMBOL_RE = /^[A-Z0-9]{2,10}$/;

/**
 * Parse a terminal command line into an Action.
 *
 * Grammar (case-insensitive, trailing `<GO>`/`GO` optional):
 *   HELP | MAIN | MKT | DEFI | WHALE | WATCH | GAS | MEMPOOL   -> switch view
 *   <SYM> [TF]                       -> chart a symbol, e.g. `SOL`, `ETH 5m`
 *   BTC NET | BTC MEMPOOL | ETH GAS  -> chain network views
 *   TF <tf>                          -> change chart timeframe
 *   W ADD <SYM> | W RM <SYM>         -> edit watchlist
 */
export function parseCommand(input: string, knownSymbols?: Set<string>): Action {
  const tokens = input
    .toUpperCase()
    .replace(/<GO>/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t && t !== 'GO');
  if (!tokens.length) return { type: 'error', message: 'EMPTY COMMAND' };
  const [a, b, c] = tokens;

  if ((a === 'W' || a === 'WL' || a === 'WATCH') && b) {
    if (!c) return { type: 'error', message: `USAGE: W ${b} <SYMBOL>` };
    if (b === 'ADD' || b === '+') return symbolAction(c, knownSymbols, (s) => ({ type: 'watchAdd', symbol: s }));
    if (b === 'RM' || b === 'DEL' || b === '-') return { type: 'watchRemove', symbol: c };
    return { type: 'error', message: `UNKNOWN WATCH OP ${b}` };
  }

  if (a === 'TF') {
    const tf = b && tfLookup(b);
    return tf ? { type: 'timeframe', timeframe: tf } : { type: 'error', message: `TIMEFRAMES: ${Object.keys(TIMEFRAMES).join(' ')}` };
  }

  if (b && NET_SUFFIX[a]?.[b]) return { type: 'view', view: NET_SUFFIX[a][b] };

  if (!b && VIEW_ALIASES[a]) return { type: 'view', view: VIEW_ALIASES[a] };

  const tf = b ? tfLookup(b) : undefined;
  if (b && !tf) return { type: 'error', message: `UNKNOWN COMMAND: ${tokens.join(' ')}` };
  return symbolAction(a, knownSymbols, (s) => ({ type: 'chart', symbol: s, ...(tf ? { timeframe: tf } : {}) }));
}

function symbolAction(sym: string, known: Set<string> | undefined, make: (s: string) => Action): Action {
  if (!SYMBOL_RE.test(sym)) return { type: 'error', message: `INVALID SYMBOL ${sym}` };
  if (known && known.size && !known.has(sym)) return { type: 'error', message: `NO USD MARKET FOR ${sym}` };
  return make(sym);
}
