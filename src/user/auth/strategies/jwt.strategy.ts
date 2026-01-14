import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { JwtPayload } from '../types/jwt.type';
import { UserService } from 'src/user/services/user.service';
import { RequestUser } from 'src/common/types/auth-request';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly userService: UserService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  public async validate(payload: JwtPayload): Promise<RequestUser | null> {
    const user = await this.userService.getById(payload.sub);

    if (!user) {
      return null;
    }

    return {
      id: user.id,
    };
  }
}
