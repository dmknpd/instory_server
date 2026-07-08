import { Comment } from 'src/story/entities/comment.entity';
import { CommentLike } from 'src/story/entities/comment-like.entity';
import { Like } from 'src/story/entities/like.entity';
import { Story } from 'src/story/entities/story.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { UserRefreshToken } from '../auth/entities/user-refresh-token.entity';
import { Exclude, Expose } from 'class-transformer';

@Entity('users')
@Exclude()
export class User {
  @PrimaryGeneratedColumn()
  @Expose()
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 50 })
  @Expose()
  username: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  @Expose()
  avatar: string;

  @Column({ type: 'boolean', default: false })
  confirmed: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  @Expose()
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  // --- Relations ---
  @OneToMany(() => Story, (story) => story.author, { cascade: true })
  stories: Story[];

  @OneToMany(() => Comment, (comment) => comment.user)
  comments: Comment[];

  @OneToMany(() => Like, (like) => like.user)
  likes: Like[];

  @OneToMany(() => CommentLike, (cl) => cl.user)
  commentLikes: CommentLike[];

  @OneToMany(() => UserRefreshToken, (token) => token.user)
  tokens: UserRefreshToken[];
}
