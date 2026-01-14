import {
  ClassSerializerInterceptor,
  Controller,
  Get,
  Param,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { SuccessResponse } from 'src/common/types/success-response';

import { UserService } from '../services/user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { User } from '../entities/user.entity';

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
}
