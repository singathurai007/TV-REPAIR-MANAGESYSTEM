import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  ParseIntPipe,
  Body,
  Query,
  Req,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtService } from '@nestjs/jwt';
import { ApiTags, ApiBody, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ShopProfileService, ShopProfileDto } from './shop-profile.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles/roles.guard.js';
import { Roles } from '../auth/roles/roles.decorator.js';

@ApiTags('ShopProfile')
@Controller('shop-profile')
export class ShopProfileController {
  constructor(
    private readonly shopProfileService: ShopProfileService,
    private readonly jwtService: JwtService,
  ) { }

  private async resolveUserId(req: Request, fallbackEmail?: string): Promise<number | null> {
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
    if (fallbackEmail?.trim()) {
      const user = await this.shopProfileService.getOrCreateUserByEmail(fallbackEmail.trim());
      return user.id;
    }
    return null;
  }

  @Get()
  @ApiOperation({ summary: 'Get shop profile by authenticated token or email query' })
  async getProfile(@Req() req: Request, @Query('email') email?: string) {
    const userId = await this.resolveUserId(req, email);
    if (!userId) {
      return {
        user: null,
        shopProfile: null,
        shopName: '',
        ownerName: '',
        contact: '',
        shopContactNumber: '',
        serviceAreas: [],
        serviceTypes: [],
        repairServices: [],
        workingHours: {},
        isAlreadyRegistered: false,
        isApproved: false,
        approvedAt: null,
      };
    }
    return this.shopProfileService.getProfile(userId);
  }

  @Post()
  @ApiOperation({ summary: 'Save or update shop profile' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        shopName: { type: 'string', example: 'Sri Murugan TV Care' },
        ownerName: { type: 'string', example: 'Murugan' },
        shopContactNumber: { type: 'string', example: '9842112233' },
        contact: { type: 'string', example: '9842112233' },
        serviceAreas: {
          type: 'array',
          items: { type: 'string' },
          example: ['Gandhipuram', 'RS Puram', 'Peelamedu'],
        },
        repairServices: {
          type: 'array',
          items: { type: 'string' },
          example: ['LED TV Repair', 'Smart TV Repair', 'OLED TV Service'],
        },
        serviceTypes: {
          type: 'array',
          items: { type: 'string' },
          example: ['Home Visit', 'Shop Service'],
        },
        supportedIssues: {
          type: 'array',
          items: { type: 'string' },
          example: ['No display', 'Sound but no picture', 'Power dead'],
        },
        workingHours: {
          type: 'object',
          example: {
            Monday: { isOpen: true, open: '09:00', close: '20:00' },
            Tuesday: { isOpen: true, open: '09:00', close: '20:00' },
            Sunday: { isOpen: false, open: '09:00', close: '13:00' },
          },
        },
        email: { type: 'string', example: 'shopowner@tvservices.com' },
      },
      required: ['shopName', 'ownerName'],
    },
  })
  async saveProfile(
    @Req() req: Request,
    @Body() body: ShopProfileDto & { email?: string },
  ) {
    const userId = await this.resolveUserId(req, body.email);
    if (!userId) {
      throw new BadRequestException('User identification or email is required to save profile');
    }
    const saved = await this.shopProfileService.saveProfile(
      userId,
      body,
    );
    return {
      message: 'Shop profile saved successfully',
      shopProfile: saved,
    };
  }

  // Admin Endpoints for Access Tick Permission (Overview & Shops)
  @Get('admin/overview')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Get complete users, shop profiles and bookings overview' })
  async getAdminOverview() {
    return this.shopProfileService.getAdminOverview();
  }

  @Get('admin/all')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Get all shop profiles with approval status' })
  async getAllShops() {
    const shops = await this.shopProfileService.getAllShopsForAdmin();
    return {
      success: true,
      count: shops.length,
      shops,
    };
  }

  @Patch('admin/:id/approval')
  @ApiOperation({ summary: 'Admin: Update shop approval access status' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        isApproved: { type: 'boolean', example: true },
      },
      required: ['isApproved'],
    },
  })
  async updateApproval(
    @Param('id') id: string,
    @Body() body: { isApproved?: boolean },
  ) {
    const isApproved = typeof body?.isApproved === 'boolean' ? body.isApproved : true;
    const updated = await this.shopProfileService.updateApprovalStatus(
      id,
      isApproved,
    );
    return {
      success: true,
      message: isApproved
        ? 'Access permission granted successfully'
        : 'Access permission revoked successfully',
      shop: updated,
    };
  }

  @Post('admin/:id/give-access')
  @ApiOperation({ summary: 'Admin: Give instant approval access to shop' })
  async giveAccess(
    @Param('id') id: string,
  ) {
    const updated = await this.shopProfileService.updateApprovalStatus(
      id,
      true,
    );
    return {
      success: true,
      message: 'Access permission granted successfully',
      shop: updated,
    };
  }

  @Delete('admin/users/:idOrEmail')
  @ApiOperation({ summary: 'Admin: Delete user and all associated shop & subscription records' })
  async deleteUser(@Param('idOrEmail') idOrEmail: string) {
    const res = await this.shopProfileService.deleteUserCascade(idOrEmail);
    return {
      success: true,
      message: 'User, shop profile and subscriptions deleted successfully',
      result: res,
    };
  }
}
