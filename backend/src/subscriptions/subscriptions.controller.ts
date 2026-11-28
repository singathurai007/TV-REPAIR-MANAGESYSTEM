import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Body,
  Param,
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
  @ApiQuery({ name: 'email', required: false })
  async getActivePlans(@Query('email') email?: string) {
    const plans = await this.subscriptionsService.getActivePlans(email);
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

  // --- Admin Endpoints for Subscription Plans ---

  @Get('admin/plans')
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
  @ApiOperation({ summary: 'Admin: Create a new subscription plan' })
  async createPlan(@Body() body: any) {
    const created = await this.subscriptionsService.createPlan(body);
    return {
      success: true,
      message: 'Subscription plan created successfully',
      plan: created,
    };
  }

  @Patch('admin/plans/:id')
  @ApiOperation({ summary: 'Admin: Update an existing subscription plan' })
  async updatePlan(
    @Param('id') id: string,
    @Body() body: any,
  ) {
    const updated = await this.subscriptionsService.updatePlan(id, body);
    return {
      success: true,
      message: 'Subscription plan updated successfully',
      plan: updated,
    };
  }

  @Put('admin/plans/:id')
  @ApiOperation({ summary: 'Admin: Update an existing subscription plan' })
  async updatePlanPut(
    @Param('id') id: string,
    @Body() body: any,
  ) {
    const updated = await this.subscriptionsService.updatePlan(id, body);
    return {
      success: true,
      message: 'Subscription plan updated successfully',
      plan: updated,
    };
  }

  @Delete('admin/plans/:id')
  @ApiOperation({ summary: 'Admin: Delete subscription plan' })
  async deletePlan(@Param('id') id: string) {
    return this.subscriptionsService.deletePlan(id);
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

  // --- Subscription Requests & Admin Approval Flow ---

  @Post('request')
  @ApiOperation({ summary: 'Technician: Send subscription plan request to Admin for approval' })
  async requestSubscription(@Body() body: any) {
    const req = await this.subscriptionsService.createOrUpdateSubscriptionRequest(body);
    return {
      success: true,
      message: 'Subscription request sent successfully. Waiting for admin approval.',
      request: req,
    };
  }

  @Get('my-request')
  @ApiOperation({ summary: 'Technician: Check subscription request status by email' })
  @ApiQuery({ name: 'email', required: true })
  async getMyRequest(@Query('email') email: string) {
    const req = await this.subscriptionsService.getSubscriptionRequestByEmail(email);
    return {
      success: true,
      hasRequest: Boolean(req),
      request: req,
    };
  }

  @Get('admin/requests')
  @ApiOperation({ summary: 'Admin: Get all shop subscription requests' })
  async getAllRequests() {
    const requests = await this.subscriptionsService.getAllSubscriptionRequests();
    return {
      success: true,
      count: requests.length,
      requests,
    };
  }

  @Post('admin/requests/:id/approve')
  @ApiOperation({ summary: 'Admin: Approve a shop subscription request' })
  async approveRequest(
    @Param('id') id: string,
    @Body() body?: { expiry?: string; leadLimit?: number; plan?: string; tenantUserLimit?: number },
  ) {
    const approved = await this.subscriptionsService.approveSubscriptionRequest(id, body);
    return {
      success: true,
      message: `Subscription approved successfully for ${approved.shop || approved.email}`,
      request: approved,
    };
  }

  @Patch('admin/requests/:id/user-limit')
  @ApiOperation({ summary: 'Admin: Update tenant staff user limit for a shop' })
  async updateTenantUserLimit(
    @Param('id') id: string,
    @Body() body: { tenantUserLimit: number },
  ) {
    const updated = await this.subscriptionsService.updateTenantUserLimit(id, body?.tenantUserLimit);
    return {
      success: true,
      message: `Tenant user limit updated for ${updated.shop || updated.email}`,
      request: updated,
    };
  }

  @Post('admin/requests/:id/revoke')
  @ApiOperation({ summary: 'Admin: Revoke a shop subscription request' })
  async revokeRequest(@Param('id') id: string) {
    const revoked = await this.subscriptionsService.revokeSubscriptionRequest(id);
    return {
      success: true,
      message: `Subscription revoked successfully for ${revoked.shop || revoked.email}`,
      request: revoked,
    };
  }

  @Delete('admin/requests/:id')
  @ApiOperation({ summary: 'Admin: Delete subscription request' })
  async deleteRequest(@Param('id') id: string) {
    await this.subscriptionsService.deleteSubscriptionRequest(id);
    return {
      success: true,
      message: 'Subscription request deleted successfully',
    };
  }

  @Delete('admin/users/:idOrEmail')
  @ApiOperation({ summary: 'Admin: Delete user and all associated subscription records' })
  async deleteUserCascade(@Param('idOrEmail') idOrEmail: string) {
    const res = await this.subscriptionsService.deleteUserAndSubscriptions(idOrEmail);
    return {
      success: true,
      message: 'User and all associated subscription details deleted successfully',
      result: res,
    };
  }
}
