import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { UserService } from 'src/user/services/user.service';
import { TokenService } from './token.service';
import { RegisterDto } from '../dtos/register.dto';
import { JwtTokenPair } from '../types/jwt.type';
import { LoginDto } from '../dtos/login.dto';
import { UserEmailTokenService } from './user-email-token.service';
import { MailQueueService } from 'src/queue/services/mail-queue.service';
import { ResetPasswordDto } from '../dtos/reset-password.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly tokenService: TokenService,
    private readonly userEmailTokenService: UserEmailTokenService,
    private readonly mailQueueService: MailQueueService,
  ) {}

  public async register(dto: RegisterDto): Promise<void> {
    const { email, password } = dto;

    const user = await this.userService.createUser(email, password);

    const { token } = await this.userEmailTokenService.createToken(user.id);

    await this.mailQueueService.sendVerification(user, token);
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

    await this.mailQueueService.sendPasswordReset(user, token);
  }

  async resetPassword(token: string, dto: ResetPasswordDto): Promise<void> {
    const tokenEntity = await this.userEmailTokenService.validateOrThrow(token);

    if (!tokenEntity.user.confirmed) {
      throw new BadRequestException('Confirm Email first');
    }

    const { password } = dto;
    const userId = tokenEntity.user.id;

    await this.userService.hashAndUpdatePassword(userId, password);

    await this.userEmailTokenService.deleteUserToken(tokenEntity.user.id);
  }

  public async validateResetToken(token: string): Promise<void> {
    await this.userEmailTokenService.validateOrThrow(token);
  }

  public async login(dto: LoginDto, device: string): Promise<JwtTokenPair> {
    const { email, password } = dto;

    const user = await this.userService.getByEmail(email);

    if (!user) {
      throw new UnauthorizedException(
        'User does not exist or invalid credentials',
      );
    }

    const isUserValid = await this.userService.comparePassword(
      password,
      user.password,
    );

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

  public async getMe(userId: number) {
    return this.userService.getByIdOrThrow(userId);
  }
}
