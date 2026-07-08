import { User } from 'src/user/entities/user.entity';
import { Story } from 'src/story/entities/story.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Exclude, Expose } from 'class-transformer';

export enum NotificationType {
  LIKE = 'like',
  COMMENT = 'comment',
  STORY_REPLY = 'story_reply',
  COMMENT_LIKE = 'comment_like',
}

@Entity('notifications')
@Exclude()
export class Notification {
  @PrimaryGeneratedColumn()
  @Expose()
  id: number;

  @Column({ type: 'enum', enum: NotificationType })
  @Expose()
  type: NotificationType;

  @Column({ type: 'boolean', default: false })
  @Expose()
  isRead: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  @Expose()
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @Expose()
  recipient: User;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @Expose()
  actor: User;

  @ManyToOne(() => Story, { nullable: true, onDelete: 'CASCADE' })
  @Expose()
  story: Story;
}
