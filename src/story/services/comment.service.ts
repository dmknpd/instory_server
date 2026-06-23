import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { CommentRepository } from '../repositories/comment.repository';
import { CreateCommentDto, UpdateCommentDto } from '../dtos/comment.dto';
import { PageService } from './page.service';
import { Comment } from '../entities/comment.entity';

@Injectable()
export class CommentService {
  constructor(
    private readonly repository: CommentRepository,
    private readonly pageService: PageService,
  ) {}

  public async createComment(
    pageId: number,
    userId: number,
    dto: CreateCommentDto,
  ) {
    await this.pageService.getByIdOrThrow(pageId);

    return this.repository.createComment(userId, pageId, dto.content);
  }

  public async updateComment(
    commentId: number,
    userId: number,
    dto: UpdateCommentDto,
  ) {
    const comment = await this.getByIdOrThrow(commentId);

    this.validateOwnership(comment, userId);

    return this.repository.updateComment(commentId, dto.content);
  }

  public async getPageCommentsPaginated(
    pageId: number,
    page: number,
    limit: number,
    sortDir: 'ASC' | 'DESC' = 'DESC',
  ): Promise<[Comment[], number]> {
    await this.pageService.getByIdOrThrow(pageId);

    const skip = (page - 1) * limit;

    return this.repository.findPageCommentsPaginated(
      pageId,
      skip,
      limit,
      sortDir,
    );
  }

  public async deleteById(commentId: number, userId: number): Promise<void> {
    const comment = await this.getByIdOrThrow(commentId);

    this.validateOwnership(comment, userId);

    await this.repository.deleteById(commentId);
  }

  public async getByIdOrThrow(id: number) {
    const comment = await this.repository.findOneById(id, ['user']);

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    return comment;
  }

  private validateOwnership(comment: Comment, userId: number) {
    if (comment.user.id !== userId) {
      throw new ForbiddenException('You can only modify your own comments');
    }
  }
}
