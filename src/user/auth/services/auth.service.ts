import { Injectable, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcrypt';

import { UserService } from 'src/user/services/user.service';
import { TokenService } from './token.service';
import { ConfigService } from '@nestjs/config';
import { RegisterDto } from '../dtos/register.dto';
import { JwtTokenPair } from '../types/jwt.type';
import { LoginDto } from '../dtos/login.dto';

@Injectable()
export class AuthService {
  private readonly bcryptSalt: number;

  constructor(
    private readonly userService: UserService,
    private readonly tokenService: TokenService,
    private readonly configService: ConfigService,
  ) {
    this.bcryptSalt = Number(
      this.configService.getOrThrow<number>('BCRYPT_SALT'),
    );
  }

  public async register(
    dto: RegisterDto,
    device: string,
  ): Promise<JwtTokenPair> {
    const { email, password } = dto;
    const hashedPassword = await this.hashPassword(password);

    const user = await this.userService.createUser(email, hashedPassword);

    const tokens = await this.tokenService.generateTokenPair(user, device);

    return tokens;
  }

  public async login(dto: LoginDto, device: string): Promise<JwtTokenPair> {
    const { email, password } = dto;

    const user = await this.userService.getByEmail(email);

    if (!user) {
      throw new UnauthorizedException(
        'User does not exist or invalid credentials',
      );
    }

    const isUserValid = await this.comparePassword(password, user.password);

    if (!isUserValid) {
      throw new UnauthorizedException(
        'User does not exist or invalid credentials',
      );
    }

    const tokens = await this.tokenService.generateTokenPair(user, device);

    return tokens;
  }

  public async refresh(
    oldRefreshToken: string,
    device: string,
  ): Promise<JwtTokenPair> {
    const tokens = await this.tokenService.rotateRefreshToken(
      oldRefreshToken,
      device,
    );

    return tokens;
  }

  public async logout(refreshToken: string): Promise<void> {
    await this.tokenService.revokeRefreshToken(refreshToken);
  }

  public async logoutAll(refreshToken: string): Promise<void> {
    await this.tokenService.revokeAllRefreshTokens(refreshToken);
  }

  // --- Utils ---
  public async comparePassword(
    password: string,
    hash: string,
  ): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  private async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.bcryptSalt);
  }
}
