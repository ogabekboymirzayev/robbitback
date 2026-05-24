import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'superadmin', description: 'Username' })
  @IsString()
  username: string;

  @ApiProperty({ example: 'Admin@1234!' })
  @IsString()
  @MinLength(8)
  password: string;
}
