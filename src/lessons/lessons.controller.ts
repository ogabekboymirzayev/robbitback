import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Res,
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
import type { Response } from "express";
import * as fs from 'fs';
import * as path from 'path';
import { LessonsService } from './lessons.service';
import { CreateLessonDto, UpdateLessonDto } from './lessons.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Lessons')
@Controller('lessons')
export class LessonsController {
  constructor(private lessonsService: LessonsService) {}

  @Get('course/:courseId')
  @ApiOperation({ summary: 'Kursning barcha darslari' })
  findByCourse(@Param('courseId', ParseIntPipe) courseId: number) {
    return this.lessonsService.findByCourse(courseId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Bitta dars tafsilotlari' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.lessonsService.findOne(id);
  }

  @Get(':id/stream')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Auth] Video stream (Range header qo\'llab-quvvatlanadi)' })
  async streamVideo(
    @Param('id', ParseIntPipe) id: number,
    @Headers('range') range: string,
    @Res() res: Response,
  ) {
    const lesson = await this.lessonsService.findOne(id);
    if (!lesson.videoUrl) {
      return res.status(404).json({ message: 'Video topilmadi' });
    }

    const videoPath = path.join(process.cwd(), lesson.videoUrl);
    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({ message: 'Video fayl topilmadi' });
    }

    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunkSize = end - start + 1;
      const file = fs.createReadStream(videoPath, { start, end });

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': 'video/mp4',
      });
      file.pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': 'video/mp4',
      });
      fs.createReadStream(videoPath).pipe(res);
    }
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'mentor')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin/Mentor] Yangi dars yaratish' })
  create(
    @Body() dto: CreateLessonDto,
    @CurrentUser('id') userId: number,
    @CurrentUser('role') role: string,
  ) {
    return this.lessonsService.create(dto, userId, role);
  }

  @Post(':id/video')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'mentor')
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: '[Admin/Mentor] Darsga video yuklash' })
  @UseInterceptors(
    FileInterceptor('video', {
      storage: diskStorage({
        destination: './uploads/videos',
        filename: (_req, file, cb) => {
          const uniqueName = `${uuidv4()}${extname(file.originalname)}`;
          cb(null, uniqueName);
        },
      }),
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('video/')) {
          return cb(new Error('Faqat video fayllar qabul qilinadi'), false);
        }
        cb(null, true);
      },
      limits: { fileSize: 500 * 1024 * 1024 }, // 500MB
    }),
  )
  uploadVideo(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: number,
    @CurrentUser('role') role: string,
  ) {
    return this.lessonsService.uploadVideo(id, file.filename, userId, role);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'mentor')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin/Mentor] Darsni yangilash' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLessonDto,
    @CurrentUser('id') userId: number,
    @CurrentUser('role') role: string,
  ) {
    return this.lessonsService.update(id, dto, userId, role);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'mentor')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin/Mentor] Darsni o\'chirish' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('id') userId: number,
    @CurrentUser('role') role: string,
  ) {
    return this.lessonsService.remove(id, userId, role);
  }

  @Post(':id/progress')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Auth] Darsni ko\'rilgan deb belgilash' })
  markProgress(
    @Param('id', ParseIntPipe) lessonId: number,
    @CurrentUser('id') userId: number,
  ) {
    return this.lessonsService.markProgress(lessonId, userId);
  }

  @Get('course/:courseId/progress')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Auth] Kurs bo\'yicha progress foizi' })
  getCourseProgress(
    @Param('courseId', ParseIntPipe) courseId: number,
    @CurrentUser('id') userId: number,
  ) {
    return this.lessonsService.getCourseProgress(courseId, userId);
  }
}
