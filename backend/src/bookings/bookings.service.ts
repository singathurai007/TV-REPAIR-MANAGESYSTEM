import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { promises as fs } from 'fs';
import path from 'path';
import { PrismaService } from '../prisma/prisma.service.js';

const ALLOCATIONS_FILE = path.join(process.cwd(), 'data', 'lead-allocations.json');

async function readAllocations(): Promise<Record<string, number[]>> {
  try {
    const data = await fs.readFile(ALLOCATIONS_FILE, 'utf8');
    const parsed = JSON.parse(data);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {
    // fallback
  }
  return {};
}

async function writeAllocations(allocations: Record<string, number[]>): Promise<void> {
  try {
    await fs.mkdir(path.dirname(ALLOCATIONS_FILE), { recursive: true });
    await fs.writeFile(ALLOCATIONS_FILE, JSON.stringify(allocations, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to write lead allocations:', err);
  }
}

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
        shopId: matchedShop ? `s${matchedShop.id}` : null,
        shopName: matchedShop?.shopName || 'No Shop Assigned',
        shopPhone: matchedShop?.shopContactNumber || '—',
        shopOwner: matchedShop?.ownerName || '—',
        shopLocation: matchedShop?.serviceAreas?.join(', ') || b.area || 'Coimbatore',
        shopServices: matchedShop?.repairServices || [b.serviceType || 'TV Repair'],
        shopVerified: matchedShop?.isApproved || false,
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
        const cleanPhone = (data.phone || '').trim();

        // 1. Guard against duplicate rapid submissions from the same phone number within 10 minutes
        const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
        const existingRecent = await this.prisma.booking.findFirst({
            where: {
                phone: cleanPhone,
                createdAt: { gte: tenMinutesAgo },
            },
            orderBy: { createdAt: 'desc' },
        });

        if (existingRecent) {
            const updated = await this.prisma.booking.update({
                where: { id: existingRecent.id },
                data: {
                    name: data.name,
                    brand: data.brand,
                    area: data.area,
                    serviceType: data.serviceType,
                    issue: data.issue || null,
                },
            });
            const approvedShops = await this.prisma.shopProfile.findMany({
                where: { isApproved: true },
            }).catch(() => []);
            return formatBooking(updated, approvedShops);
        }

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

        // Deduplicate bookings by phone number so repeat inquiries only show the latest lead
        const seenPhones = new Set<string>();
        const uniqueBookings: any[] = [];
        for (const b of rawBookings) {
            const cleanPhone = (b.phone || '').replace(/\D/g, '');
            const key = cleanPhone || `b-${b.id}`;
            if (!seenPhones.has(key)) {
                seenPhones.add(key);
                uniqueBookings.push(b);
            }
        }

        return uniqueBookings.map((b) => formatBooking(b, approvedShops));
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

        // 2. Subscription Gate Check (Paywall) - Only show leads after active subscription
        let activeSub = await this.prisma.subscription.findFirst({
          where: {
            userId: user.id,
            status: 'ACTIVE',
            endDate: { gte: new Date() },
          },
          include: { plan: true },
          orderBy: { endDate: 'desc' },
        });

        // Fallback check in subscription-requests.json for active approved subscription
        if (!activeSub && user.email) {
          try {
            const reqPath = path.join(process.cwd(), 'data', 'subscription-requests.json');
            const data = await fs.readFile(reqPath, 'utf8');
            const reqs = JSON.parse(data);
            if (Array.isArray(reqs)) {
              const activeReq = reqs.find(
                (r: any) =>
                  (r.email || '').toLowerCase() === user.email.toLowerCase() &&
                  (r.status || '').toLowerCase() === 'active',
              );
              if (activeReq) {
                const planLimits: Record<string, number> = { free: 3, basic: 5, starter: 7, pro: 9 };
                const planName = activeReq.plan || 'Free';
                const leadLimit = planLimits[planName.toLowerCase()] || 3;
                activeSub = {
                  id: 0,
                  userId: user.id,
                  planId: 0,
                  status: 'ACTIVE',
                  startDate: new Date(activeReq.approvedAt || activeReq.createdAt || Date.now()),
                  endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
                  plan: {
                    id: 0,
                    name: planName.toUpperCase(),
                    priceInRupees: planName.toLowerCase() === 'free' ? 0 : 999,
                    durationDays: 365,
                    maxAreas: 10,
                    leadLimit,
                    isActive: true,
                  },
                } as any;
              }
            }
          } catch {
            // Ignore if file read fails
          }
        }

        // Strict: If no active subscription, mechanic CANNOT see leads
        if (!activeSub) {
          return {
            isApproved: true,
            hasActiveSubscription: false,
            status: 'NO_ACTIVE_SUBSCRIPTION',
            shopName: shopProfile.shopName,
            message: 'Active subscription required. Please choose a subscription plan to access customer leads.',
            serviceAreas: shopProfile.serviceAreas || [],
            repairServices: shopProfile.repairServices || [],
            subscription: {
              planName: 'None',
              price: 0,
              daysRemaining: 0,
              expiresOn: null,
              maxAreas: 0,
              leadLimit: 0,
            },
            count: 0,
            leads: [],
          };
        }

        // 3. Extract Location (Service Areas)
        let serviceAreas: string[] = Array.isArray(shopProfile.serviceAreas)
          ? shopProfile.serviceAreas.filter((a: string) => typeof a === 'string' && a.trim().length > 0)
          : [];

        // Apply plan maxAreas limit if configured
        if (activeSub?.plan?.maxAreas && serviceAreas.length > activeSub.plan.maxAreas) {
          serviceAreas = serviceAreas.slice(0, activeSub.plan.maxAreas);
        }

        // 4. Extract Service Types (Repair Services)
        const repairServices: string[] = Array.isArray(shopProfile.repairServices)
          ? shopProfile.repairServices.filter((s: string) => typeof s === 'string' && s.trim().length > 0)
          : [];

        // If no service areas or repair services configured, return 0 leads
        if (serviceAreas.length === 0 || repairServices.length === 0) {
          return {
            isApproved: true,
            hasActiveSubscription: true,
            status: 'APPROVED',
            shopName: shopProfile.shopName,
            message: 'No service areas or repair services configured in shop profile.',
            serviceAreas,
            repairServices,
            subscription: {
              planName: activeSub.plan?.name || 'Free',
              price: activeSub.plan?.priceInRupees || 0,
              daysRemaining: 30,
              expiresOn: activeSub.endDate,
              maxAreas: activeSub?.plan?.maxAreas || 3,
              leadLimit: 3,
            },
            count: 0,
            leads: [],
          };
        }

        // 5. Query matching bookings strictly by Location AND Service
        const whereConditions: any = {
          AND: [
            // Rule 1: Location Match (Area)
            {
              OR: serviceAreas.flatMap((areaName) => [
                { area: { equals: areaName.trim(), mode: 'insensitive' } },
                { area: { contains: areaName.trim(), mode: 'insensitive' } },
              ]),
            },
            // Rule 2: Service Match (Service Type)
            {
              OR: repairServices.flatMap((serviceName) => [
                { serviceType: { equals: serviceName.trim(), mode: 'insensitive' } },
                { serviceType: { contains: serviceName.trim(), mode: 'insensitive' } },
              ]),
            },
          ],
        };

        const matchingLeads = await this.prisma.booking.findMany({
          where: whereConditions,
          orderBy: { createdAt: 'desc' },
        });

        // In-memory verification: guarantee 100% strict match on Location AND Service
        const strictlyMatched = matchingLeads.filter((b) => {
          const bArea = (b.area || '').toLowerCase().trim();
          const bService = (b.serviceType || '').toLowerCase().trim();

          const areaMatch = serviceAreas.some((a) => {
            const aLower = a.toLowerCase().trim();
            return bArea === aLower || bArea.includes(aLower) || aLower.includes(bArea);
          });

          const serviceMatch = repairServices.some((s) => {
            const sLower = s.toLowerCase().trim();
            const cleanB = bService.replace(/repair|service/g, '').trim();
            const cleanS = sLower.replace(/repair|service/g, '').trim();
            return (
              bService === sLower ||
              bService.includes(sLower) ||
              sLower.includes(bService) ||
              cleanB === cleanS ||
              cleanB.includes(cleanS) ||
              cleanS.includes(cleanB)
            );
          });

          return areaMatch && serviceMatch;
        });

        // Deduplicate matching leads by customer phone number (keeping latest)
        const seenPhones = new Set<string>();
        const uniqueLeads: any[] = [];
        for (const b of strictlyMatched) {
          const cleanPhone = (b.phone || '').replace(/\D/g, '');
          const key = cleanPhone || `lead-${b.id}`;
          if (!seenPhones.has(key)) {
            seenPhones.add(key);
            uniqueLeads.push(b);
          }
        }

        // 6. Determine plan lead limit: Free 3, Basic 5, Starter 7, Pro 9
        const planName = (activeSub?.plan?.name || 'free').toLowerCase();
        let planLimit = 3;
        if (planName.includes('basic')) planLimit = 5;
        else if (planName.includes('starter')) planLimit = 7;
        else if (planName.includes('pro')) planLimit = 9;
        else if (activeSub?.plan?.leadLimit) planLimit = activeSub.plan.leadLimit;

        // 7. Exclusive lead allocation: 1 Lead = 1 Shop
        // If a lead is assigned to one shop, NO OTHER SHOP can see it
        const shopKey = shopProfile.id ? `shop-${shopProfile.id}` : (user.email ? user.email.toLowerCase() : 'shop-default');
        const allocations = await readAllocations();

        // Collect lead IDs already allocated to ANY OTHER shop
        const otherAllocatedIds = new Set<number>();
        for (const [key, ids] of Object.entries(allocations)) {
          if (key !== shopKey && Array.isArray(ids)) {
            ids.forEach((id) => otherAllocatedIds.add(Number(id)));
          }
        }

        // Exclude all leads allocated to other shops
        const availableForMe = uniqueLeads.filter((b) => !otherAllocatedIds.has(Number(b.id)));

        // Current shop's existing allocated lead IDs (keep only matching valid ones)
        const availableIdSet = new Set(availableForMe.map((b) => Number(b.id)));
        const rawMyAllocated = Array.isArray(allocations[shopKey]) ? allocations[shopKey] : [];
        const myAllocatedIds = new Set<number>(rawMyAllocated.map(Number).filter((id) => availableIdSet.has(id)));

        // If current allocation is less than planLimit, allocate fresh unassigned leads
        if (myAllocatedIds.size < planLimit) {
          const needed = planLimit - myAllocatedIds.size;
          const freshUnassigned = availableForMe.filter((b) => !myAllocatedIds.has(Number(b.id)));
          for (let i = 0; i < Math.min(needed, freshUnassigned.length); i++) {
            myAllocatedIds.add(Number(freshUnassigned[i].id));
          }
          allocations[shopKey] = Array.from(myAllocatedIds);
          await writeAllocations(allocations);
        }

        // Strict: Return ONLY leads belonging to this shop
        // - Allocated leads (unlocked on frontend up to planLimit)
        // - Remaining unassigned matching leads in this area/service (rendered locked/blurred for upgrade)
        // ZERO LEADS from other shops, and ZERO LEADS from outside this shop's service & location!
        const myAllocatedLeads = availableForMe.filter((b) => myAllocatedIds.has(Number(b.id)));
        const myUnallocatedLeads = availableForMe.filter((b) => !myAllocatedIds.has(Number(b.id)));
        const shopLeads = [...myAllocatedLeads, ...myUnallocatedLeads];

        const formattedLeads = shopLeads.map((b) => formatBooking(b, [shopProfile]));

        const msRemaining = activeSub ? new Date(activeSub.endDate).getTime() - Date.now() : 0;
        const daysRemaining = activeSub ? Math.max(1, Math.ceil(msRemaining / (24 * 60 * 60 * 1000))) : 30;

        return {
          isApproved: true,
          hasActiveSubscription: true,
          status: 'APPROVED',
          shopName: shopProfile.shopName,
          subscription: {
            planName: activeSub.plan?.name || 'Free',
            price: activeSub.plan?.priceInRupees || 0,
            daysRemaining,
            expiresOn: activeSub.endDate || null,
            maxAreas: activeSub?.plan?.maxAreas || 3,
            leadLimit: planLimit,
          },
          serviceAreas,
          repairServices,
          count: formattedLeads.length,
          leads: formattedLeads,
        };
    }
}
