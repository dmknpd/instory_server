import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Get,
  Headers,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { UAParser } from 'ua-parser-js';

import { AuthService } from '../services/auth.service';
import { SuccessResponse } from 'src/common/types/success-response';
import { RegisterDto } from '../dtos/register.dto';
import { LoginDto } from '../dtos/login.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { AccessTokenData } from '../types/jwt.type';
import {
  RequestResetPasswordDto,
  ResetPasswordDto,
} from '../dtos/reset-password.dto';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { User } from 'src/user/entities/user.entity';

@Controller('auth')
@UseInterceptors(ClassSerializerInterceptor)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  public async getMe(
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse<User>> {
    const user = await this.authService.getMe(userId);

    return { message: 'User data retrieved successfully', data: user };
  }

  @Post('register')
  public async register(@Body() dto: RegisterDto): Promise<SuccessResponse> {
    await this.authService.register(dto);

    return {
      message:
        'Registration successful! Please check your email to confirm your account',
    };
  }

  @Get('confirm')
  public async confirmEmail(@Query('token') token: string) {
    await this.authService.confirmEmail(token);
    return {
      message: 'Email successfully confirmed! Please log in to continue',
    };
  }

  @Post('login')
  public async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
    @Headers('user-agent') userAgent?: string,
  ): Promise<SuccessResponse<AccessTokenData>> {
    const device = this.getDeviceInfo(userAgent);

    const { accessToken, refreshToken, refreshExpiresIn } =
      await this.authService.login(dto, device);

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: refreshExpiresIn,
    });

    return { message: 'User logged in successfully', data: { accessToken } };
  }

  @Post('refresh')
  public async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Headers('user-agent') userAgent?: string,
  ): Promise<SuccessResponse<AccessTokenData>> {
    const oldRefreshToken = req.cookies['refreshToken'] as string;
    const device = this.getDeviceInfo(userAgent);

    try {
      const { accessToken, refreshToken, refreshExpiresIn } =
        await this.authService.refresh(oldRefreshToken, device);

      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: refreshExpiresIn,
      });

      return { message: 'Token refreshed successfully', data: { accessToken } };
    } catch (error) {
      // Clear the zombie cookie so the client doesn't loop
      res.clearCookie('refreshToken');
      throw error;
    }
  }

  @Post('forgot-password')
  public async forgotPassword(@Body() dto: RequestResetPasswordDto) {
    await this.authService.requestPasswordReset(dto.email);

    return {
      message: 'If a user exists with this email, a reset link has been sent.',
    };
  }

  @Get('reset-password')
  public async validateResetPasswordToken(@Query('token') token: string) {
    await this.authService.validateResetToken(token);

    return { message: 'Token is valid' };
  }

  @Post('reset-password')
  public async resetPassword(
    @Query('token') token: string,
    @Body() dto: ResetPasswordDto,
  ) {
    await this.authService.resetPassword(token, dto);

    return { message: 'Password has been reset successfully.' };
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  public async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SuccessResponse> {
    const refreshToken = req.cookies['refreshToken'] as string;

    await this.authService.logout(refreshToken);

    res.clearCookie('refreshToken');
    return { message: 'User logged out successfully' };
  }

  @Post('logout-all')
  @UseGuards(JwtAuthGuard)
  public async logoutAll(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SuccessResponse> {
    const refreshToken = req.cookies['refreshToken'] as string;

    await this.authService.logoutAll(refreshToken);

    res.clearCookie('refreshToken');
    return { message: 'User logged out from all devices successfully' };
  }

  // --- Utils ---
  private getDeviceInfo(userAgent?: string): string {
    if (!userAgent) return 'unknown';

    const parser = new UAParser(userAgent);
    const result = parser.getResult();

    const os = result.os.name || 'Unknown OS';
    const osVersion = result.os.version || '';
    const browser = result.browser.name || 'Unknown Browser';
    const browserVersion = result.browser.major || '';

    return `${os} ${osVersion} / ${browser} ${browserVersion}`;
  }
}
