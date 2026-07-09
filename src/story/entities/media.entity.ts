import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Page } from './page.entity';

export enum MediaType {
  IMAGE = 'image',
  VIDEO = 'video',
  GIF = 'gif',
}

@Entity('medias')
export class Media {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: MediaType })
  type: MediaType;

  @Column({ type: 'varchar', length: 255 })
  path: string;

  @Column({ type: 'varchar', length: 255 })
  dirName: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  thumbnail?: string;

  @Column({ type: 'text', nullable: true })
  srcSet?: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  // --- Relations ---
  @OneToOne(() => Page, (page) => page.media, {
    onDelete: 'CASCADE',
    cascade: true,
    nullable: true,
  })
  @JoinColumn({ name: 'pageId' })
  page: Page;
}
