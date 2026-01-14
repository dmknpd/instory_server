import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import bcrypt from 'bcrypt';

import { UserService } from 'src/user/services/user.service';
import { TokenService } from './token.service';
import { ConfigService } from '@nestjs/config';
import { RegisterDto } from '../dtos/register.dto';
import { JwtTokenPair } from '../types/jwt.type';
import { LoginDto } from '../dtos/login.dto';
import { UserEmailTokenService } from './user-email-token.service';
import { AuthEmitterService } from '../events/auth-emitter.service';
import { ResetPasswordDto } from '../dtos/reset-password.dto';

@Injectable()
export class AuthService {
  private readonly bcryptSalt: number;

  constructor(
    private readonly userService: UserService,
    private readonly tokenService: TokenService,
    private readonly userEmailTokenService: UserEmailTokenService,
    private readonly authEmitter: AuthEmitterService,
    private readonly configService: ConfigService,
  ) {
    this.bcryptSalt = Number(
      this.configService.getOrThrow<number>('BCRYPT_SALT'),
    );
  }

  public async register(dto: RegisterDto): Promise<void> {
    const { email, password } = dto;

    const hashedPassword = await this.hashPassword(password);
    const user = await this.userService.createUser(email, hashedPassword);

    const { token } = await this.userEmailTokenService.createToken(user.id);

    this.authEmitter.emitMailVerification(user, token);
  }

  public async confirmEmail(token: string): Promise<void> {
    const tokenEntity = await this.userEmailTokenService.validateOrThrow(token);

    if (tokenEntity.user.confirmed) {
      throw new BadRequestException('Email already confirmed');
    }

    await this.userService.markAsConfirmed(tokenEntity.user.id);
    await this.userEmailTokenService.deleteUserToken(tokenEntity.user.id);
  }

  public async requestPasswordReset(email: string): Promise<void> {
    const user = await this.userService.getByEmail(email);
    if (!user) return;

    const { token } = await this.userEmailTokenService.createToken(
      user.id,
      '1h',
    );

    this.authEmitter.emitResetPassword(user, token);
  }

  async resetPassword(token: string, dto: ResetPasswordDto): Promise<void> {
    const tokenEntity = await this.userEmailTokenService.validateOrThrow(token);

    if (!tokenEntity.user.confirmed) {
      throw new BadRequestException('Confirm Email first');
    }

    const { password } = dto;
    const userId = tokenEntity.user.id;

    const hashedPassword = await this.hashPassword(password);
    await this.userService.changePassword(userId, hashedPassword);

    await this.userEmailTokenService.deleteUserToken(tokenEntity.user.id);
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

    if (!user.confirmed) {
      throw new UnauthorizedException(
        'Email not confirmed. Please check your inbox.',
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
