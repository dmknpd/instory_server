import {
  ClassSerializerInterceptor,
  Controller,
  Param,
  Post,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import { JwtAuthGuard } from 'src/user/auth/guards/jwt-auth.guard';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { SuccessResponse } from 'src/common/types/success-response';
import { LikeService } from '../services/like.service';

@Controller('stories/:id/like')
@UseGuards(JwtAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class LikeController {
  constructor(private readonly likeService: LikeService) {}

  @Post()
  public async toggleLike(
    @Param('id') storyId: number,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    const result = await this.likeService.toggleLike(userId, storyId);

    return {
      message: result.liked
        ? 'Story liked successfully'
        : 'Story unliked successfully',
    };
  }
}
