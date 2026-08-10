import { useEffect, useRef, useCallback } from "react";
import { useAppStore } from "../store/api";
import type { WebSocketMessage } from "../types/api";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:4000/ws";
const RECONNECT_DELAY = 3000;
const MAX_RETRIES = 5;

/**
 * Hook for managing WebSocket connection to the backend.
 * Handles auto-reconnect with exponential backoff.
 */
export function useWebSocket(onMessage?: (msg: WebSocketMessage) => void) {
  const wsRef = useRef<WebSocket | null>(null);
  const retriesRef = useRef(0);
  const { isConnected, setConnected } = useAppStore();

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    try {
      const ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        setConnected(true);
        retriesRef.current = 0;
        console.log("[WS] Connected");
      };

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          onMessage?.(message);
        } catch {
          console.warn("[WS] Failed to parse message:", event.data);
        }
      };

      ws.onclose = () => {
        setConnected(false);
        wsRef.current = null;

        // Auto-reconnect with backoff
        if (retriesRef.current < MAX_RETRIES) {
          const delay =
            RECONNECT_DELAY * Math.pow(2, retriesRef.current);
          retriesRef.current += 1;
          console.log(`[WS] Reconnecting in ${delay}ms (attempt ${retriesRef.current})`);
          setTimeout(connect, delay);
        }
      };

      ws.onerror = (error) => {
        console.error("[WS] Error:", error);
        ws.close();
      };

      wsRef.current = ws;
    } catch {
      console.error("[WS] Failed to create WebSocket connection");
      setConnected(false);
    }
  }, [onMessage, setConnected]);

  const disconnect = useCallback(() => {
    retriesRef.current = MAX_RETRIES; // Prevent auto-reconnect
    wsRef.current?.close();
    wsRef.current = null;
    setConnected(false);
  }, [setConnected]);

  const send = useCallback((data: unknown) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data));
    } else {
      console.warn("[WS] Cannot send, not connected");
    }
  }, []);

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      retriesRef.current = MAX_RETRIES;
      wsRef.current?.close();
    };
  }, []);

  return {
    isConnected,
    connect,
    disconnect,
    send,
  };
}
