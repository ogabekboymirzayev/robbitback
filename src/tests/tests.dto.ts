import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateQuestionDto {
  @ApiProperty({ example: 'O\'zgaruvchi nima vazifani bajaradi?' })
  @IsString()
  text: string;

  @ApiProperty({
    example: 'multiple_choice',
    description: 'multiple_choice | open_ended | code',
  })
  @IsString()
  type: string;

  @ApiPropertyOptional({
    example: ['Ma\'lumot saqlash', 'Dastur ishlatish', 'Xotira tozalash'],
  })
  @IsOptional()
  options?: string[];

  @ApiPropertyOptional({ example: 'Ma\'lumot saqlash' })
  @IsOptional()
  @IsString()
  correctAnswer?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  order?: number;
}

export class CreateTestDto {
  @ApiProperty({ example: 'O\'zgaruvchilar testi' })
  @IsString()
  title: string;

  @ApiProperty({ example: 1 })
  @IsNumber()
  courseId: number;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @IsNumber()
  lessonId?: number;

  @ApiPropertyOptional({ type: [CreateQuestionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateQuestionDto)
  questions?: CreateQuestionDto[];
}

export class AnswerItemDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  questionId: number;

  @ApiProperty({ example: 'Ma\'lumot saqlash' })
  @IsString()
  answer: string;

  @ApiPropertyOptional({ example: 5 })
  @IsOptional()
  @IsNumber()
  timeTaken?: number;
}

export class SubmitTestDto {
  @ApiProperty({ type: [AnswerItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnswerItemDto)
  answers: AnswerItemDto[];

  @ApiPropertyOptional({ example: 312 })
  @IsOptional()
  @IsNumber()
  timeTaken?: number;
}
