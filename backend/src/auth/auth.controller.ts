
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
import { ApiTags, ApiBody, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Get('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current logged-in user profile' })
  @UseGuards(JwtAuthGuard)
  profile(@Req() req: Request & { user: { sub: number; email: string } }) {
    return {
      message: 'Profile fetched successfully',
      user: req.user,
    };
  }

  @Post('register')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'user@example.com' },
        password: { type: 'string', example: 'Password@123' },
      },
      required: ['email', 'password'],
    },
  })
  register(
    @Body() body: { email: string; password: string },
  ) {
    return this.authService.register(body.email, body.password);
  }

  @Post('login')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'cmsingathurai@gmail.com' },
        password: { type: 'string', example: 'Admin@123' },
      },
      required: ['email', 'password'],
    },
  })
  login(@Body() body: { email: string; password: string }) {
    return this.authService.login(body.email, body.password);
  }

  @Post('google')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        credential: { type: 'string', example: 'google-oauth-credential-token' },
      },
      required: ['credential'],
    },
  })
  googleLogin(
    @Body() body: { credential: string },
  ) {
    return this.authService.googleLogin(body.credential);
  }

  @Post('verify-otp')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'user@example.com' },
        otp: { type: 'string', example: '1234' },
      },
      required: ['email', 'otp'],
    },
  })
  verifyOtp(
    @Body() body: { email: string; otp: string },
  ) {
    return this.authService.verifyOtp(body.email, body.otp);
  }

  @Post('resend-otp')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'user@example.com' },
      },
      required: ['email'],
    },
  })
  resendOtp(
    @Body() body: { email: string },
  ) {
    return this.authService.resendOtp(body.email);
  }

  @Post('forgot-password')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'user@example.com' },
      },
      required: ['email'],
    },
  })
  async forgotPassword(@Body() body: { email: string }) {
    return this.authService.forgotPassword(body.email);
  }

  @Get('verify-reset-token')
  async verifyResetToken(@Query('token') token: string) {
    return this.authService.verifyResetToken(token);
  }

  @Post('reset-password')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        token: { type: 'string', example: '7e91d5a454a9e7b6b045ec04bd7fa93b8ba8458ddeee905448e7651ea7a85185' },
        newPassword: { type: 'string', example: 'NewPassword@123' },
      },
      required: ['token', 'newPassword'],
    },
  })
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
