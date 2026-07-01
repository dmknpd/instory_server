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
import type { MySocket } from './types/authenticated-socket';
import { ConfigService } from '@nestjs/config';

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
    const userId = client.data.user?.id;
    this.logger.log(`User ${userId} disconnected`);
  }

  @SubscribeMessage('ping')
  public handlePing(@ConnectedSocket() client: MySocket): void {
    this.logger.debug(`Ping from user ${client.data.user?.id}`);
    this.server.to(client.id).emit('pong', {
      event: 'pong',
      data: {
        message: 'pong',
        timestamp: Date.now(),
      },
    });
  }
}
