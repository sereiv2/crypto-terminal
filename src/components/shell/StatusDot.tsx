import { useEffect, useState } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { THRESHOLDS } from '../../api/endpoints';
import { timeAgo } from '../../lib/format';

export type Status = 'live' | 'stale' | 'err' | 'load';

export interface StatusInfo {
  status: Status;
  updatedAt: number;
  error?: string;
}

/** Re-render every second so "ago" labels and staleness stay current. */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function statusFromTimestamp(updatedAt: number, now: number, error?: boolean, staleSec = THRESHOLDS.staleAfterSec): Status {
  if (error && !updatedAt) return 'err';
  if (!updatedAt) return 'load';
  if (error) return 'err';
  return now - updatedAt > staleSec * 1000 ? 'stale' : 'live';
}

/** Combine one or more react-query results into a single panel status. */
export function queryStatus(qs: UseQueryResult<unknown>[], now: number, staleSec?: number): StatusInfo {
  const updatedAt = Math.min(...qs.map((q) => q.dataUpdatedAt || 0));
  const errQ = qs.find((q) => q.isError && !q.data);
  const anyErr = qs.some((q) => q.isError);
  const status = errQ ? 'err' : statusFromTimestamp(updatedAt, now, anyErr && !updatedAt, staleSec);
  return { status, updatedAt, error: errQ ? String((errQ.error as Error)?.message ?? 'error') : undefined };
}

const LABEL: Record<Status, string> = { live: 'LIVE', stale: 'STALE', err: 'ERR', load: 'LOAD' };

export function StatusDot({ info, now }: { info: StatusInfo; now: number }) {
  return (
    <span className={`status ${info.status}`} title={info.error ?? (info.updatedAt ? new Date(info.updatedAt).toISOString() : '')}>
      <i />
      {LABEL[info.status]}
      {info.updatedAt > 0 && <span className="dim">{timeAgo(info.updatedAt, now)}</span>}
    </span>
  );
}
