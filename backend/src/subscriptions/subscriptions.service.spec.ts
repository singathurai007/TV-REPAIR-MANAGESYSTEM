import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SubscriptionsService } from './subscriptions.service.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('SubscriptionsService', () => {
  let service: SubscriptionsService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      subscriptionPlan: {
        count: vi.fn(),
        createMany: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      subscription: {
        findFirst: vi.fn(),
        findMany: vi.fn(),
        updateMany: vi.fn(),
        create: vi.fn(),
      },
      user: {
        findUnique: vi.fn(),
      },
    };

    service = new SubscriptionsService(mockPrisma);
  });

  it('should seed default plans if count is 0', async () => {
    mockPrisma.subscriptionPlan.findFirst.mockResolvedValue(null);
    mockPrisma.subscriptionPlan.create.mockResolvedValue({ id: 9, name: 'Free Trial', priceInRupees: 0 });
    mockPrisma.subscriptionPlan.count.mockResolvedValue(0);
    mockPrisma.subscriptionPlan.createMany.mockResolvedValue({ count: 2 });
    mockPrisma.subscriptionPlan.findMany.mockResolvedValue([
      { id: 9, name: 'Free Trial', priceInRupees: 0 },
      { id: 1, name: 'Starter Plan', priceInRupees: 999 },
    ]);

    const plans = await service.getActivePlans();

    expect(mockPrisma.subscriptionPlan.create).toHaveBeenCalled();
    expect(plans.length).toBe(2);
  });

  it('should validate plan name and price when creating plan', async () => {
    await expect(
      service.createPlan({ name: '', priceInRupees: 500 }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.createPlan({ name: 'Test Plan', priceInRupees: -10 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should return subscription status with remaining days when user is subscribed', async () => {
    const futureDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);
    mockPrisma.subscription.findFirst.mockResolvedValue({
      id: 1,
      userId: 10,
      status: 'ACTIVE',
      endDate: futureDate,
      plan: { name: 'Starter Plan', priceInRupees: 999 },
    });

    const status = await service.getUserSubscriptionStatus(10);

    expect(status.hasActiveSubscription).toBe(true);
    expect(status.status).toBe('ACTIVE');
    expect(status.subscription?.daysRemaining).toBe(15);
  });

  it('should return NO_ACTIVE_SUBSCRIPTION when user has no active subscription', async () => {
    mockPrisma.subscription.findFirst.mockResolvedValue(null);

    const status = await service.getUserSubscriptionStatus(10);

    expect(status.hasActiveSubscription).toBe(false);
    expect(status.status).toBe('NO_ACTIVE_SUBSCRIPTION');
  });

  it('should activate 7-day free trial successfully', async () => {
    mockPrisma.subscriptionPlan.findFirst.mockResolvedValue({
      id: 9,
      name: 'Free Trial',
      priceInRupees: 0,
      durationDays: 7,
      maxAreas: 1,
      leadLimit: 10,
    });

    mockPrisma.subscription.findFirst.mockResolvedValue(null); // not claimed before
    mockPrisma.subscription.updateMany.mockResolvedValue({ count: 0 });
    mockPrisma.subscription.create.mockResolvedValue({
      id: 99,
      userId: 5,
      planId: 9,
      status: 'ACTIVE',
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      plan: { name: 'Free Trial', priceInRupees: 0 },
    });

    const result = await service.activateFreeTrial(5);

    expect(result.success).toBe(true);
    expect(result.subscription.planName).toBe('Free Trial');
    expect(result.subscription.priceInRupees).toBe(0);
    expect(result.subscription.daysRemaining).toBe(7);
  });

  it('should reject free trial if already claimed before', async () => {
    mockPrisma.subscriptionPlan.findFirst.mockResolvedValue({
      id: 9,
      name: 'Free Trial',
      priceInRupees: 0,
    });

    mockPrisma.subscription.findFirst.mockResolvedValue({ id: 1, userId: 5 }); // already claimed!

    await expect(service.activateFreeTrial(5)).rejects.toThrow(BadRequestException);
  });
});
