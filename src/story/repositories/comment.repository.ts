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

  public async findPageCommentsPaginated(
    userId: number,
    pageId: number,
    skip: number,
    take: number,
    order: 'ASC' | 'DESC' = 'DESC',
  ): Promise<[(Comment & { isLiked: boolean })[], number]> {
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
        'isLiked',
      )
      .where('comment.pageId = :pageId', { pageId })
      .orderBy('comment.createdAt', order)
      .skip(skip)
      .take(take);

    const { entities, raw } = await qb.getRawAndEntities();

    const rawResults = raw as { isLiked: boolean }[];

    const comments: (Comment & { isLiked: boolean })[] = entities.map(
      (entity, i) => ({
        ...entity,
        isLiked: Boolean(rawResults[i].isLiked),
      }),
    );

    const total = await this.repository.count({
      where: { page: { id: pageId } },
    });

    return [comments, total];
  }
}
