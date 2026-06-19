import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

import { UserRefreshToken } from './entities/user-refresh-token.entity';
import { UserEmailToken } from './entities/user-email-token.entity';
import { TimeUnit } from './types/time-unit.type';
import { AuthController } from './controllers/auth.controller';
import { AuthService } from './services/auth.service';
import { UserModule } from '../user.module';
import { TokenService } from './services/token.service';
import { TokenRepository } from './repositories/token.repository';
import { UserEmailTokenService } from './services/user-email-token.service';
import { UserEmailTokenRepository } from './repositories/user-email-token.repository';
import { JwtStrategy } from './strategies/jwt.strategy';
import { QueueModule } from 'src/queue/queue.module';

@Module({
  imports: [
    UserModule,
    PassportModule,
    JwtModule.registerAsync({
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: {
          expiresIn: config.getOrThrow<TimeUnit>('JWT_ACCESS_EXPIRATION'),
        },
      }),
      inject: [ConfigService],
    }),
    TypeOrmModule.forFeature([UserRefreshToken, UserEmailToken]),
    QueueModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    TokenService,
    TokenRepository,
    UserEmailTokenService,
    UserEmailTokenRepository,
    JwtStrategy,
  ],
})
export class AuthModule {}
