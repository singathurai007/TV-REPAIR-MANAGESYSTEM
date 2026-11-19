import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Monetization & Subscription End-to-End Pipeline (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const testEmail = `e2e_shop_${Date.now()}@example.com`;
  let testUserId: number;
  let starterPlanId: number;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    prisma = app.get<PrismaService>(PrismaService);

    // Create a verified shop owner for E2E testing
    const testUser = await prisma.user.create({
      data: {
        email: testEmail,
        isVerified: true,
        role: 'USER',
        shopProfile: {
          create: {
            shopName: 'E2E Coimbatore Electronics',
            ownerName: 'Senthil',
            shopContactNumber: '9842100000',
            serviceAreas: ['Gandhipuram', 'RS Puram'],
            repairServices: ['LED TV Repair'],
            supportedIssues: ['No Display'],
            workingHours: {},
            isApproved: true, // Approved by Admin
          },
        },
      },
    });

    testUserId = testUser.id;

    // Seed a sample customer lead in Gandhipuram
    await prisma.booking.create({
      data: {
        name: 'Muthu',
        phone: '9876543210',
        brand: 'Sony',
        area: 'Gandhipuram',
        serviceType: 'LED TV Repair',
        issue: 'Sound working, no display',
      },
    });
  });

  afterAll(async () => {
    // Clean up test user and its cascade relations
    if (testUserId) {
      await prisma.user.delete({ where: { id: testUserId } }).catch(() => {});
    }
    await app.close();
  });

  it('Step 1: Unsubscribed shop owner receives SUBSCRIPTION_REQUIRED on leads endpoint', async () => {
    const res = await request(app.getHttpServer())
      .get(`/bookings/my-leads?email=${encodeURIComponent(testEmail)}`)
      .expect(200);

    expect(res.body.isApproved).toBe(true);
    expect(res.body.hasActiveSubscription).toBe(false);
    expect(res.body.status).toBe('SUBSCRIPTION_REQUIRED');
    expect(res.body.leads.length).toBe(0);
    expect(Array.isArray(res.body.availablePlans)).toBe(true);
  });

  it('Step 2: Shop owner views active subscription plans', async () => {
    const res = await request(app.getHttpServer())
      .get('/subscriptions/plans')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.plans.length).toBeGreaterThanOrEqual(1);

    const starter = res.body.plans.find((p: any) => p.name === 'Starter Plan') || res.body.plans[0];
    starterPlanId = starter.id;
    expect(starter.priceInRupees).toBeGreaterThan(0);
  });

  it('Step 3: Shop owner initiates Razorpay Order creation', async () => {
    const res = await request(app.getHttpServer())
      .post(`/payments/create-order?email=${encodeURIComponent(testEmail)}`)
      .send({ planId: starterPlanId })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.orderId).toBeDefined();
    expect(res.body.amount).toBeGreaterThan(0);
  });

  it('Step 4: Shop owner pays and verifies payment signature (activates 30-day subscription)', async () => {
    const res = await request(app.getHttpServer())
      .post(`/payments/verify-payment?email=${encodeURIComponent(testEmail)}`)
      .send({
        planId: starterPlanId,
        razorpayOrderId: `order_test_${Date.now()}`,
        razorpayPaymentId: `pay_test_${Date.now()}`,
        razorpaySignature: 'demo_test_signature',
      })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.subscription.status).toBe('ACTIVE');
    expect(res.body.subscription.daysRemaining).toBe(30);
  });

  it('Step 5: Shop owner checks status - now reports ACTIVE with remaining days', async () => {
    const res = await request(app.getHttpServer())
      .get(`/subscriptions/my-status?email=${encodeURIComponent(testEmail)}`)
      .expect(200);

    expect(res.body.hasActiveSubscription).toBe(true);
    expect(res.body.status).toBe('ACTIVE');
    expect(res.body.subscription.daysRemaining).toBeGreaterThanOrEqual(29);
  });

  it('Step 6: Paywall is lifted! Shop owner now accesses customer leads with phone numbers', async () => {
    const res = await request(app.getHttpServer())
      .get(`/bookings/my-leads?email=${encodeURIComponent(testEmail)}`)
      .expect(200);

    expect(res.body.isApproved).toBe(true);
    expect(res.body.hasActiveSubscription).toBe(true);
    expect(res.body.status).toBe('APPROVED');
    expect(res.body.count).toBeGreaterThanOrEqual(1);
    expect(res.body.leads.length).toBeGreaterThanOrEqual(1);

    const lead = res.body.leads[0];
    expect(lead.phone).toBeDefined();
    expect(lead.area).toBe('Gandhipuram');
  });
});
