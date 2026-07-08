import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AbstractRepository } from 'src/common/repositories/abstract.repository';
import { Comment } from '../entities/comment.entity';

@Injectable()
export class CommentRepository extends AbstractRepository<Comment> {
  constructor(
    @InjectRepository(Comment)
    repository: Repository<Comment>,
  ) {
    super(repository);
  }

  public createComment(
    userId: number,
    pageId: number,
    content: string,
  ): Promise<Comment> {
    return this.create({
      content,
      user: { id: userId },
      page: { id: pageId },
    });
  }

  public updateComment(
    commentId: number,
    content: string,
  ): Promise<Comment | null> {
    return this.update(commentId, { content });
  }

  public findPageCommentsPaginated(
    userId: number,
    pageId: number,
    skip: number,
    take: number,
    order: 'ASC' | 'DESC' = 'DESC',
  ): Promise<[Comment[], number]> {
    const qb = this.repository
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.user', 'user')
      .leftJoin(
        'comment_likes',
        'cl',
        'cl.commentId = comment.id AND cl.userId = :userId',
        { userId },
      )
      .addSelect(
        'CASE WHEN cl.id IS NOT NULL THEN true ELSE false END',
        'comment_isLikedByUser',
      )
      .where('comment.pageId = :pageId', { pageId })
      .orderBy('comment.createdAt', order)
      .skip(skip)
      .take(take);

    return qb.getManyAndCount();
  }
}
