import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';

export class GenerateTestDto {
  @ApiProperty({ example: 'Python o\'zgaruvchilar' })
  @IsString()
  topic: string;

  @ApiProperty({ example: 1 })
  @IsNumber()
  courseId: number;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @IsNumber()
  count?: number;

  @ApiPropertyOptional({
    example: 'multiple_choice',
    description: 'multiple_choice | open_ended | mixed',
  })
  @IsOptional()
  @IsString()
  type?: string;
}

export class EvaluateTextDto {
  @ApiProperty({ example: 'Python va C da o\'zgaruvchilarning farqini tushuntiring' })
  @IsString()
  question: string;

  @ApiProperty({ example: 'Python da type e\'lon qilinmaydi, C da e\'lon qilinadi' })
  @IsString()
  answer: string;
}

export class EvaluateCodeDto {
  @ApiProperty({ example: 'Fibonacci ketma-ketligini yozing' })
  @IsString()
  question: string;

  @ApiProperty({ example: 'def fib(n): return n if n<=1 else fib(n-1)+fib(n-2)' })
  @IsString()
  code: string;

  @ApiPropertyOptional({ example: 'python' })
  @IsOptional()
  @IsString()
  language?: string;
}
