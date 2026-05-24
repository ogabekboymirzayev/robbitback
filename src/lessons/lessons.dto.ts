import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateLessonDto {
  @ApiProperty({ example: '1-dars: Scratchga kirish' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ example: 'Dars haqida qisqacha ma\'lumot' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 1 })
  @IsNumber()
  courseId: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  order?: number;
}

export class UpdateLessonDto extends PartialType(CreateLessonDto) {}
