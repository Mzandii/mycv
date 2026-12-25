import { Controller, Post, Body, UseGuards, Req } from '@nestjs/common';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.regsiter(dto);
  }

  @Post('login')
  @UseGuards(LocalAuthGuard)
  login(@Req() req: RequestWithUser) {
    return this.authService.login(req.user);
  }
}
