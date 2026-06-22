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
}
