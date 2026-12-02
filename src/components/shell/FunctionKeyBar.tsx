import { useEffect } from 'react';
import { useUi, VIEWS } from '../../store/ui';

export function FunctionKeyBar() {
  const view = useUi((s) => s.view);
  const setView = useUi((s) => s.setView);
  const setMax = useUi((s) => s.setMaximized);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const v = VIEWS.find((x) => x.key === e.key);
      if (v) {
        e.preventDefault();
        setView(v.view);
        return;
      }
      if (e.key === 'Escape' && (e.target as HTMLElement).tagName !== 'INPUT') {
        if (useUi.getState().maximized) setMax(null);
        else setView('MAIN');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setView, setMax]);

  return (
    <nav className="fkeys" aria-label="Function keys">
      {VIEWS.map((v) => (
        <button key={v.key} className={`fkey ${view === v.view ? 'active' : ''}`} onClick={() => setView(v.view)}>
          <kbd>{v.key}</kbd>
          {v.label}
        </button>
      ))}
      <span className="spacer" />
      <span className="fkey muted">ESC BACK · / COMMAND · CLICK PANEL TITLE TO MAXIMIZE</span>
    </nav>
  );
}
