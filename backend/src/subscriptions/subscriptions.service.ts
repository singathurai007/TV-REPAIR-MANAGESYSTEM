import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export class CreatePlanDto {
  name!: string;
  description?: string;
  priceInRupees!: number;
  durationDays?: number;
  maxAreas?: number;
  leadLimit?: number;
  isActive?: boolean;
}

export class UpdatePlanDto {
  name?: string;
  description?: string;
  priceInRupees?: number;
  durationDays?: number;
  maxAreas?: number;
  leadLimit?: number;
  isActive?: boolean;
}

export class GrantAccessDto {
  userId!: number;
  planId!: number;
  durationDays?: number;
}

@Injectable()
export class SubscriptionsService {
  private readonly logger = new Logger(SubscriptionsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async seedDefaultPlansIfEmpty() {
    const freePlan = await this.prisma.subscriptionPlan.findFirst({
      where: { priceInRupees: 0 },
    });

    if (!freePlan) {
      this.logger.log('Seeding Free Trial Plan...');
      await this.prisma.subscriptionPlan.create({
        data: {
          name: 'Free Trial',
          description: '7-day free trial for new verified shops. Covers 1 Coimbatore area with up to 10 customer repair leads.',
          priceInRupees: 0,
          durationDays: 7,
          maxAreas: 1,
          leadLimit: 10,
          isActive: true,
        },
      });
    }

    const count = await this.prisma.subscriptionPlan.count();
    if (count <= 1) {
      this.logger.log('Seeding Starter and Pro plans...');
      await this.prisma.subscriptionPlan.createMany({
        data: [
          {
            name: 'Starter Plan',
            description: 'Ideal for single location repair shops. Covers up to 3 Coimbatore areas with 50 customer leads.',
            priceInRupees: 999,
            durationDays: 30,
            maxAreas: 3,
            leadLimit: 50,
            isActive: true,
          },
          {
            name: 'Pro Unlimited',
            description: 'For expanding service centers. Covers all Coimbatore localities with unlimited customer repair leads.',
            priceInRupees: 1999,
            durationDays: 30,
            maxAreas: null, // Unlimited
            leadLimit: null, // Unlimited
            isActive: true,
          },
        ],
      });
    }
  }

  async activateFreeTrial(userId: number, planId?: number) {
    let plan = planId
      ? await this.prisma.subscriptionPlan.findUnique({ where: { id: planId } })
      : await this.prisma.subscriptionPlan.findFirst({ where: { priceInRupees: 0, isActive: true } });

    if (!plan || plan.priceInRupees !== 0) {
      throw new BadRequestException('Selected plan is not a Free Plan.');
    }

    // Check if shop has already used the free trial once
    const alreadyUsed = await this.prisma.subscription.findFirst({
      where: {
        userId,
        plan: { priceInRupees: 0 },
      },
    });

    if (alreadyUsed) {
      throw new BadRequestException(
        'You have already claimed your Free Trial. Please choose Starter or Pro plan to continue receiving leads.',
      );
    }

    const days = plan.durationDays || 7;
    const startDate = new Date();
    const endDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    // Invalidate existing active
    await this.prisma.subscription.updateMany({
      where: { userId, status: 'ACTIVE' },
      data: { status: 'EXPIRED' },
    });

    const created = await this.prisma.subscription.create({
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

    this.logger.log(`User ${userId} activated Free Trial until ${endDate.toISOString()}`);

    return {
      success: true,
      message: `Free trial activated! You now have ${days} days of free lead access in Coimbatore.`,
      subscription: {
        id: created.id,
        planName: plan.name,
        priceInRupees: 0,
        daysRemaining: days,
        expiresOn: created.endDate,
        maxAreas: plan.maxAreas,
        leadLimit: plan.leadLimit,
      },
    };
  }

  async getActivePlans() {
    await this.seedDefaultPlansIfEmpty();
    return this.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { priceInRupees: 'asc' },
    });
  }

  async getAllPlansForAdmin() {
    await this.seedDefaultPlansIfEmpty();
    return this.prisma.subscriptionPlan.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { subscriptions: true },
        },
      },
    });
  }

  async createPlan(dto: CreatePlanDto) {
    if (!dto.name?.trim()) {
      throw new BadRequestException('Plan name is required');
    }
    if (typeof dto.priceInRupees !== 'number' || dto.priceInRupees < 0) {
      throw new BadRequestException('Valid priceInRupees is required');
    }

    return this.prisma.subscriptionPlan.create({
      data: {
        name: dto.name.trim(),
        description: dto.description?.trim() || null,
        priceInRupees: Math.floor(dto.priceInRupees),
        durationDays: dto.durationDays || 30,
        maxAreas: dto.maxAreas !== undefined ? dto.maxAreas : null,
        leadLimit: dto.leadLimit !== undefined ? dto.leadLimit : null,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
      },
    });
  }

  async updatePlan(id: number, dto: UpdatePlanDto) {
    const existing = await this.prisma.subscriptionPlan.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Subscription plan with ID ${id} was not found.`);
    }

    const data: any = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.description !== undefined) data.description = dto.description.trim() || null;
    if (dto.priceInRupees !== undefined) data.priceInRupees = Math.floor(dto.priceInRupees);
    if (dto.durationDays !== undefined) data.durationDays = dto.durationDays;
    if (dto.maxAreas !== undefined) data.maxAreas = dto.maxAreas;
    if (dto.leadLimit !== undefined) data.leadLimit = dto.leadLimit;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    return this.prisma.subscriptionPlan.update({
      where: { id },
      data,
    });
  }

  async getUserSubscriptionStatus(userId: number) {
    const activeSub = await this.prisma.subscription.findFirst({
      where: {
        userId,
        status: 'ACTIVE',
        endDate: { gte: new Date() },
      },
      include: {
        plan: true,
      },
      orderBy: { endDate: 'desc' },
    });

    if (!activeSub) {
      return {
        hasActiveSubscription: false,
        status: 'NO_ACTIVE_SUBSCRIPTION',
        message: 'No active subscription found. Please subscribe to a plan to unlock leads.',
        subscription: null,
      };
    }

    const msRemaining = activeSub.endDate.getTime() - Date.now();
    const daysRemaining = Math.max(1, Math.ceil(msRemaining / (24 * 60 * 60 * 1000)));

    return {
      hasActiveSubscription: true,
      status: 'ACTIVE',
      message: `Active subscription on ${activeSub.plan.name}`,
      subscription: {
        id: activeSub.id,
        planId: activeSub.planId,
        planName: activeSub.plan.name,
        priceInRupees: activeSub.plan.priceInRupees,
        startDate: activeSub.startDate,
        endDate: activeSub.endDate,
        daysRemaining,
        maxAreas: activeSub.plan.maxAreas,
        leadLimit: activeSub.plan.leadLimit,
      },
    };
  }

  async getAllSubscribersForAdmin() {
    const subscriptions = await this.prisma.subscription.findMany({
      include: {
        plan: true,
        user: {
          select: {
            id: true,
            email: true,
            shopProfile: {
              select: {
                shopName: true,
                ownerName: true,
                shopContactNumber: true,
                serviceAreas: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      count: subscriptions.length,
      subscribers: subscriptions.map((s) => ({
        id: s.id,
        userId: s.userId,
        email: s.user.email,
        shopName: s.user.shopProfile?.shopName || '—',
        ownerName: s.user.shopProfile?.ownerName || '—',
        contact: s.user.shopProfile?.shopContactNumber || '—',
        planName: s.plan.name,
        price: s.plan.priceInRupees,
        status: s.status,
        isExpired: s.endDate.getTime() <= Date.now(),
        startDate: s.startDate,
        endDate: s.endDate,
        orderId: s.razorpayOrderId || '—',
        paymentId: s.razorpayPaymentId || '—',
      })),
    };
  }

  async adminGrantAccess(dto: GrantAccessDto) {
    const { userId, planId, durationDays } = dto;

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException(`User with ID ${userId} not found`);

    const plan = await this.prisma.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!plan) throw new NotFoundException(`Plan with ID ${planId} not found`);

    const days = durationDays || plan.durationDays || 30;
    const startDate = new Date();
    const endDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    // Invalidate previous active
    await this.prisma.subscription.updateMany({
      where: { userId, status: 'ACTIVE' },
      data: { status: 'EXPIRED' },
    });

    const created = await this.prisma.subscription.create({
      data: {
        userId,
        planId,
        status: 'ACTIVE',
        startDate,
        endDate,
        razorpayPaymentId: 'ADMIN_MANUAL_GRANT',
      },
      include: { plan: true },
    });

    return {
      success: true,
      message: `Admin granted ${days} days access to ${user.email} under ${plan.name}`,
      subscription: created,
    };
  }
}
