import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Get,
  Param,
  Patch,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import { CACHE_TTL } from 'src/cache/cache.constants';
import { SuccessResponse } from 'src/common/types/success-response';

import { UserService } from '../services/user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { User } from '../entities/user.entity';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { ChangePasswordDto } from '../dtos/change-password.dto';
import { StorageFileInterceptor } from 'src/upload/interceptors/storage-file.interceptor';
import { MediaValidationPipe } from 'src/upload/pipe/media-validation.pipe';

@Controller('users')
@UseInterceptors(ClassSerializerInterceptor)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(CACHE_TTL.USER_DETAIL)
  public async getUser(
    @Param('id') id: number,
  ): Promise<SuccessResponse<User>> {
    const user = await this.userService.getByIdOrThrow(id);

    return {
      message: 'User fetched successfully',
      data: user,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Patch('me/password')
  public async changeMyPassword(
    @Body() dto: ChangePasswordDto,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.userService.changePassword(userId, dto);

    return {
      message: 'User password updated successfully',
    };
  }

  @UseGuards(JwtAuthGuard)
  @Patch('me/avatar')
  @UseInterceptors(StorageFileInterceptor('avatar'))
  public async uploadAvatar(
    @UploadedFile(new MediaValidationPipe(5, 'avatar'))
    avatar: Express.Multer.File,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.userService.saveAndUpdateAvatar(userId, avatar);

    return {
      message: 'User avatar updated successfully',
    };
  }
}
