import {
  IsNotEmpty,
  IsOptional,
  IsNumber,
  ValidateNested,
  IsArray,
} from 'class-validator';
import { Type, Transform, plainToClass } from 'class-transformer';
import { CreatePageDto } from './page.dto';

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
  @Type(() => Boolean)
  isDraft?: boolean;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  parentId?: number;
}
