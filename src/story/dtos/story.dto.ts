import {
  IsNotEmpty,
  IsOptional,
  IsNumber,
  ValidateNested,
  IsArray,
  MinLength,
  MaxLength,
} from 'class-validator';
import { Type, Transform, plainToClass } from 'class-transformer';
import { CreatePageDto } from './page.dto';

export class UpdatePageItemDto {
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  id?: number;

  @IsOptional()
  @MinLength(3, { message: 'Title must be at least 3 characters' })
  @MaxLength(100, { message: 'Title must be at most 100 characters' })
  @Type(() => String)
  title?: string;

  @IsOptional()
  @MaxLength(2000, { message: 'Description must be at most 2000 characters' })
  @Type(() => String)
  description?: string;

  @IsNotEmpty({ message: 'Order is required' })
  @IsNumber()
  @Type(() => Number)
  order: number;

  @IsOptional()
  @Type(() => Boolean)
  replaceMedia?: boolean;
}

export class UpdateStoryDto {
  @IsNotEmpty({ message: 'Pages is required' })
  @IsArray({ message: 'Pages must be a valid array' })
  @ValidateNested({ each: true })
  @Transform(({ value }) => {
    return plainToClass(UpdatePageItemDto, JSON.parse(value));
  })
  @Type(() => UpdatePageItemDto)
  pages: UpdatePageItemDto[];

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (value === 'false' || value === false) return false;
    if (value === 'true' || value === true) return true;
    return undefined;
  })
  isDraft?: boolean;
}

export class CreateStoryDto {
  @IsNotEmpty({ message: 'Pages is required' })
  @IsArray({ message: 'Pages must be a valid array' })
  @ValidateNested({ each: true })
  @Transform(({ value }) => {
    return plainToClass(CreatePageDto, JSON.parse(value));
  })
  @Type(() => CreatePageDto)
  pages: CreatePageDto[];

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (value === 'false' || value === false) return false;
    if (value === 'true' || value === true) return true;
    return undefined;
  })
  isDraft?: boolean;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  parentId?: number;
}
