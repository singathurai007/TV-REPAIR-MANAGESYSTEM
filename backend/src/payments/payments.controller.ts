import {
  Controller,
  Post,
  Get,
  Body,
  Headers,
  Req,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtService } from '@nestjs/jwt';
import { ApiTags, ApiOperation, ApiBody, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { PaymentsService, CreateOrderDto, VerifyPaymentDto } from './payments.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard.js';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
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
      // Find user by fallback email
      const user = await (this.paymentsService as any).prisma?.user.findUnique({
        where: { email: fallbackEmail.trim().toLowerCase() },
      });
      if (user) return user.id;
    }

    throw new BadRequestException('User authentication required (Bearer token or email parameter).');
  }

  @Post('create-order')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create Razorpay Order for a Subscription Plan' })
  @ApiQuery({ name: 'email', required: false, description: 'Fallback user email if token not sent' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        planId: { type: 'number', example: 1 },
      },
      required: ['planId'],
    },
  })
  async createOrder(
    @Req() req: Request,
    @Body() body: CreateOrderDto,
    @Query('email') email?: string,
  ) {
    if (!body?.planId) {
      throw new BadRequestException('planId is required');
    }

    const userId = await this.resolveUserId(req, email);
    return this.paymentsService.createOrder(userId, Number(body.planId));
  }

  @Post('verify-payment')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify Razorpay Payment Signature and Activate Subscription' })
  @ApiQuery({ name: 'email', required: false, description: 'Fallback user email if token not sent' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        planId: { type: 'number', example: 1 },
        razorpayOrderId: { type: 'string', example: 'order_test_123456' },
        razorpayPaymentId: { type: 'string', example: 'pay_test_789101' },
        razorpaySignature: { type: 'string', example: 'demo_test_signature' },
      },
      required: ['planId', 'razorpayOrderId', 'razorpayPaymentId', 'razorpaySignature'],
    },
  })
  async verifyPayment(
    @Req() req: Request,
    @Body() body: VerifyPaymentDto,
    @Query('email') email?: string,
  ) {
    const userId = await this.resolveUserId(req, email);
    return this.paymentsService.verifyPayment(userId, body);
  }

  @Post('webhook')
  @ApiOperation({ summary: 'Razorpay Webhook listener for payment capture' })
  async handleWebhook(
    @Body() payload: any,
    @Headers('x-razorpay-signature') signature: string,
  ) {
    return this.paymentsService.handleWebhook(payload, signature || '');
  }

  @Get('my-subscriptions')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user subscription history' })
  @ApiQuery({ name: 'email', required: false })
  async getMySubscriptions(
    @Req() req: Request,
    @Query('email') email?: string,
  ) {
    const userId = await this.resolveUserId(req, email);
    const subscriptions = await this.paymentsService.getUserSubscriptions(userId);
    return {
      success: true,
      count: subscriptions.length,
      subscriptions,
    };
  }
}
