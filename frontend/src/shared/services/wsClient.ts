import { Client, IMessage, type StompSubscription } from "@stomp/stompjs";
import { env } from "../config/env";
import type { SocketEvent } from "../types/realtime";

type Handler = (event: SocketEvent) => void;

export class WsClient {
  private client: Client | null = null;
  private handlers: Handler[] = [];
  private destinations = new Set<string>();
  private activeSubscriptions = new Map<string, StompSubscription>();

  connect(onConnected: () => void, onDisconnected: () => void) {
    // Guard against duplicate connect calls from React effects or reconnect flows.
    if (this.client?.active) return;
    this.client = new Client({
      brokerURL: env.wsUrl,
      reconnectDelay: 2000,
      onConnect: () => {
        // Re-subscribe after reconnect so lobby/room channels keep working.
        this.resubscribeAll();
        onConnected();
      },
      onStompError: (frame) => {
        console.error("STOMP error", frame.headers["message"]);
      },
      onWebSocketClose: () => {
        this.activeSubscriptions.clear();
        onDisconnected();
      }
    });
    this.client.activate();
  }

  disconnect() {
    // We let STOMP close cleanly so reconnect timers and socket resources are released.
    this.client?.deactivate();
  }

  subscribe(destination: string) {
    // Keep destination remembered so reconnect can subscribe again automatically.
    this.destinations.add(destination);
    if (!this.client?.connected) return;
    if (this.activeSubscriptions.has(destination)) return;
    const subscription = this.client.subscribe(destination, (message: IMessage) => {
      if (!message.body) return;
      try {
        const parsed = JSON.parse(message.body) as SocketEvent;
        // Fan out one socket event to all registered listeners in the app.
        this.handlers.forEach((handler) => handler(parsed));
      } catch (error) {
        console.error("Failed to parse websocket payload", destination, message.body, error);
      }
    });
    this.activeSubscriptions.set(destination, subscription);
  }

  onEvent(handler: Handler) {
    // App screens register listeners here instead of talking to STOMP directly.
    this.handlers.push(handler);
    return () => {
      this.handlers = this.handlers.filter((h) => h !== handler);
    };
  }

  send(destination: string, payload: object) {
    // Centralizing publish calls makes it easier to add logging or tracing later.
    this.client?.publish({
      destination,
      body: JSON.stringify(payload)
    });
  }

  private resubscribeAll() {
    for (const destination of this.destinations) {
      if (this.activeSubscriptions.has(destination)) continue;
      this.subscribe(destination);
    }
  }
}

export const wsClient = new WsClient();
