import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { promises as fs } from 'fs';
import path from 'path';
import { PrismaService } from '../prisma/prisma.service.js';

const PLANS_FILE = path.join(process.cwd(), 'data', 'subscription-plans.json');
const ADMIN_PLANS_FILE = path.join(process.cwd(), '..', 'admin-panel', 'data', 'plans.json');
const REQUESTS_FILE = path.join(process.cwd(), 'data', 'subscription-requests.json');
const ADMIN_REQUESTS_FILE = path.join(process.cwd(), '..', 'admin-panel', 'data', 'subscription-requests.json');

const DEFAULT_PLANS = [
  {
    id: 'free',
    name: 'Free',
    monthlyPrice: '$0',
    yearlyPrice: '$0',
    subtext: 'Forever free for individuals',
    buttonText: 'Get started',
    popular: false,
    active: true,
    features: [
      'Basic Income Tracking',
      'Up to 10 Expenses / mo',
      'Standard Dashboard',
    ],
  },
  {
    id: 'basic',
    name: 'Basic',
    monthlyPrice: '$8.99',
    yearlyPrice: '$6.99',
    subtext: 'one-time payment + Local taxes',
    buttonText: 'Buy now',
    popular: false,
    active: true,
    features: [
      'Income Tracking',
      'Expense Tracking',
      'Event Categorization',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    originalPrice: '$46.99',
    monthlyPrice: '$34.99',
    yearlyPrice: '$26.99',
    subtext: 'one-time payment + Local taxes',
    buttonText: 'Buy now',
    popular: true,
    active: true,
    features: [
      'Smart AI Assistant',
      'Income Tracking',
      'Expense Tracking',
      'Warranty Tracking',
      'Subscription Tracking',
      'Event Categorization',
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    monthlyPrice: '$21.99',
    yearlyPrice: '$16.99',
    subtext: 'one-time payment + Local taxes',
    buttonText: 'Buy now',
    popular: false,
    active: true,
    features: [
      'Income Tracking',
      'Expense Tracking',
      'Warranty Tracking',
      'Subscription Tracking',
      'Event Categorization',
    ],
  },
];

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

  private async readPlans(): Promise<any[]> {
    try {
      const data = await fs.readFile(PLANS_FILE, 'utf8');
      const list = JSON.parse(data);
      if (Array.isArray(list) && list.length > 0) return list;
    } catch {
      // file might not exist yet
    }
    await this.writePlans(DEFAULT_PLANS);
    return DEFAULT_PLANS;
  }

  private async writePlans(plans: any[]): Promise<void> {
    try {
      await fs.mkdir(path.dirname(PLANS_FILE), { recursive: true });
      await fs.writeFile(PLANS_FILE, JSON.stringify(plans, null, 2));
    } catch (e) {
      this.logger.warn(`Failed writing plans file: ${e}`);
    }

    try {
      await fs.mkdir(path.dirname(ADMIN_PLANS_FILE), { recursive: true });
      await fs.writeFile(ADMIN_PLANS_FILE, JSON.stringify(plans, null, 2));
    } catch {
      // ignore if path not found
    }
  }

  async getActivePlans() {
    const plans = await this.readPlans();
    return plans.filter((p) => p.active !== false);
  }

  async getAllPlansForAdmin() {
    return this.readPlans();
  }

  async createPlan(dto: any) {
    const plans = await this.readPlans();
    const newPlan = {
      id: dto.id || `plan-${Date.now()}`,
      name: dto.name ? String(dto.name).trim() : 'Custom Plan',
      monthlyPrice: dto.monthlyPrice ? (String(dto.monthlyPrice).startsWith('$') ? String(dto.monthlyPrice) : `$${dto.monthlyPrice}`) : '$9.99',
      yearlyPrice: dto.yearlyPrice ? (String(dto.yearlyPrice).startsWith('$') ? String(dto.yearlyPrice) : `$${dto.yearlyPrice}`) : '$7.99',
      originalPrice: dto.originalPrice ? (String(dto.originalPrice).startsWith('$') ? String(dto.originalPrice) : `$${dto.originalPrice}`) : '',
      subtext: dto.subtext ? String(dto.subtext).trim() : 'one-time payment + Local taxes',
      buttonText: dto.buttonText ? String(dto.buttonText).trim() : 'Buy now',
      popular: Boolean(dto.popular),
      active: dto.active !== undefined ? Boolean(dto.active) : true,
      features: Array.isArray(dto.features) ? dto.features : (dto.features ? String(dto.features).split(',').map((f: string) => f.trim()).filter(Boolean) : []),
    };

    if (newPlan.popular) {
      plans.forEach(p => p.popular = false);
    }

    plans.push(newPlan);
    await this.writePlans(plans);
    return newPlan;
  }

  async updatePlan(id: string | number, dto: any) {
    const plans = await this.readPlans();
    const idStr = String(id).toLowerCase().trim();
    const index = plans.findIndex(
      (p) => String(p.id).toLowerCase() === idStr || String(p.name).toLowerCase() === idStr
    );

    if (index === -1) {
      throw new NotFoundException(`Subscription plan with ID "${id}" was not found.`);
    }

    const current = plans[index];
    const updated = {
      ...current,
      ...(dto.name !== undefined ? { name: String(dto.name).trim() } : {}),
      ...(dto.monthlyPrice !== undefined ? { monthlyPrice: String(dto.monthlyPrice).startsWith('$') ? String(dto.monthlyPrice) : `$${dto.monthlyPrice}` } : {}),
      ...(dto.yearlyPrice !== undefined ? { yearlyPrice: String(dto.yearlyPrice).startsWith('$') ? String(dto.yearlyPrice) : `$${dto.yearlyPrice}` } : {}),
      ...(dto.originalPrice !== undefined ? { originalPrice: dto.originalPrice ? (String(dto.originalPrice).startsWith('$') ? String(dto.originalPrice) : `$${dto.originalPrice}`) : '' } : {}),
      ...(dto.subtext !== undefined ? { subtext: String(dto.subtext).trim() } : {}),
      ...(dto.tagline !== undefined ? { subtext: String(dto.tagline).trim() } : {}),
      ...(dto.buttonText !== undefined ? { buttonText: String(dto.buttonText).trim() } : {}),
      ...(dto.features !== undefined ? { features: Array.isArray(dto.features) ? dto.features : String(dto.features).split(',').map((f: string) => f.trim()).filter(Boolean) } : {}),
      ...(dto.popular !== undefined ? { popular: Boolean(dto.popular) } : {}),
      ...(dto.active !== undefined ? { active: Boolean(dto.active) } : {}),
    };

    if (updated.popular) {
      plans.forEach((p, idx) => {
        if (idx !== index) p.popular = false;
      });
    }

    plans[index] = updated;
    await this.writePlans(plans);
    return updated;
  }

  async deletePlan(id: string | number) {
    const plans = await this.readPlans();
    const idStr = String(id).toLowerCase().trim();
    const filtered = plans.filter((p) => String(p.id).toLowerCase() !== idStr);
    await this.writePlans(filtered);
    return { success: true };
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

  private async readRequests(): Promise<any[]> {
    try {
      const data = await fs.readFile(REQUESTS_FILE, 'utf8');
      const list = JSON.parse(data);
      if (Array.isArray(list)) return list;
    } catch {
      // fallback
    }
    return [];
  }

  private async writeRequests(requests: any[]): Promise<void> {
    try {
      await fs.mkdir(path.dirname(REQUESTS_FILE), { recursive: true });
      await fs.writeFile(REQUESTS_FILE, JSON.stringify(requests, null, 2), 'utf8');
      try {
        await fs.mkdir(path.dirname(ADMIN_REQUESTS_FILE), { recursive: true });
        await fs.writeFile(ADMIN_REQUESTS_FILE, JSON.stringify(requests, null, 2), 'utf8');
      } catch {
        // ignore
      }
    } catch (e: any) {
      this.logger.error('Failed to write subscription requests: ' + e?.message);
    }
  }

  async getAllSubscriptionRequests(): Promise<any[]> {
    return this.readRequests();
  }

  async getSubscriptionRequestByEmail(email: string): Promise<any> {
    if (!email) return null;
    const list = await this.readRequests();
    return list.find((r) => (r.email || '').toLowerCase() === email.trim().toLowerCase()) || null;
  }

  async createOrUpdateSubscriptionRequest(data: {
    email: string;
    shopName?: string;
    ownerName?: string;
    planId: string;
    billing?: string;
    amount?: string;
  }): Promise<any> {
    const list = await this.readRequests();
    const cleanEmail = (data.email || '').trim().toLowerCase();
    const cleanPlan = (data.planId || 'free').toLowerCase();

    const existingIndex = list.findIndex(
      (r) => (r.email || '').toLowerCase() === cleanEmail,
    );

    // Look for shop profile if names not provided
    let shop = data.shopName || '';
    let owner = data.ownerName || '';
    if (existingIndex >= 0) {
      shop = shop || list[existingIndex].shop || '';
      owner = owner || list[existingIndex].owner || '';
    }
    if (!shop || !owner) {
      const user = await this.prisma.user.findUnique({
        where: { email: cleanEmail },
        include: { shopProfile: true },
      }).catch(() => null);
      if (user?.shopProfile) {
        shop = shop || user.shopProfile.shopName || '';
        owner = owner || user.shopProfile.ownerName || '';
      }
    }

    const newReq = {
      id: existingIndex >= 0 ? list[existingIndex].id : `req-${Date.now()}`,
      shop: shop || 'My TV Care',
      owner: owner || 'Technician',
      email: cleanEmail,
      plan: cleanPlan,
      billing: data.billing || 'yearly',
      amount: data.amount || '$0',
      status: 'Pending Approval',
      createdAt: new Date().toISOString(),
      expiry: '-',
    };

    if (existingIndex >= 0) {
      list[existingIndex] = { ...list[existingIndex], ...newReq };
    } else {
      list.unshift(newReq);
    }

    await this.writeRequests(list);
    return newReq;
  }

  async approveSubscriptionRequest(idOrEmail: string): Promise<any> {
    const list = await this.readRequests();
    const target = list.find(
      (r) => r.id === idOrEmail || (r.email || '').toLowerCase() === idOrEmail.toLowerCase(),
    );

    if (!target) {
      throw new NotFoundException(`Subscription request ${idOrEmail} not found`);
    }

    target.status = 'Active';
    target.expiry = target.plan === 'free' ? 'Forever' : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    target.approvedAt = new Date().toISOString();

    // Map limits based on plan: Free 3, Basic 5, Starter 7, Pro 9
    const planLimits: Record<string, number> = {
      free: 3,
      basic: 5,
      starter: 7,
      pro: 9,
    };
    const leadLimit = planLimits[target.plan.toLowerCase()] || 3;

    // If user exists in DB, activate subscription
    if (target.email) {
      const user = await this.prisma.user.findUnique({
        where: { email: target.email.toLowerCase() },
      }).catch(() => null);

      if (user) {
        let dbPlan = await this.prisma.subscriptionPlan.findFirst({
          where: { name: { equals: target.plan, mode: 'insensitive' } },
        });

        if (!dbPlan) {
          dbPlan = await this.prisma.subscriptionPlan.create({
            data: {
              name: target.plan.toUpperCase(),
              priceInRupees: target.plan === 'free' ? 0 : 999,
              durationDays: 365,
              leadLimit,
              maxAreas: 10,
              isActive: true,
            },
          });
        } else {
          await this.prisma.subscriptionPlan.update({
            where: { id: dbPlan.id },
            data: { leadLimit },
          });
        }

        await this.prisma.subscription.updateMany({
          where: { userId: user.id, status: 'ACTIVE' },
          data: { status: 'EXPIRED' },
        });

        await this.prisma.subscription.create({
          data: {
            userId: user.id,
            planId: dbPlan.id,
            status: 'ACTIVE',
            startDate: new Date(),
            endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
            razorpayPaymentId: 'ADMIN_APPROVED_TRANSFER',
          },
        });
      }
    }

    await this.writeRequests(list);
    return target;
  }

  async deleteSubscriptionRequest(idOrEmail: string): Promise<boolean> {
    const list = await this.readRequests();
    const clean = (idOrEmail || '').trim().toLowerCase();

    const target = list.find(
      (r) =>
        (r.id || '').toLowerCase() === clean ||
        (r.email || '').toLowerCase() === clean,
    );

    const filtered = list.filter(
      (r) =>
        (r.id || '').toLowerCase() !== clean &&
        (r.email || '').toLowerCase() !== clean,
    );

    if (filtered.length !== list.length) {
      await this.writeRequests(filtered);
    }

    // Also cancel active/pending subscriptions in database if target has email
    const emailToClean = target?.email || (clean.includes('@') ? clean : null);
    if (emailToClean) {
      const user = await this.prisma.user
        .findUnique({
          where: { email: emailToClean.toLowerCase() },
        })
        .catch(() => null);

      if (user) {
        await this.prisma.subscription
          .deleteMany({
            where: { userId: user.id },
          })
          .catch(() => null);
      }

      // Also clean up lead allocations
      try {
        const allocPath = path.join(process.cwd(), 'data', 'lead-allocations.json');
        const data = await fs.readFile(allocPath, 'utf8').catch(() => null);
        if (data) {
          const allocs = JSON.parse(data);
          let changed = false;
          for (const key of Object.keys(allocs)) {
            if (key.toLowerCase() === emailToClean.toLowerCase()) {
              delete allocs[key];
              changed = true;
            }
          }
          if (changed) {
            await fs.writeFile(allocPath, JSON.stringify(allocs, null, 2), 'utf8');
          }
        }
      } catch (err) {
        this.logger.warn('Could not clean lead allocations: ' + err);
      }
    }

    return true;
  }

  async deleteUserAndSubscriptions(idOrEmail: string): Promise<any> {
    const rawStr = String(idOrEmail || '').trim();
    const isEmail = rawStr.includes('@');
    let numId: number | null = null;

    if (!isEmail) {
      if (/^usr-\d+$/i.test(rawStr)) {
        const parsed = parseInt(rawStr.replace(/[^0-9]/g, ''), 10);
        numId = parsed >= 1000 ? parsed - 1000 : parsed;
      } else if (/^\d+$/.test(rawStr)) {
        numId = parseInt(rawStr, 10);
      }
    }

    const user = await this.prisma.user
      .findFirst({
        where: {
          OR: [
            ...(isEmail ? [{ email: { equals: rawStr, mode: 'insensitive' as const } }] : []),
            ...(numId !== null ? [{ id: numId }] : []),
          ],
        },
      })
      .catch(() => null);

    const userEmail = user?.email || (isEmail ? rawStr : null);

    // 1. Delete user from Prisma (cascades to shopProfile, subscriptions, emailOtps, passwordResetTokens)
    if (user) {
      await this.prisma.user
        .delete({
          where: { id: user.id },
        })
        .catch((err) => {
          this.logger.warn('Could not delete user in prisma: ' + err);
        });
    }

    // 2. Clean up subscription requests & lead allocations
    if (userEmail || rawStr) {
      await this.deleteSubscriptionRequest(userEmail || rawStr);
    }

    return {
      success: true,
      deletedUser: user ? { id: user.id, email: user.email } : null,
      deletedEmail: userEmail,
    };
  }
}
