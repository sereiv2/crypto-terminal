import type { ReactNode } from 'react';
import { useUi } from '../../store/ui';
import { StatusDot, useNow, type StatusInfo } from './StatusDot';

interface Props {
  id: string;
  idx?: number;
  title: string;
  sub?: ReactNode;
  status?: StatusInfo;
  actions?: ReactNode;
  className?: string;
  flush?: boolean;
  children: ReactNode;
}

export function Panel({ id, idx, title, sub, status, actions, className = '', flush, children }: Props) {
  const maximized = useUi((s) => s.maximized === id);
  const setMax = useUi((s) => s.setMaximized);
  const now = useNow();
  return (
    <section className={`panel ${className} ${maximized ? 'maximized' : ''}`} aria-label={title}>
      <header className="panel-hdr">
        {idx !== undefined && <span className="idx">{idx}</span>}
        <button className="title" onClick={() => setMax(maximized ? null : id)} title="Maximize / restore">
          {title}
        </button>
        {sub && <span className="sub">{sub}</span>}
        <span className="grow" />
        {actions}
        {status && <StatusDot info={status} now={now} />}
      </header>
      <div className={`panel-body ${flush ? 'flush' : ''}`}>{children}</div>
    </section>
  );
}
