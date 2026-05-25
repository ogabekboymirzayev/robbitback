import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'superadmin', description: 'Unique username' })
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message:
      'Foydalanuvchi nomida faqat harflar, raqamlar va pastki chiziq bo‘lishi mumkin',
  })
  username: string;

  @ApiProperty({ example: 'admin@robbit.uz' })
  @IsEmail({}, { message: 'Email formati noto‘g‘ri' })
  email: string;

  /**
   * Password rules: min 8 chars, at least one uppercase,
   * one number, one special character
   */
  @ApiProperty({
    example: 'Secret@123',
    description:
      'Min 8 chars, 1 uppercase, 1 number, 1 special char (!@#$%^&*)',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(64)
  @Matches(
    /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).+$/,
    {
      message:
        'Parolda kamida bitta katta harf, bitta raqam va bitta maxsus belgi bo‘lishi kerak',
    },
  )
  password: string;

  @ApiPropertyOptional({ example: 'uuid-of-branch' })
  @IsOptional()
  @IsUUID()
  branchId?: string;
}
