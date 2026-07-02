import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server } from 'socket.io';
import { WebSocketAuthService } from './services/websocket-auth.service';
import { isAuthenticated, type MySocket } from './types/authenticated-socket';
import { ConfigService } from '@nestjs/config';
import {
  WsResponse,
  WsEvents,
  WsEventName,
  WsMessages,
} from './types/ws-response';
import { instanceToPlain } from 'class-transformer';
import { Notification } from 'src/notification/entities/notification.entity';

const configService = new ConfigService();

@WebSocketGateway({
  cors: {
    origin: configService.getOrThrow<string>('FRONTEND_URL'),
    credentials: true,
  },
})
export class WebSocketGatewayService
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  public readonly server!: Server;

  private readonly logger = new Logger(WebSocketGatewayService.name);

  constructor(private readonly authService: WebSocketAuthService) {}

  public async handleConnection(client: MySocket): Promise<void> {
    const user = this.authService.authenticateClient(client);

    if (!user) {
      this.logger.warn('Client connected without valid token, disconnecting');
      client.disconnect();
      return;
    }

    client.data.user = user;

    const userId = user.id;

    await client.join(`user:${userId}`);
    this.logger.log(`User ${userId} connected and joined room user:${userId}`);
  }

  public handleDisconnect(client: MySocket): void {
    const userId = isAuthenticated(client) ? client.data.user.id : 'unknown';
    this.logger.log(`User ${userId} disconnected`);
  }

  @SubscribeMessage(WsEvents.PING)
  public handlePing(@ConnectedSocket() client: MySocket): void {
    if (!isAuthenticated(client)) {
      client.disconnect();
      return;
    }

    const userId = client.data.user.id;
    this.logger.debug(`Ping from user ${userId}`);

    const response: WsResponse<{ timestamp: number }> = {
      message: 'pong',
      data: { timestamp: Date.now() },
    };

    this.emitToUser(userId, WsEvents.PONG, response);
  }

  // Notifications
  public sendNotification(userId: number, notification: Notification): void {
    this.emitToUser(userId, WsEvents.NOTIFICATION_NEW, notification);
  }

  // Helpers
  private emitToUser<T>(userId: number, event: WsEventName, data: T): void {
    const message = WsMessages[event];

    if (message === undefined) {
      throw new Error(`No message configured for WS event "${event}"`);
    }

    const payload: WsResponse<T> = {
      message,
      data: instanceToPlain(data, { excludeExtraneousValues: true }) as T,
    };

    this.server.to(`user:${userId}`).emit(event, payload);
  }
}
