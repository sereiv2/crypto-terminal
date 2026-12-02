import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Wraps a value and flashes green/red when `value` moves up/down. */
export function Flash({ value, children, className = '' }: { value: number | undefined; children: ReactNode; className?: string }) {
  const prev = useRef(value);
  const [cls, setCls] = useState('');
  const [k, setK] = useState(0);
  useEffect(() => {
    if (value !== undefined && prev.current !== undefined && value !== prev.current) {
      setCls(value > prev.current ? 'flash-up' : 'flash-down');
      setK((x) => x + 1);
    }
    prev.current = value;
  }, [value]);
  return (
    <span key={k} className={`${className} ${cls}`}>
      {children}
    </span>
  );
}
