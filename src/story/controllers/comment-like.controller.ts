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
import { CommentLikeService } from '../services/comment-like.service';

@Controller('stories/:storyId/pages/:pageId/comments/:commentId/like')
@UseGuards(JwtAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class CommentLikeController {
  constructor(private readonly commentLikeService: CommentLikeService) {}

  @Post()
  public async toggleLike(
    @Param('commentId') commentId: number,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    const result = await this.commentLikeService.toggleLike(userId, commentId);

    return {
      message: result.liked
        ? 'Comment liked successfully'
        : 'Comment unliked successfully',
    };
  }
}
