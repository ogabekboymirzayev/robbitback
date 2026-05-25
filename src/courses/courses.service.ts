import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import {
  CreateCourseDto,
  UpdateCourseDto,
  CreateReviewDto,
  CourseQueryDto,
} from './courses.dto';

@Injectable()
export class CoursesService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateCourseDto, mentorId: string) {
    return this.prisma.course.create({
      data: { ...dto, mentorId },
      include: { category: true },
    });
  }

  async findAll(query: CourseQueryDto) {
    const { categoryId, page = 1, limit = 10, search } = query;
    const skip = (page - 1) * limit;

    const where: any = { isPublished: true };
    if (categoryId) where.categoryId = categoryId;
    if (search) where.title = { contains: search, mode: 'insensitive' };

    const [data, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        skip,
        take: limit,
        include: {
          category: true,
          reviews: { select: { rating: true } },
          _count: { select: { lessons: true, enrollments: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.course.count({ where }),
    ]);

    const courses = data.map((c) => ({
      ...c,
      averageRating:
        c.reviews.length > 0
          ? c.reviews.reduce((a, b) => a + b.rating, 0) / c.reviews.length
          : 0,
      reviewsCount: c.reviews.length,
    }));

    return {
      data: courses,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findAllAdmin(query: CourseQueryDto) {
    const { page = 1, limit = 10, search } = query;
    const skip = (page - 1) * limit;
    const where: any = {};
    if (search) where.title = { contains: search, mode: 'insensitive' };

    const [data, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        skip,
        take: limit,
        include: { category: true, _count: { select: { lessons: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.course.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: number) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        category: true,
        lessons: { orderBy: { order: 'asc' } },
        reviews: {
          include: { user: { select: { id: true, firstName: true, lastName: true, avatar: true } } },
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { enrollments: true } },
      },
    });
    if (!course) throw new NotFoundException('Kurs topilmadi');
    return course;
  }

  async update(id: number, dto: UpdateCourseDto, userId: string, role: string) {
    const course = await this.prisma.course.findUnique({ where: { id } });
    if (!course) throw new NotFoundException('Kurs topilmadi');
    if (role !== 'SUPER_ADMIN' && course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu kursni tahrirlay olmaysiz');
    }
    return this.prisma.course.update({ where: { id }, data: dto });
  }

  async remove(id: number, userId: string, role: string) {
    const course = await this.prisma.course.findUnique({ where: { id } });
    if (!course) throw new NotFoundException('Kurs topilmadi');
    if (role !== 'SUPER_ADMIN' && course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu kursni o\'chira olmaysiz');
    }
    return this.prisma.course.delete({ where: { id } });
  }

  async publish(id: number) {
    return this.prisma.course.update({
      where: { id },
      data: { isPublished: true },
    });
  }

  async unpublish(id: number) {
    return this.prisma.course.update({
      where: { id },
      data: { isPublished: false },
    });
  }

  async createReview(courseId: number, userId: string, dto: CreateReviewDto) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) throw new NotFoundException('Kurs topilmadi');

    return this.prisma.review.upsert({
      where: { userId_courseId: { userId, courseId } },
      create: { userId, courseId, ...dto },
      update: { ...dto },
    });
  }

  async getReviews(courseId: number) {
    return this.prisma.review.findMany({
      where: { courseId },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Categories CRUD
  async createCategory(name: string) {
    return this.prisma.category.create({ data: { name } });
  }

  async getCategories() {
    return this.prisma.category.findMany({
      include: { _count: { select: { courses: true } } },
    });
  }
}
