import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import { JwtAuthGuard } from 'src/user/auth/guards/jwt-auth.guard';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import {
  PaginatedSuccessResponse,
  SuccessResponse,
} from 'src/common/types/success-response';
import { CommentService } from '../services/comment.service';
import { CreateCommentDto, UpdateCommentDto } from '../dtos/comment.dto';
import { Comment } from '../entities/comment.entity';
import { CommentWithExtras } from '../repositories/comment.repository';

@Controller('stories/:storyId/pages/:pageId/comments')
@UseGuards(JwtAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class CommentController {
  constructor(private readonly commentService: CommentService) {}

  @Get()
  public async getCommentsPaginated(
    @Param('pageId') pageId: number,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortDir') sortDir: 'ASC' | 'DESC' = 'DESC',
    @CurrentUser('id') userId: number,
  ): Promise<PaginatedSuccessResponse<CommentWithExtras[]>> {
    const [comments, total] =
      await this.commentService.getPageCommentsPaginated(
        userId,
        pageId,
        page,
        limit,
        sortDir,
      );

    return {
      message: 'Comments fetched successfully',
      data: comments,
      pagination: {
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      },
    };
  }

  @Get(':commentId/replies')
  public async getCommentRepliesPaginated(
    @Param('commentId') commentId: number,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortDir') sortDir: 'ASC' | 'DESC' = 'DESC',
    @CurrentUser('id') userId: number,
  ): Promise<PaginatedSuccessResponse<CommentWithExtras[]>> {
    const [replies, total] =
      await this.commentService.getCommentRepliesPaginated(
        userId,
        commentId,
        page,
        limit,
        sortDir,
      );

    return {
      message: 'Replies fetched successfully',
      data: replies,
      pagination: {
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      },
    };
  }

  @Post()
  public async createComment(
    @Param('pageId') pageId: number,
    @Body() dto: CreateCommentDto,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse<Comment>> {
    const comment = await this.commentService.createComment(
      pageId,
      userId,
      dto,
    );

    return { message: 'Comment created successfully', data: comment! };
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
