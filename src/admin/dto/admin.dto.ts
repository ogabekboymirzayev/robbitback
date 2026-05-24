import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Role } from '@prisma/client';

// ─── Change Role ─────────────────────────────────────────────────────────────

export class ChangeRoleDto {
  @ApiProperty({ enum: Role, example: Role.MENTOR })
  @IsEnum(Role)
  role: Role;
}

// ─── Reset Password ───────────────────────────────────────────────────────────

export class ResetPasswordDto {
  @ApiProperty({
    example: 'NewPass@456',
    description:
      'Min 8 chars, 1 uppercase, 1 number, 1 special char',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(64)
  @Matches(
    /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).+$/,
    {
      message:
        'Password must have uppercase, number, and special character',
    },
  )
  newPassword: string;
}

// ─── Create Branch ────────────────────────────────────────────────────────────

export class CreateBranchDto {
  @ApiProperty({ example: 'Chimboy filiali' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ example: 'Chimboy sh., Abdulla Qodiriy ko\'chasi 12' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;
}

// ─── Update Branch ────────────────────────────────────────────────────────────

export class UpdateBranchDto {
  @ApiPropertyOptional({ example: 'Nukus filiali' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ example: 'Nukus sh., Berdaq ko\'chasi 5' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;
}

// ─── User Query ───────────────────────────────────────────────────────────────

export class UserQueryDto {
  @ApiPropertyOptional({ example: '1', description: 'Page number' })
  @IsOptional()
  @IsString()
  page?: string;

  @ApiPropertyOptional({ example: '20', description: 'Items per page (max 100)' })
  @IsOptional()
  @IsString()
  limit?: string;

  @ApiPropertyOptional({ enum: Role })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @ApiPropertyOptional({ example: 'uuid-of-branch' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ example: 'amirxon' })
  @IsOptional()
  @IsString()
  search?: string;
}
