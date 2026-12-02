import { Panel } from '../shell/Panel';
import { queryStatus, useNow } from '../shell/StatusDot';
import { Sparkline } from './Sparkline';
import { useEthSnapshot } from '../../hooks/data';
import { useLive } from '../../store/live';
import { fmtInt, timeAgo } from '../../lib/format';

const TRANSFER_GAS = 21_000;
const SWAP_GAS = 150_000;

export function EthNetwork({ idx, compact }: { idx?: number; compact?: boolean }) {
  const q = useEthSnapshot();
  const blocks = useLive((s) => s.ethBlocks);
  const ethUsd = useLive((s) => s.ticks.ETH?.price);
  const now = useNow();
  const gas = q.data?.gas;
  const base = gas ? Number(gas.nextBaseFeeWei) / 1e9 : undefined;
  const tiers = gas
    ? (['SLOW', 'STANDARD', 'FAST'] as const).map((l, i) => ({ l, gwei: base! + Number(gas.tipsWei[i]) / 1e9 }))
    : [];
  const costUsd = (gwei: number, gasUnits: number) => (ethUsd ? ((gwei * gasUnits) / 1e9) * ethUsd : undefined);
  const g = (v: number) => (v < 1 ? v.toFixed(3) : v.toFixed(2));
  const burnt = blocks.reduce((a, b) => a + b.burntEth, 0);

  return (
    <Panel
      id="eth"
      idx={idx}
      title="ETH NETWORK"
      sub={gas ? `BLOCK ${fmtInt(gas.blockNumber)}` : 'PUBLIC RPC'}
      status={queryStatus([q], now, 60)}
    >
      <div className="section">GAS (gwei) · TRANSFER / SWAP $</div>
      <div className="tiers">
        <div className="tier">
          <div className="lbl">BASE FEE</div>
          <div className="val">{base !== undefined ? g(base) : '—'}</div>
          <div className="unit">next block</div>
        </div>
        {tiers.map((t) => (
          <div className="tier" key={t.l}>
            <div className="lbl">{t.l}</div>
            <div className="val">{g(t.gwei)}</div>
            <div className="unit">
              {costUsd(t.gwei, TRANSFER_GAS) !== undefined
                ? `$${costUsd(t.gwei, TRANSFER_GAS)!.toFixed(3)} / $${costUsd(t.gwei, SWAP_GAS)!.toFixed(2)}`
                : ''}
            </div>
          </div>
        ))}
      </div>

      {gas && (
        <>
          <div className="section">
            BASE FEE · LAST {gas.baseFeeHistory.length} BLOCKS{' '}
            <span className="muted" style={{ fontWeight: 400 }}>
              avg util {((gas.baseFeeHistory.reduce((a, b) => a + b.gasUsedRatio, 0) / gas.baseFeeHistory.length) * 100).toFixed(0)}%
            </span>
          </div>
          <Sparkline values={gas.baseFeeHistory.map((h) => h.gwei)} height={compact ? 28 : 48} color="#8c9eff" />
        </>
      )}

      <div className="section">
        LATEST BLOCKS{' '}
        {blocks.length > 0 && (
          <span className="muted" style={{ fontWeight: 400 }}>
            burnt {burnt.toFixed(3)} ETH over {blocks.length} blk
          </span>
        )}
      </div>
      <table className="t">
        <thead>
          <tr>
            <th>BLOCK</th>
            <th>AGE</th>
            <th>TXS</th>
            <th>GAS %</th>
            <th>BASE</th>
            {!compact && <th>BURNT ETH</th>}
          </tr>
        </thead>
        <tbody>
          {blocks.slice(0, compact ? 4 : 15).map((b) => (
            <tr key={b.number}>
              <td>
                <a className="amber" href={`https://etherscan.io/block/${b.number}`} target="_blank" rel="noreferrer">
                  {b.number}
                </a>
              </td>
              <td className="num muted">{timeAgo(b.timestamp, now)}</td>
              <td className="num">{b.txCount}</td>
              <td className={`num ${b.gasUsedPct > 50 ? 'up' : 'down'}`}>{b.gasUsedPct.toFixed(0)}</td>
              <td className="num">{g(b.baseFeeGwei)}</td>
              {!compact && <td className="num">{b.burntEth.toFixed(4)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {!blocks.length && <div className="empty">WAITING FOR BLOCKS…</div>}
    </Panel>
  );
}
