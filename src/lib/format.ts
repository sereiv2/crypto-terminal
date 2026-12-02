const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** Price with adaptive precision: 97,412.10 / 3.512 / 0.08123 */
export function fmtPrice(n: number | undefined | null): string {
  if (!isNum(n)) return '—';
  const abs = Math.abs(n);
  const digits = abs >= 1000 ? 2 : abs >= 1 ? 3 : abs >= 0.01 ? 5 : 8;
  return n.toLocaleString('en-US', { minimumFractionDigits: Math.min(digits, 2), maximumFractionDigits: digits });
}

/** Signed percent: +1.23% / -0.40% */
export function fmtPct(n: number | undefined | null, digits = 2): string {
  if (!isNum(n)) return '—';
  const r = Number(n.toFixed(digits));
  if (r === 0) return `${(0).toFixed(digits)}%`;
  return `${r > 0 ? '+' : ''}${r.toFixed(digits)}%`;
}

/** Compact number: 1.23T / 456.7B / 12.3M / 4.5K */
export function fmtCompact(n: number | undefined | null, digits = 2): string {
  if (!isNum(n)) return '—';
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  const units: [number, string][] = [
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'K'],
  ];
  for (const [v, s] of units) if (abs >= v) return `${sign}${(abs / v).toFixed(digits)}${s}`;
  return `${sign}${abs.toFixed(abs < 10 ? digits : 0)}`;
}

export const fmtUsdCompact = (n: number | undefined | null, digits = 2) =>
  isNum(n) ? `$${fmtCompact(n, digits)}`.replace('$-', '-$') : '—';

/** Integer with thousands separators. */
export const fmtInt = (n: number | undefined | null) => (isNum(n) ? Math.round(n).toLocaleString('en-US') : '—');

/** Hashrate in H/s -> EH/s */
export const fmtHashrate = (hps: number | undefined | null) => (isNum(hps) ? `${(hps / 1e18).toFixed(1)} EH/s` : '—');

/** wei (bigint or number) -> gwei string */
export function fmtGwei(wei: bigint | number | undefined | null, digits = 2): string {
  if (wei === undefined || wei === null) return '—';
  const g = Number(wei) / 1e9;
  return `${g < 1 ? g.toFixed(3) : g.toFixed(digits)} gwei`;
}

/** Seconds/ms timestamp -> "12s" / "4m" / "3h" / "2d" ago */
export function timeAgo(tsMs: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - tsMs) / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

/** 0xabc…1234 */
export const shortHash = (h: string, head = 6, tail = 4) =>
  h && h.length > head + tail + 1 ? `${h.slice(0, head)}…${h.slice(-tail)}` : h;

export const clsDelta = (n: number | undefined | null) => (!isNum(n) || n === 0 ? 'flat' : n > 0 ? 'up' : 'down');

export const utcClock = (d = new Date()) => d.toISOString().slice(11, 19);
