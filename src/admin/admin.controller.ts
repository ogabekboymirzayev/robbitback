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
  @ApiOperation({ summary: 'List all users (paginated, filterable)' })
  @ApiResponse({ status: 200, description: 'Paginated user list' })
  getUsers(@Query() query: UserQueryDto) {
    return this.adminService.getUsers(query);
  }

  @Get('users/:id')
  @Roles(Role.SUPER_ADMIN, Role.MENTOR)
  @ApiOperation({ summary: 'Get a single user by ID' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'User found' })
  @ApiResponse({ status: 404, description: 'User not found' })
  getUserById(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getUserById(id);
  }

  @Patch('users/:id/toggle-active')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Activate / deactivate a user account' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Toggle successful' })
  @ApiResponse({ status: 403, description: 'Cannot deactivate self or super admin' })
  toggleActive(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') requesterId: string,
  ) {
    return this.adminService.toggleActive(id, requesterId);
  }

  @Patch('users/:id/reset-password')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: "Reset a user's password (admin action)" })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Password reset, sessions invalidated' })
  resetPassword(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ResetPasswordDto,
  ) {
    return this.adminService.resetPassword(id, dto);
  }

  @Patch('users/:id/role')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: "Change a user's role" })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Role updated' })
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
  @ApiOperation({ summary: 'Platform statistics (users, branches breakdown)' })
  @ApiResponse({ status: 200, description: 'Stats object' })
  getStats() {
    return this.adminService.getStats();
  }

  // ═══════════════════════════════════════════════════
  //  BRANCHES
  // ═══════════════════════════════════════════════════

  @Get('branches')
  @Roles(Role.SUPER_ADMIN, Role.MENTOR)
  @ApiOperation({ summary: 'List all branches' })
  getBranches() {
    return this.adminService.getBranches();
  }

  @Get('branches/:id')
  @Roles(Role.SUPER_ADMIN, Role.MENTOR)
  @ApiOperation({ summary: 'Get a single branch by ID' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  getBranchById(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getBranchById(id);
  }

  @Post('branches')
  @Roles(Role.SUPER_ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new branch (filial)' })
  @ApiResponse({ status: 201, description: 'Branch created' })
  @ApiResponse({ status: 409, description: 'Branch name already exists' })
  createBranch(@Body() dto: CreateBranchDto) {
    return this.adminService.createBranch(dto);
  }

  @Patch('branches/:id')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update a branch' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  updateBranch(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBranchDto,
  ) {
    return this.adminService.updateBranch(id, dto);
  }

  @Delete('branches/:id')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete a branch (only if no users assigned)' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Deleted' })
  @ApiResponse({ status: 409, description: 'Users still assigned to this branch' })
  deleteBranch(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.deleteBranch(id);
  }
}
