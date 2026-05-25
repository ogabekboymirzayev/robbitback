import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  ChangeRoleDto,
  CreateBranchDto,
  ResetPasswordDto,
  UpdateBranchDto,
  UserQueryDto,
} from './dto/admin.dto';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  // ═══════════════════════════════════════════════════
  //  USERS
  // ═══════════════════════════════════════════════════

  async getUsers(query: UserQueryDto) {
    const page = Math.max(parseInt(query.page ?? '1', 10), 1);
    const limit = Math.min(parseInt(query.limit ?? '20', 10), 100);
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.role) where.role = query.role;
    if (query.branchId) where.branchId = query.branchId;
    if (query.search) {
      where.OR = [
        { username: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
          branch: { select: { id: true, name: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getUserById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        branch: { select: { id: true, name: true, address: true } },
      },
    });
    if (!user) throw new NotFoundException('Foydalanuvchi topilmadi');
    return user;
  }

  async toggleActive(targetId: string, requesterId: string) {
    const target = await this.prisma.user.findUnique({
      where: { id: targetId },
    });
    if (!target) throw new NotFoundException('Foydalanuvchi topilmadi');

    // Prevent self-deactivation
    if (target.id === requesterId) {
      throw new ForbiddenException('O‘zingizning hisobingizni faolsizlantira olmaysiz');
    }

    // Protect other super_admins
    if (target.role === Role.SUPER_ADMIN) {
      throw new ForbiddenException('Super adminni faolsizlantirib bo‘lmaydi');
    }

    const updated = await this.prisma.user.update({
      where: { id: targetId },
      data: { isActive: !target.isActive },
      select: { id: true, username: true, isActive: true },
    });

    return {
      message: `Foydalanuvchi ${updated.username} holati ${updated.isActive ? 'faol' : 'faolsiz'} bo‘ldi`,
      user: updated,
    };
  }

  async resetPassword(targetId: string, dto: ResetPasswordDto) {
    const target = await this.prisma.user.findUnique({
      where: { id: targetId },
    });
    if (!target) throw new NotFoundException('Foydalanuvchi topilmadi');

    const passwordHash = await bcrypt.hash(dto.newPassword, 10)

    await this.prisma.user.update({
      where: { id: targetId },
      data: {
        passwordHash,
        refreshToken: null, // invalidate existing sessions
      },
    });

    return { message: 'Parol muvaffaqiyatli tiklandi. Barcha sessiyalar bekor qilindi.' };
  }

  async changeRole(
    targetId: string,
    dto: ChangeRoleDto,
    requesterId: string,
  ) {
    const target = await this.prisma.user.findUnique({
      where: { id: targetId },
    });
    if (!target) throw new NotFoundException('Foydalanuvchi topilmadi');

    if (target.id === requesterId) {
      throw new ForbiddenException('O‘zingizning rolingizni o‘zgartira olmaysiz');
    }

    const updated = await this.prisma.user.update({
      where: { id: targetId },
      data: { role: dto.role },
      select: { id: true, username: true, role: true },
    });

    return {
      message: `Rol yangilandi: ${dto.role}`,
      user: updated,
    };
  }

  // ═══════════════════════════════════════════════════
  //  STATS
  // ═══════════════════════════════════════════════════

  async getStats() {
    const [
      totalUsers,
      activeUsers,
      totalMentors,
      totalStudents,
      totalBranches,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { isActive: true } }),
      this.prisma.user.count({ where: { role: Role.MENTOR } }),
      this.prisma.user.count({ where: { role: Role.STUDENT } }),
      this.prisma.branch.count(),
    ]);

    const usersByBranch = await this.prisma.branch.findMany({
      select: {
        id: true,
        name: true,
        _count: { select: { users: true } },
      },
      orderBy: { name: 'asc' },
    });

    return {
      users: {
        total: totalUsers,
        active: activeUsers,
        inactive: totalUsers - activeUsers,
        mentors: totalMentors,
        students: totalStudents,
      },
      branches: {
        total: totalBranches,
        breakdown: usersByBranch.map((b) => ({
          id: b.id,
          name: b.name,
          userCount: b._count.users,
        })),
      },
    };
  }

  // ═══════════════════════════════════════════════════
  //  BRANCHES
  // ═══════════════════════════════════════════════════

  async getBranches() {
    return this.prisma.branch.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { users: true } } },
    });
  }

  async getBranchById(id: string) {
    const branch = await this.prisma.branch.findUnique({
      where: { id },
      include: { _count: { select: { users: true } } },
    });
    if (!branch) throw new NotFoundException('Filial topilmadi');
    return branch;
  }

  async createBranch(dto: CreateBranchDto) {
    const existing = await this.prisma.branch.findUnique({
      where: { name: dto.name },
    });
    if (existing) throw new ConflictException('Bu nomdagi filial allaqachon mavjud');

    return this.prisma.branch.create({ data: dto });
  }

  async updateBranch(id: string, dto: UpdateBranchDto) {
    await this.getBranchById(id); // 404 check

    if (dto.name) {
      const conflict = await this.prisma.branch.findFirst({
        where: { name: dto.name, NOT: { id } },
      });
      if (conflict) throw new ConflictException('Filial nomi allaqachon band');
    }

    return this.prisma.branch.update({ where: { id }, data: dto });
  }

  async deleteBranch(id: string) {
    await this.getBranchById(id);

    const usersInBranch = await this.prisma.user.count({
      where: { branchId: id },
    });

    if (usersInBranch > 0) {
      throw new ConflictException(
        `Filialni o‘chirib bo‘lmaydi: unga ${usersInBranch} ta foydalanuvchi biriktirilgan`,
      );
    }

    await this.prisma.branch.delete({ where: { id } });
    return { message: 'Filial muvaffaqiyatli o‘chirildi' };
  }
}
