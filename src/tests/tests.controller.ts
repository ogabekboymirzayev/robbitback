import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TestsService } from './tests.service';
import { CreateTestDto, SubmitTestDto } from './tests.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Tests')
@Controller('tests')
export class TestsController {
  constructor(private testsService: TestsService) {}

  @Get('course/:courseId')
  @ApiOperation({ summary: 'Kurs testlari ro\'yxati' })
  findByCourse(@Param('courseId', ParseIntPipe) courseId: number) {
    return this.testsService.findByCourse(courseId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Test savollarini olish (to\'g\'ri javobsiz)' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.testsService.findOne(id, false);
  }

  @Get(':id/with-answers')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'MENTOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin/Mentor] To\'g\'ri javoblar bilan test' })
  findOneWithAnswers(@Param('id', ParseIntPipe) id: number) {
    return this.testsService.findOne(id, true);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'MENTOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin/Mentor] Yangi test yaratish' })
  create(@Body() dto: CreateTestDto) {
    return this.testsService.create(dto);
  }

  @Post(':id/submit')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Auth] Testni topshirish — avtomatik baholash + AI tahlil',
  })
  submit(
    @Param('id', ParseIntPipe) testId: number,
    @CurrentUser('id') userId: string,
    @Body() dto: SubmitTestDto,
  ) {
    return this.testsService.submit(testId, userId, dto);
  }

  @Get('attempts/:attemptId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Auth] Test urinishi tafsilotlari' })
  getAttemptDetails(
    @Param('attemptId', ParseIntPipe) attemptId: number,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: string,
  ) {
    return this.testsService.getAttemptDetails(attemptId, userId, role);
  }
}
