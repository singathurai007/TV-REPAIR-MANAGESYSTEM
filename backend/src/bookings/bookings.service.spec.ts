import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BookingsService } from './bookings.service.js';

describe('BookingsService - Leads & Subscription Gatekeeper', () => {
  let service: BookingsService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      booking: {
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
      },
      shopProfile: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
      },
      user: {
        findUnique: vi.fn(),
      },
      subscription: {
        findFirst: vi.fn(),
      },
      subscriptionPlan: {
        findMany: vi.fn(),
      },
    };

    service = new BookingsService(mockPrisma);
  });

  it('should return PENDING_APPROVAL if shop is not approved by admin', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 5,
      role: 'USER',
      shopProfile: {
        id: 1,
        shopName: 'Test TV Care',
        isApproved: false,
        serviceAreas: ['Gandhipuram'],
        repairServices: ['LED TV Repair'],
      },
    });

    const result = await service.getShopOwnerLeads({ userId: 5 });

    expect(result.status).toBe('PENDING_APPROVAL');
    expect(result.leads.length).toBe(0);
  });

  it('should return SUBSCRIPTION_REQUIRED if shop is approved but has no active subscription', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 5,
      role: 'USER',
      shopProfile: {
        id: 1,
        shopName: 'Test TV Care',
        isApproved: true,
        serviceAreas: ['Gandhipuram'],
        repairServices: ['LED TV Repair'],
      },
    });

    mockPrisma.subscription.findFirst.mockResolvedValue(null);
    mockPrisma.subscriptionPlan.findMany.mockResolvedValue([
      { id: 1, name: 'Starter Plan', priceInRupees: 999 },
    ]);

    const result = await service.getShopOwnerLeads({ userId: 5 });

    expect(result.status).toBe('SUBSCRIPTION_REQUIRED');
    expect(result.hasActiveSubscription).toBe(false);
    expect(result.leads.length).toBe(0);
    expect(result.availablePlans.length).toBe(1);
  });

  it('should unlock and deliver leads when shop is approved and has active subscription', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 5,
      role: 'USER',
      shopProfile: {
        id: 1,
        shopName: 'Test TV Care',
        isApproved: true,
        serviceAreas: ['Gandhipuram'],
        repairServices: ['LED TV Repair'],
      },
    });

    mockPrisma.subscription.findFirst.mockResolvedValue({
      id: 10,
      status: 'ACTIVE',
      endDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
      plan: { name: 'Starter Plan', priceInRupees: 999, maxAreas: 3, leadLimit: 50 },
    });

    mockPrisma.booking.findMany.mockResolvedValue([
      {
        id: 101,
        name: 'Karthik',
        phone: '9876543210',
        brand: 'Samsung',
        area: 'Gandhipuram',
        serviceType: 'LED TV Repair',
        createdAt: new Date(),
      },
    ]);

    const result = await service.getShopOwnerLeads({ userId: 5 });

    expect(result.status).toBe('APPROVED');
    expect(result.hasActiveSubscription).toBe(true);
    expect(result.leads.length).toBe(1);
    expect(result.leads[0].name).toBe('Karthik');
  });
});
