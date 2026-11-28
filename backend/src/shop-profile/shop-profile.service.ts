import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { promises as fs } from 'fs';
import fsSync from 'fs';
import path from 'path';
import { PrismaService } from '../prisma/prisma.service.js';

export class ShopProfileDto {
  shopName!: string;
  ownerName!: string;
  shopContactNumber?: string;
  contact?: string;
  serviceAreas?: string[];
  repairServices?: string[];
  serviceTypes?: string[];
  supportedIssues?: string[];
  workingHours?: any;
}

@Injectable()
export class ShopProfileService {
  constructor(private readonly prisma: PrismaService) { }

  async findUserById(userId: number) {
    return this.prisma.user.findUnique({
      where: { id: userId },
    });
  }

  async getOrCreateUserByEmail(email: string) {
    let user = await this.prisma.user.findUnique({
      where: { email },
    });
    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          isVerified: true,
        },
      });
    }
    return user;
  }

  async getProfile(userId: number) {
    const profile = await this.prisma.shopProfile.findUnique({
      where: { userId },
    });

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, isVerified: true },
    });

    return {
      user,
      shopProfile: profile || null,
      shopName: profile?.shopName || '',
      ownerName: profile?.ownerName || '',
      contact: profile?.shopContactNumber || '',
      shopContactNumber: profile?.shopContactNumber || '',
      serviceAreas: profile?.serviceAreas || [],
      serviceTypes: profile?.repairServices || [],
      repairServices: profile?.repairServices || [],
      workingHours: profile?.workingHours || {},
      isAlreadyRegistered: !!profile,
      isApproved: profile?.isApproved ?? false,
      approvedAt: profile?.approvedAt ?? null,
    };
  }

  async getAllShopsForAdmin() {
    return this.prisma.shopProfile.findMany({
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            isVerified: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAdminOverview() {
    const [users, shops, bookings] = await Promise.all([
      this.prisma.user.findMany({
        include: {
          shopProfile: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.shopProfile.findMany({
        include: {
          user: {
            select: { id: true, email: true, isVerified: true, role: true, createdAt: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.booking.findMany({
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    // Deduplicate bookings by customer phone number so repeat inquiries are not counted multiple times
    const seenBookingPhones = new Set<string>();
    const uniqueBookings: any[] = [];
    for (const b of bookings) {
      const cleanPhone = (b.phone || '').replace(/\D/g, '');
      const key = cleanPhone || `b-${b.id}`;
      if (!seenBookingPhones.has(key)) {
        seenBookingPhones.add(key);
        uniqueBookings.push(b);
      }
    }

    let pendingRequests = 0;
    try {
      const reqPath = path.join(process.cwd(), 'data', 'subscription-requests.json');
      const raw = await fs.readFile(reqPath, 'utf8');
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        pendingRequests = list.filter((r: any) => r.status === 'Pending Approval').length;
      }
    } catch {
      // ignore
    }

    const pendingShops = shops.filter((s) => !s.isApproved).length;
    const totalPending = pendingShops + pendingRequests;

    const formattedUsers = users.map((u) => {
      const isMechanic = !!u.shopProfile;
      const isAdmin = u.role === 'ADMIN';
      const role = isAdmin ? 'Admin' : (isMechanic ? 'Mechanic' : 'Lead');
      return {
        id: `USR-${1000 + u.id}`,
        dbId: u.id,
        name: u.shopProfile?.ownerName || u.email.split('@')[0],
        email: u.email,
        phone: u.shopProfile?.shopContactNumber || '—',
        role,
        shopName: u.shopProfile?.shopName || (isAdmin ? 'TV Repair Admin' : '—'),
        accountStatus: u.isVerified ? 'Active' : 'Pending',
        verification: u.shopProfile?.isApproved ? 'Approved' : (isMechanic ? 'Pending' : 'Approved'),
        joinedDate: u.createdAt.toISOString().slice(0, 10),
      };
    });

    let statusMap: Record<string, string> = {};
    try {
      const pBackend = path.join(process.cwd(), 'backend', 'data', 'lead-status.json');
      const pData = path.join(process.cwd(), 'data', 'lead-status.json');
      const statusPath = fsSync.existsSync(pBackend) ? pBackend : pData;
      const rawStatus = await fs.readFile(statusPath, 'utf8');
      statusMap = JSON.parse(rawStatus);
    } catch {
      // ignore
    }

    const formattedBookings = uniqueBookings.map((b) => ({
      ...b,
      status: statusMap[String(b.id)] || b.status || 'New',
    }));

    return {
      success: true,
      summary: {
        totalUsers: users.length,
        mechanics: shops.length,
        customers: uniqueBookings.length,
        totalBookings: uniqueBookings.length,
        pendingApprovals: totalPending,
      },
      users: formattedUsers,
      shops,
      bookings: formattedBookings,
    };
  }

  async updateApprovalStatus(identifier: string | number, isApproved: boolean) {
    const rawStr = String(identifier).trim();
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

    let shop = await this.prisma.shopProfile.findFirst({
      where: {
        OR: [
          ...(isEmail ? [{ user: { email: { equals: rawStr, mode: 'insensitive' as const } } }] : []),
          ...(numId !== null ? [{ id: numId }, { userId: numId }] : []),
        ],
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            isVerified: true,
          },
        },
      },
    });

    if (!shop) {
      const user = await this.prisma.user.findFirst({
        where: {
          OR: [
            ...(isEmail ? [{ email: { equals: rawStr, mode: 'insensitive' as const } }] : []),
            ...(numId !== null ? [{ id: numId }] : []),
          ],
        },
      });

      if (user) {
        shop = await this.prisma.shopProfile.upsert({
          where: { userId: user.id },
          create: {
            userId: user.id,
            shopName: user.email.split('@')[0] + ' TV Service',
            ownerName: user.email.split('@')[0],
            shopContactNumber: '9876543210',
            serviceAreas: ['Gandhipuram', 'RS Puram'],
            repairServices: ['LED TV Repair', 'Smart TV Repair'],
            supportedIssues: [],
            workingHours: {},
            isApproved,
            approvedAt: isApproved ? new Date() : null,
          },
          update: {
            isApproved,
            approvedAt: isApproved ? new Date() : null,
          },
          include: {
            user: {
              select: {
                id: true,
                email: true,
                isVerified: true,
              },
            },
          },
        });
        return shop;
      }
    }

    if (!shop) {
      throw new NotFoundException(`Shop or User for identifier "${identifier}" not found`);
    }

    return this.prisma.shopProfile.update({
      where: { id: shop.id },
      data: {
        isApproved,
        approvedAt: isApproved ? new Date() : null,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            isVerified: true,
          },
        },
      },
    });
  }

  async saveProfile(userId: number, dto: ShopProfileDto) {
    if (!dto.shopName?.trim()) {
      throw new BadRequestException('Shop name is required');
    }
    if (!dto.ownerName?.trim()) {
      throw new BadRequestException("Owner's name is required");
    }

    const shopContactNumber = (dto.shopContactNumber || dto.contact || '').trim();
    if (!shopContactNumber) {
      throw new BadRequestException('Shop contact number is required');
    }

    const repairServices = Array.isArray(dto.repairServices) && dto.repairServices.length > 0
      ? dto.repairServices
      : (Array.isArray(dto.serviceTypes) ? dto.serviceTypes : []);

    const profileData = {
      shopName: dto.shopName.trim(),
      ownerName: dto.ownerName.trim(),
      shopContactNumber,
      serviceAreas: Array.isArray(dto.serviceAreas) ? dto.serviceAreas : [],
      repairServices,
      supportedIssues: Array.isArray(dto.supportedIssues) ? dto.supportedIssues : [],
      workingHours: dto.workingHours || {},
    };

    return this.prisma.shopProfile.upsert({
      where: { userId },
      create: {
        userId,
        ...profileData,
        isApproved: false,
      },
      update: {
        ...profileData,
      },
    });
  }

  async deleteUserCascade(idOrEmail: string) {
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
        include: { shopProfile: true },
      })
      .catch(() => null);

    const userEmail = user?.email || (isEmail ? rawStr : null);
    const shopProfileId = user?.shopProfile?.id;

    // 1. Delete user from Prisma (cascades to shopProfile, subscriptions, emailOtps, passwordResetTokens)
    if (user) {
      await this.prisma.user
        .delete({
          where: { id: user.id },
        })
        .catch((err) => {
          console.warn('Could not delete user in prisma:', err);
        });
    }

    // 2. Clean up subscription requests & lead allocations
    const emailToClean = (userEmail || rawStr || '').toLowerCase();
    if (emailToClean) {
      try {
        const requestsPaths = [
          path.join(process.cwd(), 'data', 'subscription-requests.json'),
          path.join(process.cwd(), '..', 'admin-panel', 'data', 'subscription-requests.json'),
        ];
        for (const reqPath of requestsPaths) {
          const content = await fs.readFile(reqPath, 'utf8').catch(() => null);
          if (content) {
            const list = JSON.parse(content);
            if (Array.isArray(list)) {
              const filtered = list.filter(
                (r: any) =>
                  (r.email || '').toLowerCase() !== emailToClean &&
                  (r.id || '').toLowerCase() !== emailToClean,
              );
              if (filtered.length !== list.length) {
                await fs.writeFile(reqPath, JSON.stringify(filtered, null, 2), 'utf8');
              }
            }
          }
        }

        const allocPaths = [
          path.join(process.cwd(), 'backend', 'data', 'lead-allocations.json'),
          path.join(process.cwd(), 'data', 'lead-allocations.json'),
        ];
        for (const allocPath of allocPaths) {
          const allocData = await fs.readFile(allocPath, 'utf8').catch(() => null);
          if (allocData) {
            const allocs = JSON.parse(allocData);
            let changed = false;
            for (const key of Object.keys(allocs)) {
              if (
                key.toLowerCase() === emailToClean ||
                (shopProfileId && key.toLowerCase() === `shop-${shopProfileId}`)
              ) {
                delete allocs[key];
                changed = true;
              }
            }
            if (changed) {
              await fs.writeFile(allocPath, JSON.stringify(allocs, null, 2), 'utf8');
            }
          }
        }
      } catch (err) {
        console.warn('Could not clean requests or lead allocations:', err);
      }
    }

    return {
      success: true,
      deletedUser: user ? { id: user.id, email: user.email } : null,
      deletedEmail: userEmail,
    };
  }
}
