import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Param,
  Patch,
  Post,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import { JwtAuthGuard } from 'src/user/auth/guards/jwt-auth.guard';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { SuccessResponse } from 'src/common/types/success-response';
import { CommentService } from '../services/comment.service';
import { CreateCommentDto, UpdateCommentDto } from '../dtos/comment.dto';

@Controller('stories/:storyId/pages/:pageId/comments')
@UseGuards(JwtAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class CommentController {
  constructor(private readonly commentService: CommentService) {}

  @Post()
  public async createComment(
    @Param('pageId') pageId: number,
    @Body() dto: CreateCommentDto,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.commentService.createComment(pageId, userId, dto);

    return { message: 'Comment created successfully' };
  }

  @Patch(':commentId')
  public async updateComment(
    @Param('commentId') commentId: number,
    @Body() dto: UpdateCommentDto,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.commentService.updateComment(commentId, userId, dto);

    return { message: 'Comment updated successfully' };
  }

  @Delete(':commentId')
  public async deleteComment(
    @Param('commentId') commentId: number,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.commentService.deleteById(commentId, userId);

    return { message: 'Comment deleted successfully' };
  }
}
