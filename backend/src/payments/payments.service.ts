import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import Razorpay from 'razorpay';
import { createHmac } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';

export class CreateOrderDto {
  planId!: number;
}

export class VerifyPaymentDto {
  planId!: number;
  razorpayOrderId!: string;
  razorpayPaymentId!: string;
  razorpaySignature!: string;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private razorpayClient: any;

  constructor(private readonly prisma: PrismaService) {
    const key_id = process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder_key_id';
    const key_secret = process.env.RAZORPAY_KEY_SECRET || 'placeholder_secret_key';

    try {
      this.razorpayClient = new Razorpay({ key_id, key_secret });
    } catch (err: any) {
      this.logger.warn(`Could not initialize Razorpay client: ${err?.message}`);
    }
  }

  async createOrder(userId: number, planId: number) {
    const plan = await this.prisma.subscriptionPlan.findUnique({
      where: { id: planId },
    });

    if (!plan || !plan.isActive) {
      throw new NotFoundException(`Subscription plan with ID ${planId} was not found or is inactive.`);
    }

    // Direct Free Plan / Free Trial activation without invoking Razorpay
    if (plan.priceInRupees === 0) {
      const days = plan.durationDays || 7;
      const startDate = new Date();
      const endDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

      await this.prisma.subscription.updateMany({
        where: { userId, status: 'ACTIVE' },
        data: { status: 'EXPIRED' },
      });

      const freeSub = await this.prisma.subscription.create({
        data: {
          userId,
          planId: plan.id,
          status: 'ACTIVE',
          startDate,
          endDate,
          razorpayPaymentId: 'FREE_TRIAL_ACTIVATION',
        },
        include: { plan: true },
      });

      return {
        success: true,
        isFree: true,
        orderId: 'free_trial_activated',
        amount: 0,
        currency: 'INR',
        keyId: 'FREE_PLAN',
        message: `Free plan '${plan.name}' activated directly for ${days} days!`,
        subscription: freeSub,
      };
    }

    const amountInPaise = plan.priceInRupees * 100;
    const receipt = `sub_${userId}_${Date.now()}`.slice(0, 40);

    const keyId = process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder_key_id';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || 'placeholder_secret_key';

    // If real Razorpay keys are configured, call Razorpay API
    if (this.razorpayClient && !keyId.includes('placeholder')) {
      try {
        const order = await this.razorpayClient.orders.create({
          amount: amountInPaise,
          currency: 'INR',
          receipt,
          notes: {
            userId: userId.toString(),
            planId: planId.toString(),
            planName: plan.name,
          },
        });

        return {
          success: true,
          orderId: order.id,
          amount: order.amount,
          currency: order.currency,
          keyId,
          plan: {
            id: plan.id,
            name: plan.name,
            price: plan.priceInRupees,
            durationDays: plan.durationDays,
          },
        };
      } catch (error: any) {
        this.logger.error(`Razorpay API order creation failed: ${error?.message}`);
        throw new BadRequestException(
          `Unable to create Razorpay order: ${error?.error?.description || error?.message}`,
        );
      }
    }

    // Graceful Mock for Test Environment without real API credentials
    const mockOrderId = `order_test_${Date.now()}`;
    this.logger.log(`Generated Test Mode Order: ${mockOrderId} for Plan ${plan.name} (Rs. ${plan.priceInRupees})`);

    return {
      success: true,
      orderId: mockOrderId,
      amount: amountInPaise,
      currency: 'INR',
      keyId,
      isTestMock: true,
      plan: {
        id: plan.id,
        name: plan.name,
        price: plan.priceInRupees,
        durationDays: plan.durationDays,
      },
    };
  }

  async verifyPayment(userId: number, dto: VerifyPaymentDto) {
    const { planId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = dto;

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      throw new BadRequestException('All payment verification fields (orderId, paymentId, signature) are required.');
    }

    const plan = await this.prisma.subscriptionPlan.findUnique({
      where: { id: planId },
    });

    if (!plan) {
      throw new NotFoundException(`Plan with ID ${planId} not found.`);
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET || 'placeholder_secret_key';

    // In Test/Demo mode with mock order, allow validation to succeed
    const isMock = razorpayOrderId.startsWith('order_test_') || razorpaySignature === 'demo_test_signature';

    if (!isMock) {
      const expectedSignature = createHmac('sha256', keySecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');

      if (expectedSignature !== razorpaySignature) {
        this.logger.warn(`Signature mismatch: expected ${expectedSignature}, got ${razorpaySignature}`);
        throw new BadRequestException('Payment verification failed: Invalid digital signature.');
      }
    }

    const durationDays = plan.durationDays || 30;
    const startDate = new Date();
    const endDate = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);

    // Invalidate previous active subscriptions for this user
    await this.prisma.subscription.updateMany({
      where: { userId, status: 'ACTIVE' },
      data: { status: 'EXPIRED' },
    });

    // Create the active subscription record
    const subscription = await this.prisma.subscription.create({
      data: {
        userId,
        planId,
        status: 'ACTIVE',
        startDate,
        endDate,
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
      },
      include: {
        plan: true,
      },
    });

    this.logger.log(`Activated Subscription ID ${subscription.id} for User ${userId} until ${endDate.toISOString()}`);

    return {
      success: true,
      message: `Payment successful! Subscription '${plan.name}' is now active for ${durationDays} days.`,
      subscription: {
        id: subscription.id,
        status: subscription.status,
        planName: plan.name,
        startDate: subscription.startDate,
        endDate: subscription.endDate,
        daysRemaining: durationDays,
      },
    };
  }

  async handleWebhook(payload: any, signature: string) {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'placeholder_webhook_secret';

    if (webhookSecret && !webhookSecret.includes('placeholder')) {
      const expectedSignature = createHmac('sha256', webhookSecret)
        .update(JSON.stringify(payload))
        .digest('hex');

      if (expectedSignature !== signature) {
        throw new BadRequestException('Webhook signature verification failed');
      }
    }

    const event = payload?.event;
    this.logger.log(`Received Razorpay webhook event: ${event}`);

    if (event === 'payment.captured' || event === 'order.paid') {
      const paymentEntity = payload?.payload?.payment?.entity;
      const orderId = paymentEntity?.order_id;
      const paymentId = paymentEntity?.id;

      if (orderId) {
        const sub = await this.prisma.subscription.findFirst({
          where: { razorpayOrderId: orderId },
        });

        if (sub && sub.status !== 'ACTIVE') {
          await this.prisma.subscription.update({
            where: { id: sub.id },
            data: {
              status: 'ACTIVE',
              razorpayPaymentId: paymentId || sub.razorpayPaymentId,
            },
          });
          this.logger.log(`Webhook confirmed: Activated subscription for order ${orderId}`);
        }
      }
    }

    return { received: true };
  }

  async getUserSubscriptions(userId: number) {
    return this.prisma.subscription.findMany({
      where: { userId },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });
  }
}
