# CHAIN//TERM — On-Chain Crypto Trading Terminal

A dense, keyboard-driven, professional-terminal-style dashboard for crypto markets and **live on-chain data**.
It runs entirely in the browser and uses only **free, keyless public APIs**, so there is no backend and no sign-up.

![screens](docs/main.png)

## Run

**No install:** run `npm run build:single`, then double-click `dist-single/index.html`. It is one self-contained file that runs
straight from disk in Chrome, Edge, Firefox or Safari and pulls live data directly from the public APIs.

**Development:**

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (parser, formatters, API mappers)
npm run build      # static build in dist/ — host anywhere (Netlify, Vercel, GitHub Pages, nginx)
```

## Screens (function keys)

| Key | Screen | What's on it |
|---|---|---|
| F7 | MAIN | Chart, BTC network, ETH network, whale flow, DeFi summary, market movers |
| F2 | MKT | Big chart + watchlist + movers / dominance / Fear & Greed |
| F3 | BTC NET | Fee tiers (+$ per tx), mempool, hashrate, difficulty epoch, blocks & pools, BTC whales |
| F4 | ETH NET | Base fee + priority tiers (+$ per transfer/swap), base-fee trend, blocks, burn, ETH/stablecoin whales |
| F5 | DEFI | Top 40 protocols by TVL (1D/7D), TVL by chain, DEX volume leaders, stablecoin supply |
| F6 | WHALE | Unified feed: BTC ≥20, ETH ≥250, USDT/USDC ≥$2M |
| F8 | WATCH | Watchlist (↑↓/Enter to chart), chart, movers |
| F1 | HELP | Commands, keys, data sources |

## Command line

Type anywhere (or press `/`) and hit Enter / `<GO>`:

```
SOL            chart SOL-USD            ETH 5m        chart with timeframe
TF 1D          change timeframe         BTC NET       Bitcoin network screen
ETH GAS        Ethereum gas screen      DEFI · TVL    DeFi screen
WHALE          whale feed               TOP · MKT     movers
W ADD AVAX     add to watchlist         W RM DOGE     remove from watchlist
```

`ESC` restores a maximized panel or returns to MAIN. Click a panel title or press `Shift+1…9` to maximize it.
The view, symbol, timeframe and watchlist are saved in localStorage.

## Data sources

| Data | Source |
|---|---|
| Live prices (websocket), candles | Coinbase Exchange public API |
| BTC fees, mempool, blocks, pools, hashrate, difficulty, large txs | mempool.space REST + websocket |
| ETH gas (`eth_feeHistory`), blocks, burn, large ETH transfers, USDT/USDC `Transfer` logs | Public Ethereum JSON-RPC (publicnode, drpc fallback) |
| Protocol/chain TVL, DEX volume, stablecoin supply | DefiLlama |
| Market cap, dominance, top-100 movers | CoinGecko (free tier, polled every 90 s) |
| Fear & Greed | alternative.me |

All endpoints and thresholds live in `src/api/endpoints.ts`. Every panel shows a **LIVE / STALE / ERR** badge with
the age of its last update. Hover over an ERR badge to see the error.

### Notes & limits

- Prices come from Coinbase, not Binance, because Binance's public API is geo-blocked in several regions (including the US).
  Only coins with a Coinbase USD market can be charted. Unknown symbols are rejected with a message.
- BTC "whale" values are total transaction output, so they include change outputs. Exchange inflow/outflow labelling
  needs paid data (Glassnode, Arkham, etc.). `src/api/` is laid out so a key-based source can be added as one more module.
- ETH whales are scanned from the latest block every ~12 s, so a block that lands between polls can be missed.
- Not financial advice.

## Layout

```
src/
  api/          endpoints.ts, http.ts, ws.ts (reconnecting websocket), one module per source (fetch + typed mappers)
  hooks/data.ts react-query hooks + useLiveFeeds (Coinbase & mempool websockets, ETH polling)
  store/        ui.ts (persisted UI state), live.ts (streaming data)
  commands/     parser.ts — command grammar → actions (unit-tested)
  components/   shell/ (top bar, ticker tape, F-keys, panel chrome) · panels/ (one file per panel)
  theme/        terminal.css
tests/          vitest + JSON fixtures captured from the real APIs
```
