import { User } from 'src/user/entities/user.entity';
import { Story } from './story.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  CreateDateColumn,
  Unique,
} from 'typeorm';

@Entity('likes')
@Unique(['user', 'story'])
export class Like {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  // --- Relations ---
  @ManyToOne(() => User, (user) => user.likes, { onDelete: 'CASCADE' })
  user: User;

  @ManyToOne(() => Story, (story) => story.likes, { onDelete: 'CASCADE' })
  story: Story;
}
