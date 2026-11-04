
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard.js';
import { BookingsService } from './bookings.service.js';

@Controller('bookings')
export class BookingsController {
  constructor(
    private readonly bookingsService: BookingsService,
  ) {}

  @Post()
  async createBooking(@Body() body: any) {
    const {
      name,
      phone,
      brand,
      area,
      serviceType,
      issue,
    } = body;

    if (!name || !phone || !brand || !area || !serviceType) {
      throw new BadRequestException(
        'Please fill all required booking fields',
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

  @Get()
  async getAllBookings() {
    return this.bookingsService.getAllBookings();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.bookingsService.findOne(Number(id));
  }
}
