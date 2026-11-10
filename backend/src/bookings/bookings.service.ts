import { Injectable } from '@nestjs/common';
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
    async getAllBookings() {
        return this.prisma.booking.findMany({
            orderBy: { createdAt: 'desc' },
        });
    }
}

