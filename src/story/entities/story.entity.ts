import { User } from 'src/user/entities/user.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  BaseEntity,
} from 'typeorm';
import { Page } from './page.entity';

@Entity('stories')
export class Story extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'boolean', default: false })
  isDraft: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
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
}
