import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository, SelectQueryBuilder } from 'typeorm';

import { AbstractRepository } from 'src/common/repositories/abstract.repository';
import { Comment } from '../entities/comment.entity';

export type CommentWithExtras = Comment & {
  isLiked: boolean;
  replyCount: number;
  parentId: number | null;
};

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
    parentId?: number,
  ): Promise<Comment> {
    return this.create({
      content,
      user: { id: userId },
      page: { id: pageId },
      parent: parentId ? { id: parentId } : undefined,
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
  ): Promise<[CommentWithExtras[], number]> {
    const qb = this.buildCommentQuery(userId, order)
      .where('c.pageId = :pageId', { pageId })
      .andWhere('c.parentId IS NULL')
      .skip(skip)
      .take(take);

    const comments = await this.mapWithExtras(qb);

    const total = await this.repository.count({
      where: { page: { id: pageId }, parent: IsNull() },
    });

    return [comments, total];
  }

  public async findRepliesPaginated(
    userId: number,
    parentId: number,
    skip: number,
    take: number,
    order: 'ASC' | 'DESC' = 'DESC',
  ): Promise<[CommentWithExtras[], number]> {
    const qb = this.buildCommentQuery(userId, order)
      .where('c.parentId = :parentId', { parentId })
      .skip(skip)
      .take(take);

    const replies = await this.mapWithExtras(qb);

    const total = await this.repository.count({
      where: { parent: { id: parentId } },
    });

    return [replies, total];
  }

  // --- Private helpers ---

  private buildCommentQuery(
    userId: number,
    order: 'ASC' | 'DESC',
  ): SelectQueryBuilder<Comment> {
    return this.repository
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.user', 'user')
      .leftJoin(
        'comment_likes',
        'cl',
        'cl.commentId = c.id AND cl.userId = :userId',
        { userId },
      )
      .addSelect(
        'CASE WHEN cl.id IS NOT NULL THEN true ELSE false END',
        'isLiked',
      )
      .addSelect(
        '(SELECT COUNT(*) FROM comments sub WHERE sub."parentId" = c.id)',
        'replyCount',
      )
      .addSelect('c."parentId"', 'parentId')
      .orderBy('c.createdAt', order);
  }

  private async mapWithExtras(
    qb: SelectQueryBuilder<Comment>,
  ): Promise<CommentWithExtras[]> {
    const { entities, raw } = await qb.getRawAndEntities();

    const rawResults = raw as {
      isLiked: boolean;
      replyCount: string;
      parentId: number | null;
    }[];

    return entities.map((entity, i) => ({
      ...entity,
      isLiked: Boolean(rawResults[i].isLiked),
      replyCount: Number(rawResults[i].replyCount),
      parentId: rawResults[i].parentId ?? null,
    }));
  }
}
