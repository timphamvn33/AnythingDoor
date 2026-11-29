import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import api from '@/api/axios';
import { getAccessToken, getAccessTokenExpiry, TOKENS_CHANGED_EVENT } from '@/utils/token';
import { isExpiredSession, refreshToken } from '@/services/auth.service';
import { logTheUserout } from '@/services/auto-logout';
import { toast } from 'sonner';
import type { RestaurantOrder } from '@/services/restaurant-order.service';

export type OrderEventType =
  | 'order.created'
  | 'order.updated'
  | 'order.status_changed'
  | 'order.deleted';

export interface OrderEvent {
  type: OrderEventType;
  orderId: string;
  restaurantId: string;
  userId: string;
  actorId?: string;
  status?: RestaurantOrder['status'];
  order?: RestaurantOrder;
}

const EVENTS: OrderEventType[] = [
  'order.created',
  'order.updated',
  'order.status_changed',
  'order.deleted',
];

// Subscribes to real-time order events for the signed-in user (buyer and/or owner).
export function useOrderEvents(
  enabled: boolean,
  onEvent: (event: OrderEvent) => void,
  onReady?: () => void,
) {
  const handler = useRef(onEvent);
  handler.current = onEvent;
  const readyHandler = useRef(onReady);
  readyHandler.current = onReady;

  useEffect(() => {
    if (!enabled) return;
    const baseURL = (api.defaults.baseURL || 'http://localhost:3000/').replace(/\/$/, '');
    let active = true;
    let needsReconnect = false;
    let attemptedToken: string | null = null;
    const socket = io(`${baseURL}/orders`, {
      // Evaluated on every (re)connect so a refreshed token is used.
      auth: cb => {
        attemptedToken = getAccessToken();
        cb({ token: attemptedToken });
      },
      withCredentials: true,
    });
    EVENTS.forEach(type => socket.on(type, (event: OrderEvent) => handler.current(event)));
    socket.on('connect', () => {
      needsReconnect = false;
      if (getAccessToken() && attemptedToken !== getAccessToken()) {
        socket.disconnect().connect();
      }
    });
    socket.on('orders.ready', () => readyHandler.current?.());

    const reconnectWithNewToken = () => {
      if (getAccessToken() && attemptedToken !== getAccessToken()) {
        if (socket.connected) socket.disconnect().connect();
        else if (needsReconnect) socket.connect();
      }
    };
    window.addEventListener(TOKENS_CHANGED_EVENT, reconnectWithNewToken);

    socket.on('disconnect', reason => {
      if (reason !== 'io server disconnect' || !active) return;
      const currentToken = getAccessToken();
      if (!currentToken) return;
      needsReconnect = true;
      if (currentToken !== attemptedToken) {
        socket.connect();
        return;
      }
      try {
        if (getAccessTokenExpiry(currentToken) > Date.now()) {
          console.error('Order socket was rejected with an unexpired access token');
          toast.error('Unable to connect to live order updates.');
          return;
        }
      } catch (error) {
        console.error('Unable to read access token expiration', error);
        toast.error('Unable to connect to live order updates.');
        return;
      }
      void refreshToken()
        .then(() => {
          if (active && getAccessToken()) socket.connect();
        })
        .catch(error => {
          if (!active || getAccessToken() !== currentToken) return;
          if (isExpiredSession(error)) logTheUserout();
          else {
            console.error('Unable to refresh the order socket session', error);
            toast.error('Unable to reconnect to live order updates.');
          }
        });
    });
    return () => {
      active = false;
      window.removeEventListener(TOKENS_CHANGED_EVENT, reconnectWithNewToken);
      socket.disconnect();
    };
  }, [enabled]);
}
