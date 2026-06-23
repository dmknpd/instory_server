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

@Entity('stories')
export class Story {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'boolean', default: false })
  isDraft: boolean;

  @Column({ type: 'int', default: 0 })
  likeCount: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  // --- Relations ---
  @ManyToOne(() => User, (user) => user.stories, { onDelete: 'CASCADE' })
  author: User;

  @OneToMany(() => Page, (page) => page.story, { cascade: true })
  pages: Page[];

  @ManyToOne(() => Story, (story) => story.children, { nullable: true })
  parent: Story;

  @OneToMany(() => Story, (story) => story.parent)
  children: Story[];

  @OneToMany(() => Like, (like) => like.story)
  likes: Like[];
}
