import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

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
        return this.prisma.booking.create({
            data: {
                name: data.name,
                phone: data.phone,
                brand: data.brand,
                area: data.area,
                serviceType: data.serviceType,
                issue: data.issue || null,
            },
        });
    }

    async findOne(id: number) {
        return this.prisma.booking.findUnique({
            where: { id },
        });
    }

    async getAllBookings(filterArea?: string) {
        if (filterArea && filterArea.trim()) {
            return this.prisma.booking.findMany({
                where: {
                    area: { equals: filterArea.trim(), mode: 'insensitive' },
                },
                orderBy: { createdAt: 'desc' },
            });
        }
        return this.prisma.booking.findMany({
            orderBy: { createdAt: 'desc' },
        });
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
            status: 'PENDING_APPROVAL',
            shopName: shopProfile.shopName,
            message: 'Your shop profile is awaiting admin approval. Leads will be visible once approved.',
            serviceAreas: shopProfile.serviceAreas || [],
            repairServices: shopProfile.repairServices || [],
            count: 0,
            leads: [],
          };
        }

        // 2. Extract Location (Service Areas)
        const serviceAreas: string[] = Array.isArray(shopProfile.serviceAreas)
          ? shopProfile.serviceAreas.filter((a: string) => typeof a === 'string' && a.trim().length > 0)
          : [];

        if (serviceAreas.length === 0) {
          return {
            isApproved: true,
            status: 'NO_SERVICE_AREAS',
            shopName: shopProfile.shopName,
            message: 'No service areas selected. Please update your profile with the areas you cover.',
            serviceAreas: [],
            repairServices: shopProfile.repairServices || [],
            count: 0,
            leads: [],
          };
        }

        // 3. Extract Service Types (Repair Services)
        const repairServices: string[] = Array.isArray(shopProfile.repairServices)
          ? shopProfile.repairServices.filter((s: string) => typeof s === 'string' && s.trim().length > 0)
          : [];

        // 4. Combined Matching Query: Location (Area) AND Service Type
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

        // Query matched leads from database
        const matchingLeads = await this.prisma.booking.findMany({
          where: whereConditions,
          orderBy: { createdAt: 'desc' },
        });

        return {
          isApproved: true,
          status: 'APPROVED',
          shopName: shopProfile.shopName,
          serviceAreas,
          repairServices,
          count: matchingLeads.length,
          leads: matchingLeads,
        };
    }
}

