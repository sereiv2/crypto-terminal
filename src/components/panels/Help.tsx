import { Panel } from '../shell/Panel';
import { THRESHOLDS } from '../../api/endpoints';

const CMDS: [string, string][] = [
  ['<SYM>', 'Chart a coin vs USD — e.g. SOL, AVAX, PEPE'],
  ['<SYM> <TF>', 'Chart with timeframe — e.g. ETH 5m, BTC 1D'],
  ['TF <TF>', 'Change chart timeframe: 1m 5m 15m 1h 6h 1D'],
  ['BTC NET · MEMPOOL · FEES', 'Bitcoin network: fees, mempool, mining, blocks'],
  ['ETH GAS · ETH NET', 'Ethereum gas tiers, base fee trend, blocks, burn'],
  ['DEFI · TVL · DEX', 'DeFi protocols, chain TVL, DEX volume, stablecoins'],
  ['WHALE · WH', 'Large BTC / ETH / USDT / USDC transfers'],
  ['MKT · TOP', 'Chart + watchlist + movers'],
  ['W ADD <SYM> · W RM <SYM>', 'Edit watchlist (saved in this browser)'],
  ['MAIN · HOME', 'Overview screen'],
];

const KEYS: [string, string][] = [
  ['F1 … F8', 'Switch screens (see bottom bar)'],
  ['/ or any letter', 'Focus the command line'],
  ['ENTER', 'Run command (same as <GO>)'],
  ['↑ ↓ in command line', 'Command history'],
  ['↑ ↓ ENTER on watchlist', 'Select and chart a symbol'],
  ['ESC', 'Restore maximized panel / back to MAIN'],
  ['Click panel title', 'Maximize panel'],
];

export function Help({ idx }: { idx?: number }) {
  return (
    <Panel id="help" idx={idx} title="HELP" sub="COMMANDS · KEYS · DATA SOURCES">
      <div className="help">
        <h3>COMMANDS</h3>
        <table><tbody>{CMDS.map(([c, d]) => <tr key={c}><td><code>{c}</code></td><td>{d}</td></tr>)}</tbody></table>
        <h3>KEYBOARD</h3>
        <table><tbody>{KEYS.map(([c, d]) => <tr key={c}><td><code>{c}</code></td><td>{d}</td></tr>)}</tbody></table>
        <h3>DATA SOURCES (FREE, NO KEYS)</h3>
        <table>
          <tbody>
            <tr><td><code>Coinbase Exchange</code></td><td>Live ticker websocket, candles</td></tr>
            <tr><td><code>mempool.space</code></td><td>BTC fees, mempool, blocks, hashrate, difficulty, whale txs (≥{THRESHOLDS.btcWhale} BTC output value)</td></tr>
            <tr><td><code>Ethereum public RPC</code></td><td>Gas/fee history, blocks, ETH ≥{THRESHOLDS.ethWhale} & USDT/USDC ≥${THRESHOLDS.stableWhaleUsd.toLocaleString()} transfers</td></tr>
            <tr><td><code>DefiLlama</code></td><td>Protocol & chain TVL, DEX volumes, stablecoin supply</td></tr>
            <tr><td><code>CoinGecko</code></td><td>Market cap, dominance, top movers</td></tr>
            <tr><td><code>alternative.me</code></td><td>Fear &amp; Greed index</td></tr>
          </tbody>
        </table>
        <h3>STATUS</h3>
        <p>
          <span className="status live"><i />LIVE</span> fresh data ·{' '}
          <span className="status stale"><i />STALE</span> no update recently ·{' '}
          <span className="status err"><i />ERR</span> source failing (hover for details)
        </p>
        <p className="muted">
          BTC whale values are total tx output (includes change). Not financial advice — public free APIs may lag or rate-limit.
        </p>
      </div>
    </Panel>
  );
}
