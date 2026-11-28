import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { promises as fs } from 'fs';
import fsSync from 'fs';
import path from 'path';
import { PrismaService } from '../prisma/prisma.service.js';

const resolveDataFile = (fileName: string) => {
  const pBackend = path.join(process.cwd(), 'backend', 'data', fileName);
  if (fsSync.existsSync(pBackend)) return pBackend;
  const pData = path.join(process.cwd(), 'data', fileName);
  if (fsSync.existsSync(pData)) return pData;
  return pBackend;
};

const resolveAdminDataFile = (fileName: string) => {
  const p1 = path.join(process.cwd(), 'admin-panel', 'data', fileName);
  if (fsSync.existsSync(p1)) return p1;
  const p2 = path.join(process.cwd(), '..', 'admin-panel', 'data', fileName);
  if (fsSync.existsSync(p2)) return p2;
  return p1;
};

const PLANS_FILE = resolveDataFile('subscription-plans.json');
const ADMIN_PLANS_FILE = resolveAdminDataFile('plans.json');
const REQUESTS_FILE = resolveDataFile('subscription-requests.json');
const ADMIN_REQUESTS_FILE = resolveAdminDataFile('subscription-requests.json');

const DEFAULT_PLANS = [
  {
    id: 'free',
    name: 'Free',
    monthlyPrice: '₹0',
    yearlyPrice: '₹0',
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
    monthlyPrice: '₹8.99',
    yearlyPrice: '₹6.99',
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
    id: 'starter',
    name: 'Starter',
    monthlyPrice: '₹21.99',
    yearlyPrice: '₹16.99',
    subtext: 'one-time payment + Local taxes',
    buttonText: 'Buy now',
    popular: false,
    active: true,
    features: [
      '7 Exclusive Customer Leads',
      'Income Tracking',
      'Expense Tracking',
      'Warranty Tracking',
      'Subscription Tracking',
      'Event Categorization',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    originalPrice: '₹46.99',
    monthlyPrice: '₹34.99',
    yearlyPrice: '₹26.99',
    subtext: 'one-time payment + Local taxes',
    buttonText: 'Buy now',
    popular: false,
    active: true,
    features: [
      '9 Exclusive Customer Leads',
      'Smart AI Assistant',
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

  constructor(private readonly prisma: PrismaService) { }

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

  async getActivePlans(email?: string) {
    const plans = await this.readPlans();
    const planHierarchy = ['free', 'basic', 'starter', 'pro'];
    const activePlans = plans
      .filter((p) => p.active !== false)
      .sort((a, b) => {
        const idxA = planHierarchy.indexOf((a.id || '').toLowerCase());
        const idxB = planHierarchy.indexOf((b.id || '').toLowerCase());
        return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
      });

    if (!email) {
      return activePlans;
    }

    const req = await this.getSubscriptionRequestByEmail(email);
    if (!req || req.status !== 'Active') {
      return activePlans;
    }

    const currentPlanId = (req.plan || '').toLowerCase();
    const currentIdx = planHierarchy.indexOf(currentPlanId);

    if (currentIdx === -1) {
      return activePlans;
    }

    // Backend rule enforcement:
    // If user has Free (idx 0): next 3 plans available (basic, starter, pro).
    // If user has Basic (idx 1): next 2 plans available (starter, pro). Free is locked.
    // If user has Starter (idx 2): next 1 plan available (pro). Free & Basic are locked.
    // Before plans are locked.
    return activePlans.map((p) => {
      const idx = planHierarchy.indexOf((p.id || '').toLowerCase());
      if (idx !== -1 && idx < currentIdx) {
        return {
          ...p,
          locked: true,
          buttonText: '🔒 Locked',
          subtext: 'Current plan is higher (Locked)',
        };
      }
      if (idx === currentIdx) {
        return {
          ...p,
          isCurrent: true,
          buttonText: 'View Leads',
        };
      }
      return {
        ...p,
        locked: false,
      };
    });
  }

  async getAllPlansForAdmin() {
    return this.readPlans();
  }

  async createPlan(dto: any) {
    const plans = await this.readPlans();
    const newPlan = {
      id: dto.id || `plan-${Date.now()}`,
      name: dto.name ? String(dto.name).trim() : 'Custom Plan',
      monthlyPrice: dto.monthlyPrice ? (String(dto.monthlyPrice).startsWith('₹') || String(dto.monthlyPrice).startsWith('$') ? String(dto.monthlyPrice).replace('$', '₹') : `₹${dto.monthlyPrice}`) : '₹9.99',
      yearlyPrice: dto.yearlyPrice ? (String(dto.yearlyPrice).startsWith('₹') || String(dto.yearlyPrice).startsWith('$') ? String(dto.yearlyPrice).replace('$', '₹') : `₹${dto.yearlyPrice}`) : '₹7.99',
      leadLimit: dto.leadLimit !== undefined && dto.leadLimit !== null ? Number(dto.leadLimit) : 5,
      originalPrice: dto.originalPrice ? (String(dto.originalPrice).startsWith('₹') || String(dto.originalPrice).startsWith('$') ? String(dto.originalPrice).replace('$', '₹') : `₹${dto.originalPrice}`) : '',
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
      ...(dto.monthlyPrice !== undefined ? { monthlyPrice: String(dto.monthlyPrice).startsWith('₹') || String(dto.monthlyPrice).startsWith('$') ? String(dto.monthlyPrice).replace('$', '₹') : `₹${dto.monthlyPrice}` } : {}),
      ...(dto.yearlyPrice !== undefined ? { yearlyPrice: String(dto.yearlyPrice).startsWith('₹') || String(dto.yearlyPrice).startsWith('$') ? String(dto.yearlyPrice).replace('$', '₹') : `₹${dto.yearlyPrice}` } : {}),
      ...(dto.leadLimit !== undefined && dto.leadLimit !== null ? { leadLimit: Number(dto.leadLimit) } : {}),
      ...(dto.userLimit !== undefined && dto.userLimit !== null ? { userLimit: Number(dto.userLimit) } : {}),
      ...(dto.originalPrice !== undefined ? { originalPrice: dto.originalPrice ? (String(dto.originalPrice).startsWith('₹') || String(dto.originalPrice).startsWith('$') ? String(dto.originalPrice).replace('$', '₹') : `₹${dto.originalPrice}`) : '' } : {}),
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

    // Also sync price and lead limit directly to PostgreSQL Prisma database
    try {
      const priceNum = parseInt(String(updated.monthlyPrice || '0').replace(/[^0-9]/g, ''), 10);
      await this.prisma.subscriptionPlan.updateMany({
        where: { name: { equals: updated.name, mode: 'insensitive' } },
        data: {
          priceInRupees: isNaN(priceNum) ? 0 : priceNum,
          leadLimit: updated.leadLimit !== undefined && updated.leadLimit !== null ? Number(updated.leadLimit) : 5,
        },
      });
    } catch (e) {
      this.logger.warn(`Could not sync plan to prisma table: ${e}`);
    }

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

  private parseExpiryTimestamp(expiry?: string): number | null {
    if (!expiry || expiry === '-' || expiry.toLowerCase() === 'forever') return null;
    const d = new Date(expiry);
    if (isNaN(d.getTime())) return null;
    if (!expiry.includes(':')) {
      d.setHours(23, 59, 59, 999);
    }
    return d.getTime();
  }

  private isExpired(expiry?: string): boolean {
    const expTime = this.parseExpiryTimestamp(expiry);
    if (expTime === null) return false;
    return expTime < Date.now();
  }

  async getAllSubscriptionRequests(): Promise<any[]> {
    const list = await this.readRequests();
    let hasChanges = false;
    for (const req of list) {
      if (req.status === 'Active' && this.isExpired(req.expiry)) {
        req.status = 'Expired';
        hasChanges = true;
      }
    }
    if (hasChanges) {
      await this.writeRequests(list);
    }
    return list;
  }

  async getSubscriptionRequestByEmail(email: string): Promise<any> {
    if (!email) return null;
    let cleanEmail = email.trim().toLowerCase();

    // Check if email belongs to a tenant staff user
    try {
      const tPath = resolveDataFile('tenant-users.json');
      if (fsSync.existsSync(tPath)) {
        const raw = fsSync.readFileSync(tPath, 'utf8');
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          const staff = list.find((u) => (u.email || '').toLowerCase() === cleanEmail);
          if (staff && staff.shopOwnerEmail) {
            cleanEmail = staff.shopOwnerEmail.toLowerCase();
          }
        }
      }
    } catch {
      // fallback
    }

    const list = await this.readRequests();
    const req = list.find((r) => (r.email || '').toLowerCase() === cleanEmail) || null;
    if (req) {
      if (req.status === 'Active' && this.isExpired(req.expiry)) {
        req.status = 'Expired';
        await this.writeRequests(list);
      }
      if (req.status === 'Active') {
        const plans = await this.readPlans();
        const dynamicPlan = plans.find(
          (p) => String(p.id).toLowerCase() === (req.plan || '').toLowerCase() || String(p.name).toLowerCase() === (req.plan || '').toLowerCase()
        );
        if (req.leadLimit === undefined || req.leadLimit === null) {
          if (dynamicPlan && dynamicPlan.leadLimit !== undefined && dynamicPlan.leadLimit !== null) {
            req.leadLimit = Number(dynamicPlan.leadLimit);
          }
        }
      }
    }
    return req;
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
    const planHierarchy = ['free', 'basic', 'starter', 'pro'];

    const existingIndex = list.findIndex(
      (r) => (r.email || '').toLowerCase() === cleanEmail,
    );

    // Enforce backend rule: Lower plans and same plan cannot be requested if user already has an active, non-expired plan
    if (existingIndex >= 0) {
      const existing = list[existingIndex];
      const isStillActive = existing.status === 'Active' && !this.isExpired(existing.expiry);
      if (isStillActive) {
        const currentIdx = planHierarchy.indexOf((existing.plan || '').toLowerCase());
        const targetIdx = planHierarchy.indexOf(cleanPlan);
        if (currentIdx !== -1 && targetIdx !== -1 && targetIdx <= currentIdx) {
          throw new BadRequestException(
            `Cannot downgrade. Plans before or at your current active ${(existing.plan || '').toUpperCase()} plan are locked.`,
          );
        }
      }
    }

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

    const plans = await this.readPlans();
    const dynamicPlan = plans.find(
      (p) => String(p.id).toLowerCase() === cleanPlan || String(p.name).toLowerCase() === cleanPlan
    );
    const planLimits: Record<string, number> = { free: 3, basic: 5, starter: 7, pro: 9 };
    const newPlanQuota = dynamicPlan?.leadLimit !== undefined && dynamicPlan?.leadLimit !== null
      ? Number(dynamicPlan.leadLimit)
      : (planLimits[cleanPlan] || 3);

    // Cumulative / Additive Quota:
    // When a shop owner changes or upgrades their plan, their previous leads are NOT replaced.
    // Instead, the new plan's full quota is ADDED to their existing leads (e.g. 3 old + 9 new = 12 total).
    let previousLeadLimit = 0;
    if (existingIndex >= 0 && list[existingIndex].leadLimit !== undefined && list[existingIndex].leadLimit !== null) {
      previousLeadLimit = Number(list[existingIndex].leadLimit) || 0;
    }

    // Check if shop already had allocated leads in lead-allocations.json
    try {
      const allocPath = resolveDataFile('lead-allocations.json');
      if (fsSync.existsSync(allocPath)) {
        const rawAlloc = fsSync.readFileSync(allocPath, 'utf8');
        const allAlloc = JSON.parse(rawAlloc);
        for (const [key, ids] of Object.entries(allAlloc)) {
          if (Array.isArray(ids)) {
            if (key.toLowerCase() === cleanEmail || key.includes(cleanEmail)) {
              previousLeadLimit = Math.max(previousLeadLimit, ids.length);
            }
          }
        }
      }
    } catch {
      // ignore
    }

    const leadLimit = previousLeadLimit > 0 ? previousLeadLimit + newPlanQuota : newPlanQuota;

    const newReq = {
      id: existingIndex >= 0 ? list[existingIndex].id : `req-${Date.now()}`,
      shop: shop || 'My TV Care',
      owner: owner || 'Technician',
      email: cleanEmail,
      plan: cleanPlan,
      billing: data.billing || 'yearly',
      amount: data.amount ? String(data.amount).replace('$', '₹') : '₹0',
      status: 'Pending Approval',
      createdAt: new Date().toISOString(),
      expiry: '-',
      previousLeadLimit,
      planQuota: newPlanQuota,
      leadLimit,
    };

    if (existingIndex >= 0) {
      list[existingIndex] = { ...list[existingIndex], ...newReq };
    } else {
      list.unshift(newReq);
    }

    await this.writeRequests(list);
    return newReq;
  }

  async approveSubscriptionRequest(
    idOrEmail: string,
    options?: { expiry?: string; leadLimit?: number; plan?: string; tenantUserLimit?: number },
  ): Promise<any> {
    const list = await this.readRequests();
    const target = list.find(
      (r) => r.id === idOrEmail || (r.email || '').toLowerCase() === idOrEmail.toLowerCase(),
    );

    if (!target) {
      throw new NotFoundException(`Subscription request ${idOrEmail} not found`);
    }

    target.status = 'Active';
    target.approvedAt = new Date().toISOString();

    if (options?.plan && options.plan.trim()) {
      target.plan = options.plan.trim().toLowerCase();
    }

    // Map limits based on dynamic plan or fallback: Free 3, Basic 5, Starter 7, Pro 9
    const plans = await this.readPlans();
    const dynamicPlan = plans.find(
      (p) => String(p.id).toLowerCase() === target.plan.toLowerCase() || String(p.name).toLowerCase() === target.plan.toLowerCase()
    );
    const planLimits: Record<string, number> = {
      free: 3,
      basic: 5,
      starter: 7,
      pro: 9,
    };

    const newPlanQuota = dynamicPlan?.leadLimit !== undefined && dynamicPlan?.leadLimit !== null
      ? Number(dynamicPlan.leadLimit)
      : (planLimits[target.plan.toLowerCase()] || 3);

    // 1. Calculate leadLimit directly from admin options or cumulative dynamic plan
    let leadLimit: number;
    if (options?.leadLimit !== undefined && options?.leadLimit !== null && !isNaN(Number(options.leadLimit))) {
      leadLimit = Number(options.leadLimit);
    } else if (target.leadLimit !== undefined && target.leadLimit !== null && Number(target.leadLimit) > 0) {
      leadLimit = Number(target.leadLimit);
    } else {
      const prevLimit = Number(target.previousLeadLimit) || 0;
      leadLimit = prevLimit > 0 ? prevLimit + newPlanQuota : newPlanQuota;
    }

    target.leadLimit = leadLimit;

    // Admin-controlled tenant user limit: default 5 for paid, 0 for free
    if (options?.tenantUserLimit !== undefined && options?.tenantUserLimit !== null && !isNaN(Number(options.tenantUserLimit))) {
      target.tenantUserLimit = Number(options.tenantUserLimit);
    } else if (target.tenantUserLimit === undefined) {
      target.tenantUserLimit = target.plan === 'free' ? 0 : (dynamicPlan?.userLimit !== undefined ? Number(dynamicPlan.userLimit) : 5);
    }

    // 2. Calculate expiry date directly from admin options or default 1 Month (30 Days)
    if (options?.expiry && options.expiry.trim() && options.expiry.toLowerCase() !== 'forever') {
      const trimmed = options.expiry.trim();
      const parsed = new Date(trimmed);
      if (!isNaN(parsed.getTime())) {
        target.expiry = parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      } else {
        target.expiry = trimmed;
      }
    } else {
      const days = dynamicPlan?.durationDays || 30;
      const expDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
      target.expiry = expDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    if (this.isExpired(target.expiry)) {
      target.status = 'Expired';
    } else {
      target.status = 'Active';
    }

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
              durationDays: target.expiry === 'Forever' ? 36500 : 365,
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

        let parsedEnd = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
        if (target.expiry === 'Forever') {
          parsedEnd = new Date(Date.now() + 100 * 365 * 24 * 60 * 60 * 1000);
        } else if (target.expiry && !isNaN(Date.parse(target.expiry))) {
          parsedEnd = new Date(target.expiry);
        }

        await this.prisma.subscription.create({
          data: {
            userId: user.id,
            planId: dbPlan.id,
            status: 'ACTIVE',
            startDate: new Date(),
            endDate: parsedEnd,
            razorpayPaymentId: 'ADMIN_APPROVED_TRANSFER',
          },
        });
      }
    }

    await this.writeRequests(list);
    return target;
  }

  async updateTenantUserLimit(idOrEmail: string, limit: number): Promise<any> {
    const list = await this.readRequests();
    const clean = (idOrEmail || '').trim().toLowerCase();
    const target = list.find(
      (r) =>
        (r.id || '').toLowerCase() === clean ||
        (r.email || '').toLowerCase() === clean,
    );

    if (!target) {
      throw new NotFoundException(`Subscription request ${idOrEmail} not found`);
    }

    target.tenantUserLimit = Math.max(0, Number(limit) || 0);
    await this.writeRequests(list);
    return target;
  }

  async revokeSubscriptionRequest(idOrEmail: string): Promise<any> {
    const list = await this.readRequests();
    const clean = (idOrEmail || '').trim().toLowerCase();
    const target = list.find(
      (r) =>
        (r.id || '').toLowerCase() === clean ||
        (r.email || '').toLowerCase() === clean,
    );

    if (!target) {
      throw new NotFoundException(`Subscription request ${idOrEmail} not found`);
    }

    target.status = 'Pending Approval';
    await this.writeRequests(list);

    const emailToClean = target.email || (clean.includes('@') ? clean : null);
    if (emailToClean) {
      try {
        const user = await this.prisma.user.findUnique({
          where: { email: emailToClean.toLowerCase() },
          include: { subscriptions: true },
        });
        if (user && user.subscriptions.length > 0) {
          await this.prisma.subscription.updateMany({
            where: { userId: user.id, status: 'ACTIVE' },
            data: { status: 'CANCELLED' },
          });
        }
      } catch (e) {
        this.logger.warn(`Failed updating DB subscription on revoke: ${e}`);
      }
    }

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
