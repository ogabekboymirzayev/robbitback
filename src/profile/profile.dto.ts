import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Amirxon' })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({ example: 'Murodov' })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiPropertyOptional({ example: 24 })
  @IsOptional()
  @IsNumber()
  age?: number;

  @ApiPropertyOptional({ example: '+998 99 906 33 10' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 'Chimboy' })
  @IsOptional()
  @IsString()
  branch?: string;

  @ApiPropertyOptional({ enum: ['male', 'female'] })
  @IsOptional()
  @IsEnum(['male', 'female'])
  gender?: 'male' | 'female';
}

export class ChangePasswordDto {
  @ApiPropertyOptional({ example: 'OldPass@123' })
  @IsString()
  oldPassword: string;

  @ApiPropertyOptional({ example: 'NewPass@456' })
  @IsString()
  newPassword: string;
}
