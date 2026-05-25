import {
  Controller,
  Get,
  Patch,
  Post,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { AdminService } from './admin.service';
import {
  ChangeRoleDto,
  CreateBranchDto,
  ResetPasswordDto,
  UpdateBranchDto,
  UserQueryDto,
} from './dto/admin.dto';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard, RolesGuard)
@Controller('admin')
export class AdminController {
  constructor(private adminService: AdminService) {}

  // ═══════════════════════════════════════════════════
  //  USERS
  // ═══════════════════════════════════════════════════

  @Get('users')
  @Roles(Role.SUPER_ADMIN, Role.MENTOR)
  @ApiOperation({ summary: 'Barcha foydalanuvchilar ro‘yxati (sahifalangan, filtrlash mumkin)' })
  @ApiResponse({ status: 200, description: 'Sahifalangan foydalanuvchilar ro‘yxati' })
  getUsers(@Query() query: UserQueryDto) {
    return this.adminService.getUsers(query);
  }

  @Get('users/:id')
  @Roles(Role.SUPER_ADMIN, Role.MENTOR)
  @ApiOperation({ summary: 'ID bo‘yicha bitta foydalanuvchini olish' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Foydalanuvchi topildi' })
  @ApiResponse({ status: 404, description: 'Foydalanuvchi topilmadi' })
  getUserById(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getUserById(id);
  }

  @Patch('users/:id/toggle-active')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Foydalanuvchi hisobini yoqish / o‘chirish' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Holat muvaffaqiyatli o‘zgartirildi' })
  @ApiResponse({ status: 403, description: 'O‘zingizni yoki super adminni faolsizlantirib bo‘lmaydi' })
  toggleActive(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') requesterId: string,
  ) {
    return this.adminService.toggleActive(id, requesterId);
  }

  @Patch('users/:id/reset-password')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Foydalanuvchi parolini tiklash (admin amali)' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Parol tiklandi, sessiyalar bekor qilindi' })
  resetPassword(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ResetPasswordDto,
  ) {
    return this.adminService.resetPassword(id, dto);
  }

  @Patch('users/:id/role')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Foydalanuvchi rolini o‘zgartirish' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Rol yangilandi' })
  changeRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeRoleDto,
    @CurrentUser('id') requesterId: string,
  ) {
    return this.adminService.changeRole(id, dto, requesterId);
  }

  // ═══════════════════════════════════════════════════
  //  STATS
  // ═══════════════════════════════════════════════════

  @Get('stats')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Platform statistikasi (foydalanuvchilar va filiallar taqsimoti)' })
  @ApiResponse({ status: 200, description: 'Statistika obyekti' })
  getStats() {
    return this.adminService.getStats();
  }

  // ═══════════════════════════════════════════════════
  //  BRANCHES
  // ═══════════════════════════════════════════════════

  @Get('branches')
  @Roles(Role.SUPER_ADMIN, Role.MENTOR)
  @ApiOperation({ summary: 'Barcha filiallar ro‘yxati' })
  getBranches() {
    return this.adminService.getBranches();
  }

  @Get('branches/:id')
  @Roles(Role.SUPER_ADMIN, Role.MENTOR)
  @ApiOperation({ summary: 'ID bo‘yicha bitta filialni olish' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  getBranchById(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getBranchById(id);
  }

  @Post('branches')
  @Roles(Role.SUPER_ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Yangi filial yaratish' })
  @ApiResponse({ status: 201, description: 'Filial yaratildi' })
  @ApiResponse({ status: 409, description: 'Filial nomi allaqachon mavjud' })
  createBranch(@Body() dto: CreateBranchDto) {
    return this.adminService.createBranch(dto);
  }

  @Patch('branches/:id')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Filialni yangilash' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  updateBranch(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBranchDto,
  ) {
    return this.adminService.updateBranch(id, dto);
  }

  @Delete('branches/:id')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Filialni o‘chirish (faqat unga foydalanuvchi biriktirilmagan bo‘lsa)' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'O‘chirildi' })
  @ApiResponse({ status: 409, description: 'Bu filialga hali ham foydalanuvchilar biriktirilgan' })
  deleteBranch(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.deleteBranch(id);
  }
}
