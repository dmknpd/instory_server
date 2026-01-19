import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreatePageDto {
  @IsNotEmpty({ message: 'Title is required' })
  @MinLength(3, { message: 'Title must be at least 3 characters' })
  @MaxLength(100, { message: 'Title must be at most 50 characters' })
  @Type(() => String)
  title: string;

  @IsOptional()
  @MaxLength(2000, { message: 'Description must be at most 2000 characters' })
  @Type(() => String)
  description?: string;

  @IsNotEmpty({ message: 'Order is required' })
  @IsNumber()
  @Type(() => Number)
  order: number;
}

export class UpdatePageDto extends PartialType(CreatePageDto) {}
