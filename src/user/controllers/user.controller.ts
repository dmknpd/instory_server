import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Get,
  Param,
  Patch,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { SuccessResponse } from 'src/common/types/success-response';

import { UserService } from '../services/user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { User } from '../entities/user.entity';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { ChangePasswordDto } from '../dtos/change-password.dto';

@Controller('users')
@UseInterceptors(ClassSerializerInterceptor)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @UseGuards(JwtAuthGuard)
  @Get(':id')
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
  public async updateMyPassword(
    @Body() dto: ChangePasswordDto,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.userService.changePassword(userId, dto);

    return {
      message: 'User password updated successfully',
    };
  }
}
