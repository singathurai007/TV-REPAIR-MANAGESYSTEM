
import {
  Body,
  Controller,
  Post,
  Get,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import type { Request } from 'express';
import { JwtAuthGuard } from './jwt-auth/jwt-auth.guard.js';
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  profile(@Req() req: Request & { user: { sub: number; email: string } }) {
    return {
      message: 'Profile fetched successfully',
      user: req.user,
    };
  }

  @Post('register')
  register(
    @Body() body: { email: string; password: string },
  ) {
    return this.authService.register(body.email, body.password);
  }

  @Post('login')
  login(
    @Body() body: { email: string; password: string },
  ) {
    return this.authService.login(body.email, body.password);
  }

  @Post('google')
  googleLogin(
    @Body() body: { credential: string },
  ) {
    return this.authService.googleLogin(body.credential);
  }


  @Post('verify-otp')
  verifyOtp(
    @Body() body: { email: string; otp: string },
  ) {
    return this.authService.verifyOtp(body.email, body.otp);
  }

  @Post('resend-otp')
  resendOtp(
    @Body() body: { email: string },
  ) {
    return this.authService.resendOtp(body.email);
  }

  @Post('forgot-password')
  async forgotPassword(@Body() body: { email: string }) {
    return this.authService.forgotPassword(body.email);
  }


  @Get('verify-reset-token')
  async verifyResetToken(@Query('token') token: string) {
    return this.authService.verifyResetToken(token);
  }
  @Post('reset-password')
  async resetPassword(
    @Body()
    body: {
      token: string;
      newPassword: string;
    },
  ) {
    return this.authService.resetPassword(
      body.token,
      body.newPassword,
    );
  }

}
