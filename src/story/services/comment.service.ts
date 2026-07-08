import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CommentRepository,
  CommentWithExtras,
} from '../repositories/comment.repository';
import { CreateCommentDto, UpdateCommentDto } from '../dtos/comment.dto';
import { PageService } from './page.service';
import { NotificationQueueService } from 'src/queue/services/notification-queue.service';
import { Comment } from '../entities/comment.entity';

@Injectable()
export class CommentService {
  constructor(
    private readonly repository: CommentRepository,
    private readonly pageService: PageService,
    private readonly notificationQueueService: NotificationQueueService,
  ) {}

  public async createComment(
    pageId: number,
    userId: number,
    dto: CreateCommentDto,
  ) {
    const page = await this.pageService.getByIdOrThrow(pageId, [
      'story',
      'story.author',
    ]);

    const comment = await this.repository.createComment(
      userId,
      pageId,
      dto.content,
      dto.parentId,
    );

    // Notify story author (skip if commenter is the author)
    if (page.story.author.id !== userId) {
      await this.notificationQueueService.addCommentNotification(
        page.story.author.id,
        userId,
        page.story.id,
      );
    }

    return this.repository.findOneById(comment.id, [
      'user',
      'page',
      'page.story',
    ]);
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
    userId: number,
    pageId: number,
    page: number,
    limit: number,
    sortDir: 'ASC' | 'DESC' = 'DESC',
  ): Promise<[CommentWithExtras[], number]> {
    await this.pageService.getByIdOrThrow(pageId);

    const skip = (page - 1) * limit;

    return this.repository.findPageCommentsPaginated(
      userId,
      pageId,
      skip,
      limit,
      sortDir,
    );
  }

  public async getCommentRepliesPaginated(
    userId: number,
    commentId: number,
    page: number,
    limit: number,
    sortDir: 'ASC' | 'DESC' = 'DESC',
  ): Promise<[CommentWithExtras[], number]> {
    await this.getByIdOrThrow(commentId);

    const skip = (page - 1) * limit;

    return this.repository.findRepliesPaginated(
      userId,
      commentId,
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
