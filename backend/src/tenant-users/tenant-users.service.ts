import {
  Injectable,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import * as bcrypt from 'bcryptjs';
import { promises as fs } from 'fs';
import fsSync from 'fs';
import path from 'path';

const resolveDataFile = (fileName: string) => {
  const pBackend = path.join(process.cwd(), 'backend', 'data', fileName);
  if (fsSync.existsSync(pBackend)) return pBackend;
  const pData = path.join(process.cwd(), 'data', fileName);
  if (fsSync.existsSync(pData)) return pData;
  return pBackend;
};

const TENANT_USERS_FILE = resolveDataFile('tenant-users.json');
const REQUESTS_FILE = resolveDataFile('subscription-requests.json');
const PLANS_FILE = resolveDataFile('subscription-plans.json');

export interface TenantUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  shopOwnerEmail: string;
  shopId: string | null;
  shopName: string;
  role: 'TENANT_STAFF';
  createdAt: string;
}

@Injectable()
export class TenantUsersService {
  constructor(private readonly prisma: PrismaService) {}

  async readTenantUsers(): Promise<TenantUser[]> {
    try {
      const data = await fs.readFile(TENANT_USERS_FILE, 'utf8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // fallback
    }
    return [];
  }

  async writeTenantUsers(users: TenantUser[]): Promise<void> {
    try {
      await fs.writeFile(TENANT_USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
    } catch (err) {
      console.error('Error writing tenant-users.json:', err);
    }
  }

  private async readSubscriptionRequests(): Promise<any[]> {
    try {
      const data = await fs.readFile(REQUESTS_FILE, 'utf8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // fallback
    }
    return [];
  }

  private async readPlans(): Promise<any[]> {
    try {
      const data = await fs.readFile(PLANS_FILE, 'utf8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // fallback
    }
    return [];
  }

  async getStaffUsers(shopOwnerEmail: string) {
    const cleanEmail = (shopOwnerEmail || '').trim().toLowerCase();
    if (!cleanEmail) {
      throw new BadRequestException('shopOwnerEmail is required');
    }

    const allUsers = await this.readTenantUsers();
    const staff = allUsers
      .filter((u) => u.shopOwnerEmail.toLowerCase() === cleanEmail)
      .map(({ passwordHash, ...rest }) => rest);

    // Get shop subscription info & admin-configured tenant user limit
    const requests = await this.readSubscriptionRequests();
    const shopReq = requests.find(
      (r) => (r.email || '').toLowerCase() === cleanEmail && (r.status === 'Active' || r.status === 'Approved'),
    );

    const planName = (shopReq?.plan || 'free').toLowerCase();
    const isFreePlan = planName === 'free';

    const plans = await this.readPlans();
    const matchingPlan = plans.find((p: any) => (p.id || '').toLowerCase() === planName || (p.name || '').toLowerCase() === planName);
    const defaultLimit = isFreePlan ? 0 : (matchingPlan?.userLimit !== undefined ? Number(matchingPlan.userLimit) : 5);

    // Admin-controlled user limit: if admin configured tenantUserLimit, use that; otherwise default from plan
    const tenantUserLimit = shopReq?.tenantUserLimit !== undefined && shopReq?.tenantUserLimit !== null
      ? Number(shopReq.tenantUserLimit)
      : defaultLimit;

    const canAdd = !isFreePlan && staff.length < tenantUserLimit;

    return {
      success: true,
      shopOwnerEmail: cleanEmail,
      plan: planName,
      isFreePlan,
      count: staff.length,
      maxAllowed: tenantUserLimit,
      canAdd,
      staff,
    };
  }

  async addStaffUser(
    shopOwnerEmail: string,
    data: { name: string; email: string; phone: string; password?: string },
  ) {
    const cleanOwnerEmail = (shopOwnerEmail || '').trim().toLowerCase();
    const cleanStaffEmail = (data.email || '').trim().toLowerCase();
    const name = (data.name || '').trim();
    const rawPhone = (data.phone || '').trim();
    const password = (data.password || '').trim();

    if (!cleanOwnerEmail) throw new BadRequestException('shopOwnerEmail is required');
    if (!cleanStaffEmail) throw new BadRequestException('Staff email is required');
    if (!name) throw new BadRequestException('Staff name is required');
    if (!rawPhone) throw new BadRequestException('Staff phone is required');

    // Phone validation: numbers only and exactly 10 digits
    let phone = rawPhone.replace(/[\s\-()]/g, '');
    if (phone.startsWith('+91')) {
      phone = phone.slice(3);
    } else if (phone.startsWith('91') && phone.length === 12) {
      phone = phone.slice(2);
    }

    if (!/^\d{10}$/.test(phone)) {
      throw new BadRequestException('Phone number must contain only numbers and be exactly 10 digits');
    }

    if (!password || password.length < 6) {
      throw new BadRequestException('Password must contain at least 6 characters');
    }

    // 1. Look up Shop Owner & Shop Profile or Subscription Request
    const ownerUser = await this.prisma.user.findUnique({
      where: { email: cleanOwnerEmail },
      include: { shopProfile: true },
    }).catch(() => null);

    const requests = await this.readSubscriptionRequests();
    const shopReq = requests.find(
      (r) => (r.email || '').toLowerCase() === cleanOwnerEmail,
    );

    if (!ownerUser && !shopReq) {
      throw new NotFoundException(`Shop owner with email ${cleanOwnerEmail} not found`);
    }

    // 2. Validate Shop Subscription (Free plan cannot add staff users)
    const activeReq = requests.find(
      (r) => (r.email || '').toLowerCase() === cleanOwnerEmail && (r.status === 'Active' || r.status === 'Approved'),
    );
    const planName = (activeReq?.plan || shopReq?.plan || 'free').toLowerCase();
    if (planName === 'free') {
      throw new ForbiddenException('Free plan cannot add staff users. Please upgrade to a paid plan.');
    }

    // 3. Validate Admin-configured User Limit
    const allUsers = await this.readTenantUsers();
    const existingShopStaff = allUsers.filter((u) => u.shopOwnerEmail.toLowerCase() === cleanOwnerEmail);
    const plans = await this.readPlans();
    const matchingPlan = plans.find((p: any) => (p.id || '').toLowerCase() === planName || (p.name || '').toLowerCase() === planName);
    const defaultLimit = planName === 'free' ? 0 : (matchingPlan?.userLimit !== undefined ? Number(matchingPlan.userLimit) : 5);

    const tenantUserLimit = activeReq?.tenantUserLimit !== undefined && activeReq?.tenantUserLimit !== null
      ? Number(activeReq.tenantUserLimit)
      : (shopReq?.tenantUserLimit !== undefined && shopReq?.tenantUserLimit !== null
        ? Number(shopReq.tenantUserLimit)
        : defaultLimit);

    if (existingShopStaff.length >= tenantUserLimit) {
      throw new BadRequestException(
        `Staff limit of ${tenantUserLimit} reached. Extra user creation is disabled by Admin.`,
      );
    }

    // 4. Check if staff email is already taken
    const alreadyExistsInTenant = allUsers.some((u) => u.email.toLowerCase() === cleanStaffEmail);
    if (alreadyExistsInTenant) {
      throw new ConflictException('This staff email is already registered under a tenant shop.');
    }

    const existingDbUser = await this.prisma.user.findUnique({
      where: { email: cleanStaffEmail },
    }).catch(() => null);
    if (existingDbUser && existingDbUser.role !== 'TENANT_STAFF') {
      throw new ConflictException('This email is already registered as an existing account.');
    }

    // 5. Hash password and save tenant user
    const passwordHash = await bcrypt.hash(password, 10);
    const shopId = ownerUser?.shopProfile?.id ? `s${ownerUser.shopProfile.id}` : (shopReq?.id || null);
    const shopName = ownerUser?.shopProfile?.shopName || shopReq?.shop || 'TV Service Center';

    const newStaff: TenantUser = {
      id: `TU-${Date.now()}`,
      name,
      email: cleanStaffEmail,
      phone,
      passwordHash,
      shopOwnerEmail: cleanOwnerEmail,
      shopId,
      shopName,
      role: 'TENANT_STAFF',
      createdAt: new Date().toISOString(),
    };

    allUsers.push(newStaff);
    await this.writeTenantUsers(allUsers);

    // 6. Upsert user in Prisma DB so standard /auth/login validates credentials smoothly
    await this.prisma.user.upsert({
      where: { email: cleanStaffEmail },
      update: {
        passwordHash,
        role: 'TENANT_STAFF',
        isVerified: true,
      },
      create: {
        email: cleanStaffEmail,
        passwordHash,
        role: 'TENANT_STAFF',
        isVerified: true,
      },
    });

    return {
      success: true,
      message: 'Staff user added successfully',
      user: {
        id: newStaff.id,
        name: newStaff.name,
        email: newStaff.email,
        phone: newStaff.phone,
        role: newStaff.role,
        shopOwnerEmail: newStaff.shopOwnerEmail,
        shopName: newStaff.shopName,
      },
    };
  }

  async deleteStaffUser(shopOwnerEmail: string, staffIdOrEmail: string) {
    const cleanOwnerEmail = (shopOwnerEmail || '').trim().toLowerCase();
    const cleanTarget = (staffIdOrEmail || '').trim().toLowerCase();

    const allUsers = await this.readTenantUsers();
    const target = allUsers.find(
      (u) =>
        u.shopOwnerEmail.toLowerCase() === cleanOwnerEmail &&
        (u.id.toLowerCase() === cleanTarget || u.email.toLowerCase() === cleanTarget),
    );

    if (!target) {
      throw new NotFoundException(`Staff user not found under shop ${cleanOwnerEmail}`);
    }

    const filtered = allUsers.filter((u) => u.id !== target.id);
    await this.writeTenantUsers(filtered);

    // Also remove from DB user if role is TENANT_STAFF
    await this.prisma.user
      .deleteMany({
        where: { email: target.email.toLowerCase(), role: 'TENANT_STAFF' },
      })
      .catch(() => null);

    return {
      success: true,
      message: `Staff user ${target.name} (${target.email}) deleted successfully`,
    };
  }

  async findStaffByEmail(email: string): Promise<TenantUser | null> {
    const clean = (email || '').trim().toLowerCase();
    if (!clean) return null;
    const allUsers = await this.readTenantUsers();
    return allUsers.find((u) => u.email.toLowerCase() === clean) || null;
  }
}
