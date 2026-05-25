import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ProfileService } from './profile.service';
import { ChangePasswordDto, UpdateProfileDto } from './profile.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Profile')
@Controller('profile')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ProfileController {
  constructor(private profileService: ProfileService) {}

  @Get('me')
  @ApiOperation({ summary: '[Auth] Mening profilim' })
  getProfile(@CurrentUser('id') userId: string) {
    return this.profileService.getProfile(userId);
  }

  @Patch('me')
  @ApiOperation({ summary: '[Auth] Profilni yangilash' })
  updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.profileService.updateProfile(userId, dto);
  }

  @Patch('me/password')
  @ApiOperation({ summary: '[Auth] Parolni o\'zgartirish' })
  changePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.profileService.changePassword(userId, dto);
  }

  @Post('me/avatar')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: '[Auth] Avatar yuklash' })
  @UseInterceptors(
    FileInterceptor('avatar', {
      storage: diskStorage({
        destination: './uploads/avatars',
        filename: (_req, file, cb) => {
          const name = `${uuidv4()}${extname(file.originalname)}`;
          cb(null, name);
        },
      }),
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          return cb(new Error('Faqat rasm fayllar'), false);
        }
        cb(null, true);
      },
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    }),
  )
  uploadAvatar(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.profileService.uploadAvatar(userId, file.filename);
  }

  @Delete('me/avatar')
  @ApiOperation({ summary: '[Auth] Avatarni o\'chirish' })
  deleteAvatar(@CurrentUser('id') userId: string) {
    return this.profileService.deleteAvatar(userId);
  }

  @Get('me/test-history')
  @ApiOperation({ summary: '[Auth] Test tarixi' })
  getTestHistory(
    @CurrentUser('id') userId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.profileService.getTestHistory(userId, page, limit);
  }

  @Get('me/certificates')
  @ApiOperation({ summary: '[Auth] Mening sertifikatlarim' })
  getCertificates(@CurrentUser('id') userId: string) {
    return this.profileService.getCertificates(userId);
  }

  // ADMIN endpoints
  @Get('users')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: '[SuperAdmin] Barcha foydalanuvchilar' })
  getAllUsers(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
  ) {
    return this.profileService.getAllUsers(page, limit, search);
  }

  @Patch('users/:id/role')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: '[SuperAdmin] Foydalanuvchi rolini o\'zgartirish' })
  changeRole(
    @Param('id', ParseUUIDPipe) targetId: string,
    @Body('role') role: string,
  ) {
    return this.profileService.changeUserRole(targetId, role);
  }
}
