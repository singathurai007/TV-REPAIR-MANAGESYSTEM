
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Patch,
  Put,
  Query,
  Req,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtService } from '@nestjs/jwt';
import { ApiTags, ApiBody, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard.js';
import { BookingsService } from './bookings.service.js';

@ApiTags('Bookings')
@Controller('bookings')
export class BookingsController {
  constructor(
    private readonly bookingsService: BookingsService,
    private readonly jwtService: JwtService,
  ) {}

  private async resolveUserCriteria(req: Request, fallbackEmail?: string): Promise<{ userId?: number; email?: string }> {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        const payload = await this.jwtService.verifyAsync(token);
        if (payload?.sub) {
          return { userId: Number(payload.sub), email: payload?.email };
        }
        if (payload?.email) {
          return { email: payload.email };
        }
      } catch {
        // Token invalid or expired, fallback to query email below
      }
    }
    if (fallbackEmail && fallbackEmail.trim()) {
      return { email: fallbackEmail.trim() };
    }
    return {};
  }

  @Post()
  @ApiOperation({ summary: 'Create a new TV repair booking' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'Karthik' },
        phone: { type: 'string', example: '9876543210' },
        brand: { type: 'string', example: 'Samsung' },
        area: { type: 'string', example: 'Gandhipuram' },
        serviceType: { type: 'string', example: 'LED TV Repair' },
        issue: { type: 'string', example: 'Display not turning on' },
      },
      required: ['name', 'phone', 'brand', 'area', 'serviceType'],
    },
  })
  async createBooking(@Body() body: any) {
    console.log("👉 1. Controller-க்கு கோரிக்கை வந்துவிட்டது!", body.name);
    const name = (body.name || body.fullName || '').trim();
    const phone = (body.phone || body.mobile || body.contact || '').trim();
    const brand = (body.brand || body.tvBrand || '').trim();
    const area = (body.area || body.location || '').trim();
    const serviceType = (body.serviceType || body.service || body.serviceName || 'TV Repair').trim();
    const issue = (body.issue || body.problem || body.description || '').trim() || null;

    if (!name || !phone || !brand || !area) {
      throw new BadRequestException(
        'Please fill all required booking fields: name, phone, brand, and area',
      );
    }

    return this.bookingsService.createBooking({
      name,
      phone,
      brand,
      area,
      serviceType,
      issue,
    });
  }

  @Get('my-leads')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Shop Owner: Get customer leads filtered by shop location after admin approval' })
  @ApiQuery({ name: 'email', required: false, description: 'Optional fallback email if not using Bearer token' })
  async getMyLeads(
    @Req() req: Request,
    @Query('email') email?: string,
  ) {
    const criteria = await this.resolveUserCriteria(req, email);
    if (!criteria.userId && !criteria.email) {
      return {
        isApproved: false,
        status: 'UNAUTHORIZED',
        message: 'Please log in with your shop account to view leads.',
        serviceAreas: [],
        count: 0,
        leads: [],
      };
    }
    return this.bookingsService.getShopOwnerLeads(criteria);
  }

  @Get()
  @ApiOperation({ summary: 'Get all bookings (or filtered by area or shop owner email)' })
  @ApiQuery({ name: 'area', required: false, description: 'Filter bookings by area' })
  @ApiQuery({ name: 'email', required: false, description: 'Shop owner email to get their approved location leads' })
  async getAllBookings(
    @Req() req: Request,
    @Query('area') area?: string,
    @Query('email') email?: string,
  ) {
    // If shop owner email or token is explicitly passed to filter for that shop
    if (email && email.trim()) {
      return this.bookingsService.getShopOwnerLeads({ email: email.trim() });
    }
    const criteria = await this.resolveUserCriteria(req);
    if (criteria.userId || criteria.email) {
      return this.bookingsService.getShopOwnerLeads(criteria);
    }

    return this.bookingsService.getAllBookings(area);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single booking by ID' })
  findOne(@Param('id') id: string) {
    return this.bookingsService.findOne(Number(id));
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update status of a customer lead/booking' })
  async updateStatusPatch(
    @Param('id') id: string,
    @Body() body: { status: string },
  ) {
    if (!body?.status) {
      throw new BadRequestException('Status is required');
    }
    return this.bookingsService.updateLeadStatus(Number(id), body.status);
  }

  @Put(':id/status')
  @ApiOperation({ summary: 'Update status of a customer lead/booking' })
  async updateStatusPut(
    @Param('id') id: string,
    @Body() body: { status: string },
  ) {
    if (!body?.status) {
      throw new BadRequestException('Status is required');
    }
    return this.bookingsService.updateLeadStatus(Number(id), body.status);
  }

  @Post(':id/status')
  @ApiOperation({ summary: 'Update status of a customer lead/booking' })
  async updateStatusPost(
    @Param('id') id: string,
    @Body() body: { status: string },
  ) {
    if (!body?.status) {
      throw new BadRequestException('Status is required');
    }
    return this.bookingsService.updateLeadStatus(Number(id), body.status);
  }
}
