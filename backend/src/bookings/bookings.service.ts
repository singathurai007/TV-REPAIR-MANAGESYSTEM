import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

function formatAgo(date: Date): string {
    const diffMs = Date.now() - new Date(date).getTime();
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} min ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} hr ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay} day${diffDay > 1 ? 's' : ''} ago`;
    return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatBooking(b: any, shops?: any[]) {
    const d = b.createdAt ? new Date(b.createdAt) : new Date();
    const prefDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const prefTime = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

    // Try to match an approved shop for this area
    const matchedShop = shops?.find((s) =>
        Array.isArray(s.serviceAreas) &&
        s.serviceAreas.some((area: string) => area.toLowerCase() === (b.area || '').toLowerCase()),
    );

    return {
        id: b.id,
        name: b.name,
        fullName: b.name,
        phone: b.phone,
        mobile: b.phone,
        brand: b.brand,
        area: b.area,
        serviceType: b.serviceType,
        service: b.serviceType,
        issue: b.issue || '',
        status: b.status || 'New',
        createdAt: b.createdAt,
        ago: formatAgo(d),
        prefDate,
        prefTime,
        shopId: matchedShop ? `s${matchedShop.id}` : 's1',
        shopName: matchedShop?.shopName || 'Coimbatore TV Care',
        shopPhone: matchedShop?.shopContactNumber || '9876543210',
    };
}

@Injectable()
export class BookingsService {
    constructor(private readonly prisma: PrismaService) { }

    async createBooking(data: {
        name: string;
        phone: string;
        brand: string;
        area: string;
        serviceType: string;
        issue?: string;
    }) {
       console.log("👉 2. Service இப்போது டேட்டாபேஸில் சேமிக்கப் போகிறது!");
      const created = await this.prisma.booking.create({
            data: {
                name: data.name,
                phone: data.phone,
                brand: data.brand,
                area: data.area,
                serviceType: data.serviceType,
                issue: data.issue || null,
            },
        });

        const approvedShops = await this.prisma.shopProfile.findMany({
            where: { isApproved: true },
        }).catch(() => []);

        return formatBooking(created, approvedShops);
    }

    async findOne(id: number) {
        const booking = await this.prisma.booking.findUnique({
            where: { id },
        });
        if (!booking) return null;

        const approvedShops = await this.prisma.shopProfile.findMany({
            where: { isApproved: true },
        }).catch(() => []);

        return formatBooking(booking, approvedShops);
    }

    async getAllBookings(filterArea?: string) {
        let rawBookings: any[] = [];
        if (filterArea && filterArea.trim()) {
            rawBookings = await this.prisma.booking.findMany({
                where: {
                    area: { equals: filterArea.trim(), mode: 'insensitive' },
                },
                orderBy: { createdAt: 'desc' },
            });
        } else {
            rawBookings = await this.prisma.booking.findMany({
                orderBy: { createdAt: 'desc' },
            });
        }

        const approvedShops = await this.prisma.shopProfile.findMany({
            where: { isApproved: true },
        }).catch(() => []);

        return rawBookings.map((b) => formatBooking(b, approvedShops));
    }

    async getShopOwnerLeads(criteria: { userId?: number; email?: string }) {
        let user: any = null;

        if (criteria.userId) {
            user = await this.prisma.user.findUnique({
                where: { id: criteria.userId },
                include: { shopProfile: true },
            });
        } else if (criteria.email) {
            user = await this.prisma.user.findUnique({
                where: { email: criteria.email.trim().toLowerCase() },
                include: { shopProfile: true },
            });
        }

        if (!user) {
            return {
                isApproved: false,
                status: 'USER_NOT_FOUND',
                message: 'Shop owner account not found.',
                serviceAreas: [],
                repairServices: [],
                count: 0,
                leads: [],
            };
        }

        const shopProfile = user.shopProfile;

        // If user is Admin but has NO shop profile at all, show all leads
        if (user.role === 'ADMIN' && !shopProfile) {
          const allLeads = await this.getAllBookings();
          return {
            isApproved: true,
            role: 'ADMIN',
            status: 'ALL_LEADS',
            message: 'Admin access: Showing all leads across all locations.',
            serviceAreas: ['All Areas'],
            repairServices: ['All Services'],
            count: allLeads.length,
            leads: allLeads,
          };
        }

        if (!shopProfile) {
          return {
            isApproved: false,
            status: 'NO_SHOP_PROFILE',
            message: 'No shop profile configured. Please complete your profile setup.',
            serviceAreas: [],
            repairServices: [],
            count: 0,
            leads: [],
          };
        }

        // 1. Admin Approval Gate Check
        if (!shopProfile.isApproved) {
          return {
            isApproved: false,
            hasActiveSubscription: false,
            status: 'PENDING_APPROVAL',
            shopName: shopProfile.shopName,
            message: 'Your shop profile is awaiting admin approval. Leads will be visible once approved.',
            serviceAreas: shopProfile.serviceAreas || [],
            repairServices: shopProfile.repairServices || [],
            count: 0,
            leads: [],
          };
        }

        // 2. Subscription Gate Check (Paywall)
        // If user is ADMIN, bypass subscription gate
        if (user.role !== 'ADMIN') {
          const activeSub = await this.prisma.subscription.findFirst({
            where: {
              userId: user.id,
              status: 'ACTIVE',
              endDate: { gte: new Date() },
            },
            include: {
              plan: true,
            },
            orderBy: { endDate: 'desc' },
          });

          if (!activeSub) {
            const availablePlans = await this.prisma.subscriptionPlan.findMany({
              where: { isActive: true },
              orderBy: { priceInRupees: 'asc' },
            }).catch(() => []);

            return {
              isApproved: true,
              hasActiveSubscription: false,
              status: 'SUBSCRIPTION_REQUIRED',
              shopName: shopProfile.shopName,
              message: 'Your shop profile is approved! Please subscribe to an active plan to unlock customer leads.',
              serviceAreas: shopProfile.serviceAreas || [],
              repairServices: shopProfile.repairServices || [],
              count: 0,
              leads: [],
              availablePlans,
            };
          }
        }

        // Active subscription for shop owner (if present)
        const activeSub = await this.prisma.subscription.findFirst({
          where: {
            userId: user.id,
            status: 'ACTIVE',
            endDate: { gte: new Date() },
          },
          include: { plan: true },
          orderBy: { endDate: 'desc' },
        });

        // 3. Extract Location (Service Areas)
        let serviceAreas: string[] = Array.isArray(shopProfile.serviceAreas)
          ? shopProfile.serviceAreas.filter((a: string) => typeof a === 'string' && a.trim().length > 0)
          : [];

        // Apply plan maxAreas limit if configured
        if (activeSub?.plan?.maxAreas && serviceAreas.length > activeSub.plan.maxAreas) {
          serviceAreas = serviceAreas.slice(0, activeSub.plan.maxAreas);
        }

        if (serviceAreas.length === 0) {
          return {
            isApproved: true,
            hasActiveSubscription: true,
            status: 'NO_SERVICE_AREAS',
            shopName: shopProfile.shopName,
            message: 'No service areas selected. Please update your profile with the areas you cover.',
            serviceAreas: [],
            repairServices: shopProfile.repairServices || [],
            count: 0,
            leads: [],
          };
        }

        // 4. Extract Service Types (Repair Services)
        const repairServices: string[] = Array.isArray(shopProfile.repairServices)
          ? shopProfile.repairServices.filter((s: string) => typeof s === 'string' && s.trim().length > 0)
          : [];

        // 5. Combined Matching Query: Location (Area) AND Service Type
        const whereConditions: any = {
          AND: [
            // Rule 1: Location Match (Area)
            {
              OR: serviceAreas.map((areaName) => ({
                area: { equals: areaName, mode: 'insensitive' },
              })),
            },
          ],
        };

        // Rule 2: Service Match (Service Type)
        if (repairServices.length > 0) {
          whereConditions.AND.push({
            OR: repairServices.flatMap((serviceName) => [
              { serviceType: { equals: serviceName, mode: 'insensitive' } },
              { serviceType: { contains: serviceName, mode: 'insensitive' } },
            ]),
          });
        }

        // Query matched leads from database (enforce plan leadLimit if configured)
        const leadLimit = activeSub?.plan?.leadLimit || undefined;
        const matchingLeads = await this.prisma.booking.findMany({
          where: whereConditions,
          orderBy: { createdAt: 'desc' },
          take: leadLimit,
        });

        const formattedLeads = matchingLeads.map((b) => formatBooking(b, [shopProfile]));

        const msRemaining = activeSub ? activeSub.endDate.getTime() - Date.now() : 0;
        const daysRemaining = activeSub ? Math.max(1, Math.ceil(msRemaining / (24 * 60 * 60 * 1000))) : null;

        return {
          isApproved: true,
          hasActiveSubscription: true,
          status: 'APPROVED',
          shopName: shopProfile.shopName,
          subscription: activeSub ? {
            planName: activeSub.plan.name,
            price: activeSub.plan.priceInRupees,
            daysRemaining,
            expiresOn: activeSub.endDate,
            maxAreas: activeSub.plan.maxAreas,
            leadLimit: activeSub.plan.leadLimit,
          } : null,
          serviceAreas,
          repairServices,
          count: formattedLeads.length,
          leads: formattedLeads,
        };
    }
}
