import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
} from 'typeorm';
import { Page } from './page.entity';

export enum MediaType {
  IMAGE = 'image',
  VIDEO = 'video',
}

@Entity('medias')
export class Media {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: MediaType })
  type: MediaType;

  @Column({ type: 'varchar', length: 255 })
  path: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  thumbnail?: string;

  @Column('simple-json', { nullable: true })
  srcSet?: { [size: string]: string };

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  // --- Relations ---
  @OneToOne(() => Page, (page) => page.media)
  page: Page;
}
