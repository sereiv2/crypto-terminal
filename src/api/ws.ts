export type WsStatus = 'connecting' | 'open' | 'closed';

export interface ReconnectingWsOptions {
  url: string;
  /** Messages sent every time the socket (re)opens. */
  onOpenMessages?: () => unknown[];
  onMessage: (data: unknown) => void;
  onStatus?: (s: WsStatus) => void;
  /** Close & reconnect if nothing is received for this long. */
  idleTimeoutMs?: number;
}

/**
 * WebSocket with exponential backoff reconnect and an idle watchdog.
 * Returns a handle with `send` and `close`.
 */
export function reconnectingWs(opts: ReconnectingWsOptions) {
  let ws: WebSocket | null = null;
  let attempt = 0;
  let closedByUser = false;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  const idle = opts.idleTimeoutMs ?? 60_000;

  const armIdle = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => ws?.close(), idle);
  };

  const connect = () => {
    opts.onStatus?.('connecting');
    ws = new WebSocket(opts.url);
    ws.onopen = () => {
      attempt = 0;
      opts.onStatus?.('open');
      for (const m of opts.onOpenMessages?.() ?? []) ws?.send(JSON.stringify(m));
      armIdle();
    };
    ws.onmessage = (ev) => {
      armIdle();
      try {
        opts.onMessage(JSON.parse(String(ev.data)));
      } catch {
        /* ignore malformed frame */
      }
    };
    ws.onclose = () => {
      clearTimeout(idleTimer);
      opts.onStatus?.('closed');
      if (closedByUser) return;
      const delay = Math.min(30_000, 1000 * 2 ** attempt++) + Math.random() * 500;
      retryTimer = setTimeout(connect, delay);
    };
    ws.onerror = () => ws?.close();
  };

  connect();

  return {
    send(msg: unknown) {
      if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
    },
    close() {
      closedByUser = true;
      clearTimeout(retryTimer);
      clearTimeout(idleTimer);
      ws?.close();
    },
  };
}
