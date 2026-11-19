import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  ParseIntPipe,
  Req,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtService } from '@nestjs/jwt';
import { ApiTags, ApiOperation, ApiBody, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import {
  SubscriptionsService,
  CreatePlanDto,
  UpdatePlanDto,
  GrantAccessDto,
} from './subscriptions.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles/roles.guard.js';
import { Roles } from '../auth/roles/roles.decorator.js';

@ApiTags('Subscriptions')
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(
    private readonly subscriptionsService: SubscriptionsService,
    private readonly jwtService: JwtService,
  ) {}

  private async resolveUserId(req: Request, fallbackEmail?: string): Promise<number> {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        const payload = await this.jwtService.verifyAsync(token);
        if (payload?.sub) {
          return Number(payload.sub);
        }
      } catch {
        // Fallback below
      }
    }

    if (fallbackEmail && fallbackEmail.trim()) {
      const user = await (this.subscriptionsService as any).prisma?.user.findUnique({
        where: { email: fallbackEmail.trim().toLowerCase() },
      });
      if (user) return user.id;
    }

    throw new BadRequestException('User authentication required.');
  }

  // --- Public & Shop Owner Endpoints ---

  @Get('plans')
  @ApiOperation({ summary: 'Get all active subscription plans for pricing page' })
  async getActivePlans() {
    const plans = await this.subscriptionsService.getActivePlans();
    return {
      success: true,
      count: plans.length,
      plans,
    };
  }

  @Get('my-status')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check current shop owner subscription status and remaining days' })
  @ApiQuery({ name: 'email', required: false })
  async getMyStatus(
    @Req() req: Request,
    @Query('email') email?: string,
  ) {
    const userId = await this.resolveUserId(req, email);
    return this.subscriptionsService.getUserSubscriptionStatus(userId);
  }

  @Post('free-trial')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Activate one-time 7-day Free Trial (₹0) for verified shop owner' })
  @ApiQuery({ name: 'email', required: false, description: 'Fallback email if token not present' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        planId: { type: 'number', example: 1, description: 'Optional plan ID of the free trial' },
      },
    },
  })
  async activateFreeTrial(
    @Req() req: Request,
    @Query('email') email?: string,
    @Body() body?: { planId?: number },
  ) {
    const userId = await this.resolveUserId(req, email);
    return this.subscriptionsService.activateFreeTrial(userId, body?.planId);
  }

  // --- Admin-Only Endpoints (Protected by RolesGuard: ADMIN) ---

  @Get('admin/plans')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Admin: Get all subscription plans including inactive ones' })
  async getAllPlansForAdmin() {
    const plans = await this.subscriptionsService.getAllPlansForAdmin();
    return {
      success: true,
      count: plans.length,
      plans,
    };
  }

  @Post('admin/plans')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Admin: Create a new subscription plan' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'Gold 5-Area Plan' },
        description: { type: 'string', example: 'Covers 5 major zones in Coimbatore' },
        priceInRupees: { type: 'number', example: 1499 },
        durationDays: { type: 'number', example: 30 },
        maxAreas: { type: 'number', example: 5 },
        leadLimit: { type: 'number', example: 100 },
        isActive: { type: 'boolean', example: true },
      },
      required: ['name', 'priceInRupees'],
    },
  })
  async createPlan(@Body() body: CreatePlanDto) {
    const created = await this.subscriptionsService.createPlan(body);
    return {
      success: true,
      message: 'Subscription plan created successfully',
      plan: created,
    };
  }

  @Patch('admin/plans/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Admin: Update an existing subscription plan' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'Updated Starter Plan' },
        priceInRupees: { type: 'number', example: 899 },
        isActive: { type: 'boolean', example: true },
      },
    },
  })
  async updatePlan(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdatePlanDto,
  ) {
    const updated = await this.subscriptionsService.updatePlan(id, body);
    return {
      success: true,
      message: 'Subscription plan updated successfully',
      plan: updated,
    };
  }

  @Get('admin/subscribers')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Admin: Get complete list of all shop subscribers' })
  async getSubscribers() {
    return this.subscriptionsService.getAllSubscribersForAdmin();
  }

  @Post('admin/grant-access')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Admin: Manually grant complimentary or offline subscription access to a shop' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        userId: { type: 'number', example: 2 },
        planId: { type: 'number', example: 1 },
        durationDays: { type: 'number', example: 30 },
      },
      required: ['userId', 'planId'],
    },
  })
  async grantAccess(@Body() body: GrantAccessDto) {
    return this.subscriptionsService.adminGrantAccess(body);
  }
}
