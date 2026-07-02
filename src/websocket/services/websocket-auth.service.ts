import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { RequestUser } from '../../common/types/auth-request';
import { MySocket } from '../types/authenticated-socket';

@Injectable()
export class WebSocketAuthService {
  constructor(private readonly jwtService: JwtService) {}

  public extractToken(client: MySocket): string | undefined {
    return (
      client.handshake.auth?.token ||
      (client.handshake.headers?.token as string)
    );
  }

  public verifyToken(token: string): RequestUser | null {
    try {
      const payload = this.jwtService.verify<{ sub: number }>(token);

      return { id: payload.sub };
    } catch {
      return null;
    }
  }

  public authenticateClient(client: MySocket): RequestUser | null {
    const token = this.extractToken(client);

    if (!token) {
      return null;
    }

    return this.verifyToken(token);
  }
}
