import { Type } from 'class-transformer';
import { IsNotEmpty, MaxLength } from 'class-validator';

export class CreateCommentDto {
  @IsNotEmpty({ message: 'Content is required' })
  @MaxLength(255, { message: 'Content must be at most 255 characters' })
  @Type(() => String)
  content: string;
}

export class UpdateCommentDto extends CreateCommentDto {}
