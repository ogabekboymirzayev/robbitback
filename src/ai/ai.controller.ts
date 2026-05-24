import {
  Body,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AiService } from './ai.service';
import { EvaluateCodeDto, EvaluateTextDto, GenerateTestDto } from './ai.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('AI')
@Controller('ai')
export class AiController {
  constructor(private aiService: AiService) {}

  @Post('generate-test')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'mentor')
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Admin/Mentor] GPT-4o bilan avtomatik test yaratish',
  })
  generateTest(@Body() dto: GenerateTestDto) {
    return this.aiService.generateTest(dto);
  }

  @Post('evaluate/text')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Auth] Matnli javobni AI baholash (0.0-10.0)',
  })
  evaluateText(@Body() dto: EvaluateTextDto) {
    return this.aiService.evaluateText(dto);
  }

  @Post('evaluate/code')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Auth] Kod javobni AI baholash (0.0-10.0)',
  })
  evaluateCode(@Body() dto: EvaluateCodeDto) {
    return this.aiService.evaluateCode(dto);
  }

  @Post('evaluate/image')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: '[Auth] Rasm asosida javobni AI baholash (0.0-10.0)',
  })
  @UseInterceptors(
    FileInterceptor('image', {
      storage: memoryStorage(),
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          return cb(new Error('Faqat rasm fayllar qabul qilinadi'), false);
        }
        cb(null, true);
      },
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    }),
  )
  evaluateImage(
    @UploadedFile() file: Express.Multer.File,
    @Body('question') question: string,
  ) {
    const base64 = file.buffer.toString('base64');
    return this.aiService.evaluateImage(question, base64, file.mimetype);
  }
}
