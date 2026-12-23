import React, { useState, useEffect, useRef } from 'react';
import { broadcastService } from '../../services/broadcastService';
import { BroadcastMatchState, BroadcastOverlayConfig } from '../../types';
import { Shield } from 'lucide-react';
import { BroadcastGraphicRenderer } from './graphics/BroadcastGraphicRenderer';

interface PublicBroadcastOverlayProps {
  token: string;
  forcedTheme?: 'transparent' | 'dark_broadcast' | 'chroma_green';
  isEmbedded?: boolean;
}

export const PublicBroadcastOverlay: React.FC<PublicBroadcastOverlayProps> = ({
  token,
  forcedTheme,
  isEmbedded = false,
}) => {
  const [matchState, setMatchState] = useState<BroadcastMatchState | null>(() =>
    broadcastService.getBroadcastStateByToken(token)
  );
  const [overlayConfig, setOverlayConfig] = useState<BroadcastOverlayConfig | undefined>(() => {
    const match = broadcastService.getMatchByToken(token);
    return match?.broadcastOverlay;
  });

  const [connectionTier, setConnectionTier] = useState<'WEBSOCKET' | 'SSE' | 'POLLING'>('POLLING');

  // Track latest state version to eliminate redundant renders and prevent stale rollbacks
  const latestVersionRef = useRef<number>(0);

  // Read resolution & theme presets from URL query parameters if present
  const queryParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const urlTheme = (queryParams?.get('theme') as 'transparent' | 'dark_broadcast' | 'chroma_green') || null;
  const resolutionPreset = queryParams?.get('res') || 'responsive'; // '1080p' | '720p' | 'vertical' | 'responsive'

  const [previewTheme, setPreviewTheme] = useState<'transparent' | 'dark_broadcast' | 'chroma_green' | null>(
    forcedTheme || urlTheme || null
  );

  // Check whether this instance is running as a dedicated standalone browser source
  // (OBS / vMix / PRISM window) or as an embedded preview widget inside the admin console.
  const isStandalone =
    !isEmbedded &&
    typeof window !== 'undefined' &&
    (() => {
      const s = window.location.search || '';
      const p = window.location.pathname || '';
      return (
        s.includes('broadcast_token=') ||
        (s.includes('view=broadcast_live') && s.includes('token=')) ||
        p.startsWith('/broadcast/live')
      );
    })();

  // =========================================================================
  // 1. 100% TRANSPARENT BACKGROUND FOR PRISM LIVE STUDIO, OBS, AND VMIX
  // STRICTLY SCOPED: ONLY applied for standalone browser sources, NEVER for
  // embedded preview monitors inside the Live Console & Override dashboard!
  // =========================================================================
  useEffect(() => {
    if (typeof document === 'undefined') return;

    if (!isStandalone) {
      // In embedded mode, explicitly release any previous document locks
      document.documentElement.classList.remove('broadcast-mode');
      document.body.classList.remove('broadcast-mode');
      if (document.body.style.overflow === 'hidden') {
        document.body.style.overflow = '';
      }
      return;
    }

    // Save previous inline styles
    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const rootEl = document.getElementById('root');

    const prevHtmlBg = htmlEl.style.backgroundColor;
    const prevHtmlBackground = htmlEl.style.background;
    const prevBodyBg = bodyEl.style.backgroundColor;
    const prevBodyBackground = bodyEl.style.background;
    const prevBodyOverflow = bodyEl.style.overflow;
    const prevRootBg = rootEl?.style.backgroundColor || '';
    const prevRootBackground = rootEl?.style.background || '';

    // Enforce 100% transparent canvas for dedicated browser sources
    htmlEl.classList.add('broadcast-mode');
    bodyEl.classList.add('broadcast-mode');
    bodyEl.classList.remove('bg-slate-950');

    htmlEl.style.setProperty('background', 'transparent', 'important');
    htmlEl.style.setProperty('background-color', 'transparent', 'important');
    bodyEl.style.setProperty('background', 'transparent', 'important');
    bodyEl.style.setProperty('background-color', 'transparent', 'important');
    bodyEl.style.overflow = 'hidden';

    if (rootEl) {
      rootEl.style.setProperty('background', 'transparent', 'important');
      rootEl.style.setProperty('background-color', 'transparent', 'important');
    }

    return () => {
      htmlEl.classList.remove('broadcast-mode');
      bodyEl.classList.remove('broadcast-mode');

      htmlEl.style.background = prevHtmlBackground;
      htmlEl.style.backgroundColor = prevHtmlBg;
      bodyEl.style.background = prevBodyBackground;
      bodyEl.style.backgroundColor = prevBodyBg;
      bodyEl.style.overflow = prevBodyOverflow;

      if (rootEl) {
        rootEl.style.background = prevRootBackground;
        rootEl.style.backgroundColor = prevRootBg;
      }
    };
  }, [isStandalone]);

  // =========================================================================
  // 2. REAL-TIME SYNCHRONIZATION PIPELINE (WEBSOCKET -> SSE -> POLLING)
  // =========================================================================
  useEffect(() => {
    if (!token) return;

    let isDisposed = false;
    let ws: WebSocket | null = null;
    let eventSource: EventSource | null = null;
    let pollTimer: any = null;
    let wsReconnectTimer: any = null;

    // State update handler that preserves monotonic state versions
    const applyRemoteState = (
      state: BroadcastMatchState,
      config?: BroadcastOverlayConfig,
      version?: number
    ) => {
      if (isDisposed || !state) return;

      if (typeof version === 'number') {
        if (version < latestVersionRef.current) return;
        latestVersionRef.current = version;
      }

      setMatchState((prev) => {
        // Deep comparison optimization to prevent unnecessary layout thrashing
        if (
          prev &&
          prev.runs === state.runs &&
          prev.wickets === state.wickets &&
          prev.overs === state.overs &&
          prev.striker?.runs === state.striker?.runs &&
          prev.striker?.balls === state.striker?.balls &&
          prev.bowler?.overs === state.bowler?.overs &&
          prev.bowler?.runs === state.bowler?.runs &&
          prev.bowler?.wickets === state.bowler?.wickets &&
          prev.activeGraphic?.id === state.activeGraphic?.id &&
          prev.matchStatus === state.matchStatus
        ) {
          return prev;
        }
        return state;
      });

      if (config) {
        setOverlayConfig(config);
      }
    };

    // Step A: Immediate state fetch on mount so overlay renders instantly on Frame 1
    const fetchInitialAuthoritativeState = async () => {
      try {
        const res = await fetch(`/api/broadcast/${encodeURIComponent(token)}/state`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.broadcastState) {
            applyRemoteState(json.broadcastState, json.overlayConfig, json.stateVersion);
          }
        }
      } catch (err) {
        // Local state used as baseline if offline
      }
    };
    fetchInitialAuthoritativeState();

    // Step B: In-memory local subscription (0ms latency if running in the same browser window)
    const unsubscribeLocal = broadcastService.subscribeToToken(token, (state) => {
      const match = broadcastService.getMatchByToken(token);
      applyRemoteState(state, match?.broadcastOverlay);
    });

    // Step C: Priority 1 — WebSocket Real-Time Channel
    const connectWebSocket = () => {
      if (isDisposed) return;

      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/api/broadcast/ws?token=${encodeURIComponent(token)}`;

        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          if (isDisposed) {
            ws?.close();
            return;
          }
          setConnectionTier('WEBSOCKET');
          // Close SSE fallback if WebSocket is healthy
          if (eventSource) {
            eventSource.close();
            eventSource = null;
          }
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'INITIAL_STATE' || data.type === 'BROADCAST_STATE_UPDATE') {
              if (data.broadcastState) {
                applyRemoteState(data.broadcastState, data.overlayConfig, data.stateVersion);
              }
            }
          } catch (e) {
            console.error('[Broadcast WS] Message parse error:', e);
          }
        };

        ws.onerror = () => {
          // If WebSocket encounters an issue, activate SSE fallback
          if (!eventSource && !isDisposed) {
            connectSSE();
          }
        };

        ws.onclose = (event) => {
          if (isDisposed) return;
          // Normal clean close - trigger automatic reconnect
          if (!eventSource) {
            connectSSE();
          }
          wsReconnectTimer = setTimeout(() => {
            if (!isDisposed) {
              connectWebSocket();
            }
          }, 2000);
        };
      } catch {
        connectSSE();
      }
    };

    // Step D: Priority 2 — Fallback 1 Server-Sent Events (SSE)
    const connectSSE = () => {
      if (isDisposed || eventSource) return;

      try {
        const sseUrl = `/api/broadcast/${encodeURIComponent(token)}/sse`;
        eventSource = new EventSource(sseUrl);

        eventSource.onopen = () => {
          if (isDisposed) {
            eventSource?.close();
            return;
          }
          setConnectionTier('SSE');
        };

        eventSource.addEventListener('state', (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.broadcastState) {
              applyRemoteState(data.broadcastState, data.overlayConfig, data.stateVersion);
            }
          } catch (e) {
            console.error('[Broadcast SSE] Parse error:', e);
          }
        });

        eventSource.onerror = () => {
          // SSE dropped; standard polling will guarantee continuity
          setConnectionTier('POLLING');
          if (eventSource) {
            eventSource.close();
            eventSource = null;
          }
        };
      } catch {
        setConnectionTier('POLLING');
      }
    };

    // Step E: Priority 3 — Fallback 2 Polling (1000ms interval)
    // Non-disruptive, zero-flicker background poll ensuring 100% score synchronization
    pollTimer = setInterval(async () => {
      if (isDisposed) return;
      try {
        const res = await fetch(`/api/broadcast/${encodeURIComponent(token)}/state`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.broadcastState) {
            applyRemoteState(json.broadcastState, json.overlayConfig, json.stateVersion);
          }
        }
      } catch {
        // Retain current displayed score without blanking
      }
    }, 1000);

    // Initiate primary WebSocket connection
    connectWebSocket();

    return () => {
      isDisposed = true;
      unsubscribeLocal();
      if (pollTimer) clearInterval(pollTimer);
      if (wsReconnectTimer) clearTimeout(wsReconnectTimer);
      if (ws) {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        ws.close();
      }
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [token]);

  // Handle keyboard shortcut 'T' to toggle preview theme when testing locally
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 't' && !forcedTheme) {
        setPreviewTheme((prev) => {
          if (prev === 'transparent') return 'dark_broadcast';
          if (prev === 'dark_broadcast') return 'chroma_green';
          return 'transparent';
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [forcedTheme]);

  // If match not found or broadcast is offline/revoked:
  // Render a completely transparent standby message so camera video remains 100% visible
  if (!matchState) {
    return (
      <div
        className={`${
          isStandalone ? 'w-screen h-screen' : 'w-full h-full'
        } flex flex-col items-center justify-center p-6 bg-transparent text-slate-400 font-sans select-none pointer-events-none`}
      >
        <div className="bg-slate-900/60 backdrop-blur-md border border-slate-700/50 p-5 rounded-2xl max-w-sm text-center shadow-xl space-y-2">
          <div className="w-10 h-10 mx-auto rounded-full bg-slate-800/80 border border-slate-700 flex items-center justify-center text-amber-400">
            <Shield className="w-5 h-5" />
          </div>
          <h2 className="text-sm font-bold text-slate-100">CricSphere Broadcast Overlay</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Connecting to live match feed... Web source standby active.
          </p>
          <div className="pt-1 text-[10px] font-mono text-emerald-400 uppercase tracking-wider">
            {connectionTier} SYNC · CAMERA PASS-THROUGH
          </div>
        </div>
      </div>
    );
  }

  // Active theme calculation
  const effectiveTheme = previewTheme || 'transparent';
  let bgClass = 'bg-transparent';
  if (effectiveTheme === 'dark_broadcast') {
    bgClass = 'bg-slate-950/90';
  } else if (effectiveTheme === 'chroma_green') {
    bgClass = 'bg-[#00FF00]';
  }

  const isVertical = resolutionPreset === 'vertical';

  return (
    <div
      data-theme-lock="dark"
      id={isStandalone ? 'cricsphere-live-overlay-container' : 'cricsphere-live-overlay-preview'}
      className={`${
        isStandalone ? 'w-screen h-screen' : 'w-full h-full'
      } relative flex flex-col justify-end font-sans overflow-hidden select-none pointer-events-none transition-colors duration-300 ${bgClass} ${
        isVertical ? 'p-4 pb-28 max-w-[480px] mx-auto' : 'p-4 md:p-8'
      }`}
    >
      <BroadcastGraphicRenderer
        matchState={matchState}
        overlayConfig={overlayConfig}
      />
    </div>
  );
};
