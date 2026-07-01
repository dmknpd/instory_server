export interface WsResponse<T = undefined> {
  message: string;
  data?: T;
}

export const WsEvents = {
  NOTIFICATION_NEW: 'notification:new',
  PING: 'ping',
  PONG: 'pong',
} as const;
