export interface WsResponse<T = undefined> {
  message: string;
  data?: T;
}

export const WsEvents = {
  NOTIFICATION_NEW: 'notification:new',
  PING: 'ping',
  PONG: 'pong',
} as const;

export type WsEventName = (typeof WsEvents)[keyof typeof WsEvents];

export const WsMessages: Partial<Record<WsEventName, string>> = {
  [WsEvents.NOTIFICATION_NEW]: 'New notification',
  [WsEvents.PONG]: 'Pong',
};
