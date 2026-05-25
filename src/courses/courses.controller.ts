import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CoursesService } from './courses.service';
import {
  CreateCourseDto,
  UpdateCourseDto,
  CreateReviewDto,
  CourseQueryDto,
} from './courses.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Courses')
@Controller('courses')
export class CoursesController {
  constructor(private coursesService: CoursesService) {}

  // PUBLIC
  @Get()
  @ApiOperation({ summary: 'Barcha nashr etilgan kurslar (pagination, filter, search)' })
  findAll(@Query() query: CourseQueryDto) {
    return this.coursesService.findAll(query);
  }

  @Get('categories')
  @ApiOperation({ summary: 'Barcha kategoriyalar' })
  getCategories() {
    return this.coursesService.getCategories();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Kurs tafsilotlari' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.findOne(id);
  }

  @Get(':id/reviews')
  @ApiOperation({ summary: 'Kurs sharhlari' })
  getReviews(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.getReviews(id);
  }

  // ADMIN
  @Get('admin/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'MENTOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin/Mentor] Barcha kurslar (nashr etilmagan ham)' })
  findAllAdmin(@Query() query: CourseQueryDto) {
    return this.coursesService.findAllAdmin(query);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'MENTOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin/Mentor] Yangi kurs yaratish' })
  create(@Body() dto: CreateCourseDto, @CurrentUser('id') userId: string) {
    return this.coursesService.create(dto, userId);
  }

  @Post('categories')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[SuperAdmin] Kategoriya yaratish' })
  @ApiBody({ schema: { example: { name: 'Dasturlash' } } })
  createCategory(@Body('name') name: string) {
    return this.coursesService.createCategory(name);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'MENTOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin/Mentor] Kursni yangilash' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCourseDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: string,
  ) {
    return this.coursesService.update(id, dto, userId, role);
  }

  @Patch(':id/publish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[SuperAdmin] Kursni nashr etish' })
  publish(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.publish(id);
  }

  @Patch(':id/unpublish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[SuperAdmin] Kursni nashrdan chiqarish' })
  unpublish(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.unpublish(id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'MENTOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin/Mentor] Kursni o\'chirish' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: string,
  ) {
    return this.coursesService.remove(id, userId, role);
  }

  // REVIEWS
  @Post(':id/reviews')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Auth] Kursga baho berish / sharh qoldirish' })
  createReview(
    @Param('id', ParseIntPipe) courseId: number,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateReviewDto,
  ) {
    return this.coursesService.createReview(courseId, userId, dto);
  }
}
