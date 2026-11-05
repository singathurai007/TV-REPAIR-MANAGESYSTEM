
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBody, ApiOperation } from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard.js';
import { BookingsService } from './bookings.service.js';

@ApiTags('Bookings')
@Controller('bookings')
export class BookingsController {
  constructor(
    private readonly bookingsService: BookingsService,
  ) {}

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
