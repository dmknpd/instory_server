import { User } from 'src/user/entities/user.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Page } from './page.entity';
import { Like } from './like.entity';
import { Exclude, Expose } from 'class-transformer';

@Entity('stories')
@Exclude()
export class Story {
  @PrimaryGeneratedColumn()
  @Expose()
  id: number;

  @Column({ type: 'boolean', default: false })
  @Expose()
  isDraft: boolean;

  @Column({ type: 'int', default: 0 })
  @Expose()
  likeCount: number;

  @CreateDateColumn({ type: 'timestamptz' })
  @Expose()
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  @Expose()
  updatedAt: Date;

  // --- Relations ---
  @ManyToOne(() => User, (user) => user.stories, { onDelete: 'CASCADE' })
  @Expose()
  author: User;

  @OneToMany(() => Page, (page) => page.story, { cascade: true })
  @Expose()
  pages: Page[];

  @ManyToOne(() => Story, (story) => story.children, { nullable: true })
  @Expose()
  parent: Story;

  @OneToMany(() => Story, (story) => story.parent)
  @Expose()
  children: Story[];

  @OneToMany(() => Like, (like) => like.story)
  @Expose()
  likes: Like[];
}
