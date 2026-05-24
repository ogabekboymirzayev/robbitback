import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateLessonDto, UpdateLessonDto } from './lessons.dto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class LessonsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateLessonDto, userId: number, role: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: dto.courseId },
    });
    if (!course) throw new NotFoundException('Kurs topilmadi');
    if (role !== 'super_admin' && course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu kursga dars qo\'sha olmaysiz');
    }
    return this.prisma.lesson.create({ data: dto });
  }

  async findByCourse(courseId: number) {
    return this.prisma.lesson.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
    });
  }

  async findOne(id: number) {
    const lesson = await this.prisma.lesson.findUnique({ where: { id } });
    if (!lesson) throw new NotFoundException('Dars topilmadi');
    return lesson;
  }

  async update(
    id: number,
    dto: UpdateLessonDto,
    userId: number,
    role: string,
  ) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: { course: true },
    });
    if (!lesson) throw new NotFoundException('Dars topilmadi');
    if (role !== 'super_admin' && lesson.course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu darsni tahrirlay olmaysiz');
    }
    return this.prisma.lesson.update({ where: { id }, data: dto });
  }

  async remove(id: number, userId: number, role: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: { course: true },
    });
    if (!lesson) throw new NotFoundException('Dars topilmadi');
    if (role !== 'super_admin' && lesson.course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu darsni o\'chira olmaysiz');
    }
    // Delete video file if exists
    if (lesson.videoUrl) {
      const filePath = path.join(process.cwd(), lesson.videoUrl);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    return this.prisma.lesson.delete({ where: { id } });
  }

  async uploadVideo(id: number, filename: string, userId: number, role: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: { course: true },
    });
    if (!lesson) throw new NotFoundException('Dars topilmadi');
    if (role !== 'super_admin' && lesson.course.mentorId !== userId) {
      throw new ForbiddenException('Ruxsat yo\'q');
    }
    // Remove old video if exists
    if (lesson.videoUrl) {
      const old = path.join(process.cwd(), lesson.videoUrl);
      if (fs.existsSync(old)) fs.unlinkSync(old);
    }
    const videoUrl = `uploads/videos/${filename}`;
    return this.prisma.lesson.update({ where: { id }, data: { videoUrl } });
  }

  async markProgress(lessonId: number, userId: number) {
    return this.prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      create: { userId, lessonId, watched: true, watchedAt: new Date() },
      update: { watched: true, watchedAt: new Date() },
    });
  }

  async getCourseProgress(courseId: number, userId: number) {
    const [total, watched] = await Promise.all([
      this.prisma.lesson.count({ where: { courseId } }),
      this.prisma.lessonProgress.count({
        where: { userId, watched: true, lesson: { courseId } },
      }),
    ]);
    return {
      total,
      watched,
      percentage: total > 0 ? Math.round((watched / total) * 100) : 0,
    };
  }
}
