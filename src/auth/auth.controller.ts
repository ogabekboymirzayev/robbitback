import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAccessGuard } from './guards/jwt-access.guard';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard';
import { CurrentUser } from './decorators/current-user.decorator';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  // POST /auth/register
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Yangi talaba hisobini ro‘yxatdan o‘tkazish' })
  @ApiResponse({ status: 201, description: 'Muvaffaqiyatli ro‘yxatdan o‘tildi' })
  @ApiResponse({ status: 409, description: 'Foydalanuvchi nomi yoki email allaqachon band' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  // POST /auth/login  — rate limited: max 10 req / 15 min
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  @ApiOperation({ summary: 'Kirish (15 daqiqada ko‘pi bilan 10 ta so‘rov)' })
  @ApiResponse({ status: 200, description: 'Kirish muvaffaqiyatli' })
  @ApiResponse({ status: 401, description: 'Login yoki parol noto‘g‘ri' })
  @ApiBody({ type: LoginDto })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  // POST /auth/refresh
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtRefreshGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Refresh token orqali access token yangilash' })
  @ApiResponse({ status: 200, description: 'Yangi tokenlar berildi' })
  @ApiResponse({ status: 401, description: 'Refresh token yaroqsiz yoki muddati tugagan' })
  refreshTokens(@CurrentUser() user: any) {
    return this.authService.refreshTokens(user.id, user.refreshToken);
  }

  // POST /auth/logout
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAccessGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Chiqish — refresh tokenni bekor qilish' })
  @ApiResponse({ status: 200, description: 'Muvaffaqiyatli chiqildi' })
  logout(@CurrentUser('id') userId: string) {
    return this.authService.logout(userId);
  }

  // GET /auth/me
  @Get('me')
  @UseGuards(JwtAccessGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Joriy autentifikatsiyadan o‘tgan foydalanuvchi profilini olish' })
  @ApiResponse({ status: 200, description: 'Foydalanuvchi profili qaytarildi' })
  @ApiResponse({ status: 401, description: 'Ruxsat yo‘q' })
  getMe(@CurrentUser('id') userId: string) {
    return this.authService.getMe(userId);
  }
}
