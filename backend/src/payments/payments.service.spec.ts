import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PaymentsService } from './payments.service.js';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('PaymentsService', () => {
  let service: PaymentsService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      subscriptionPlan: {
        findUnique: vi.fn(),
      },
      subscription: {
        create: vi.fn(),
        updateMany: vi.fn(),
        findMany: vi.fn(),
        findFirst: vi.fn(),
        update: vi.fn(),
      },
    };

    service = new PaymentsService(mockPrisma);
  });

  it('should throw NotFoundException if plan does not exist when creating order', async () => {
    mockPrisma.subscriptionPlan.findUnique.mockResolvedValue(null);

    await expect(service.createOrder(1, 99)).rejects.toThrow(NotFoundException);
  });

  it('should create a mock order in test mode if plan exists', async () => {
    mockPrisma.subscriptionPlan.findUnique.mockResolvedValue({
      id: 1,
      name: 'Starter Plan',
      priceInRupees: 999,
      durationDays: 30,
      isActive: true,
    });

    const result = await service.createOrder(1, 1);

    expect(result.success).toBe(true);
    expect(result.orderId).toContain('order_test_');
    expect(result.amount).toBe(99900);
    expect(result.plan.name).toBe('Starter Plan');
  });

  it('should verify payment in test/demo mode and create active subscription', async () => {
    mockPrisma.subscriptionPlan.findUnique.mockResolvedValue({
      id: 1,
      name: 'Starter Plan',
      priceInRupees: 999,
      durationDays: 30,
      isActive: true,
    });

    mockPrisma.subscription.updateMany.mockResolvedValue({ count: 0 });
    mockPrisma.subscription.create.mockResolvedValue({
      id: 101,
      userId: 1,
      planId: 1,
      status: 'ACTIVE',
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      plan: { name: 'Starter Plan' },
    });

    const result = await service.verifyPayment(1, {
      planId: 1,
      razorpayOrderId: 'order_test_123',
      razorpayPaymentId: 'pay_test_456',
      razorpaySignature: 'demo_test_signature',
    });

    expect(result.success).toBe(true);
    expect(result.subscription.status).toBe('ACTIVE');
    expect(result.subscription.planName).toBe('Starter Plan');
  });
});
