import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  BaseEntity,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Story } from './story.entity';
import { Media } from './media.entity';
import { Comment } from './comment.entity';

@Entity('pages')
export class Page extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  order: number;

  @Column({ type: 'varchar', length: 100 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  // --- Relations ---
  @ManyToOne(() => Story, (story) => story.pages, { onDelete: 'CASCADE' })
  story: Story;

  @OneToOne(() => Media, (media) => media.page, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  media: Media;

  @OneToMany(() => Comment, (comment) => comment.page)
  comments: Comment[];
}
