import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { WebSocketGatewayService } from './websocket.gateway';
import { WebSocketAuthService } from './services/websocket-auth.service';
import { WebSocketEmitterService } from './services/websocket-emitter.service';
import { TimeUnit } from '../user/auth/types/time-unit.type';

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: {
          expiresIn: config.getOrThrow<TimeUnit>('JWT_ACCESS_EXPIRATION'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [WebSocketGatewayService, WebSocketAuthService, WebSocketEmitterService],
  exports: [WebSocketGatewayService, WebSocketEmitterService],
})
export class WebSocketModule {}
