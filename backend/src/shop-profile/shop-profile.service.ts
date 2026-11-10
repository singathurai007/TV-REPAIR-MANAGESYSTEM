import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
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

    return {
      success: true,
      summary: {
        totalUsers: users.length,
        mechanics: shops.length,
        customers: bookings.length,
        pendingApprovals: shops.filter((s) => !s.isApproved).length,
      },
      users: formattedUsers,
      shops,
      bookings,
    };
  }

  async updateApprovalStatus(shopId: number, isApproved: boolean) {
    const existing = await this.prisma.shopProfile.findUnique({
      where: { id: shopId },
    });

    if (!existing) {
      throw new NotFoundException(`Shop with ID ${shopId} not found`);
    }

    return this.prisma.shopProfile.update({
      where: { id: shopId },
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
}
