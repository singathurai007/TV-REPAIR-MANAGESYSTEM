import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  ParseIntPipe,
  Body,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtService } from '@nestjs/jwt';
import { ShopProfileService, ShopProfileDto } from './shop-profile.service.js';

@Controller('shop-profile')
export class ShopProfileController {
  constructor(
    private readonly shopProfileService: ShopProfileService,
    private readonly jwtService: JwtService,
  ) { }

  private async resolveUserId(req: Request, fallbackEmail?: string): Promise<number> {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        const payload = await this.jwtService.verifyAsync(token);
        if (payload?.sub) {
          const user = await this.shopProfileService.findUserById(Number(payload.sub));
          if (user) {
            return user.id;
          }
        }
        if (payload?.email) {
          const user = await this.shopProfileService.getOrCreateUserByEmail(payload.email);
          return user.id;
        }
      } catch {
        // Token invalid or expired, fallback below
      }
    }
    const email = fallbackEmail?.trim() || 'shopowner@tvservices.com';
    const user = await this.shopProfileService.getOrCreateUserByEmail(email);
    return user.id;
  }

  @Get()
  async getProfile(@Req() req: Request, @Query('email') email?: string) {
    const userId = await this.resolveUserId(req, email);
    return this.shopProfileService.getProfile(userId);
  }

  @Post()
  async saveProfile(
    @Req() req: Request,
    @Body() body: ShopProfileDto & { email?: string },
  ) {
    const userId = await this.resolveUserId(req, body.email);
    const saved = await this.shopProfileService.saveProfile(
      userId,
      body,
    );
    return {
      message: 'Shop profile saved successfully',
      shopProfile: saved,
    };
  }

  // Admin Endpoints for Access Tick Permission
  @Get('admin/all')
  async getAllShops() {
    const shops = await this.shopProfileService.getAllShopsForAdmin();
    return {
      success: true,
      count: shops.length,
      shops,
    };
  }
}
