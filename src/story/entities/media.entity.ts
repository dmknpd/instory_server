import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  BaseEntity,
  OneToOne,
} from 'typeorm';
import { Page } from './page.entity';

export enum MediaType {
  PHOTO = 'photo',
  VIDEO = 'video',
}

@Entity('medias')
export class Media extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: MediaType })
  type: MediaType;

  @Column({ type: 'varchar', length: 255 })
  path: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  thumbnail: string;

  @Column('simple-json', { nullable: true })
  srcSet: { [size: string]: string };

  @CreateDateColumn()
  createdAt: Date;

  // --- Relations ---
  @OneToOne(() => Page, (page) => page.media)
  page: Page;
}
