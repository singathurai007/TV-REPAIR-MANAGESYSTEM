import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Body,
  Query,
  Param,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiBody } from '@nestjs/swagger';
import type { Request } from 'express';
import { ShopStatusesService } from './shop-statuses.service.js';

@ApiTags('Shop Statuses')
@Controller('shop-statuses')
export class ShopStatusesController {
  constructor(private readonly shopStatusesService: ShopStatusesService) {}

  @Get()
  @ApiOperation({ summary: 'Get ordered statuses for a shop with usage counts' })
  @ApiQuery({ name: 'email', required: false, description: 'Shop owner or staff email' })
  async getStatuses(
    @Query('email') email?: string,
    @Query('shopOwnerEmail') shopOwnerEmail?: string,
  ) {
    const targetEmail = (email || shopOwnerEmail || '').trim();
    return this.shopStatusesService.getStatuses(targetEmail);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new status and place at specified rank' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'suresh.tvrepair@gmail.com' },
        name: { type: 'string', example: 'Quote sent' },
        rank: { type: 'number', example: 1 },
      },
      required: ['name'],
    },
  })
  async addStatus(
    @Body()
    body: {
      email?: string;
      shopOwnerEmail?: string;
      name: string;
      rank?: number;
    },
  ) {
    const targetEmail = (body.email || body.shopOwnerEmail || '').trim();
    return this.shopStatusesService.addStatus(targetEmail, body.name, body.rank);
  }

  @Patch('rank')
  @ApiOperation({ summary: 'Change the rank of a status' })
  async moveStatusPatch(
    @Body()
    body: {
      email?: string;
      shopOwnerEmail?: string;
      name: string;
      rank: number;
    },
  ) {
    const targetEmail = (body.email || body.shopOwnerEmail || '').trim();
    return this.shopStatusesService.moveStatus(targetEmail, body.name, Number(body.rank));
  }

  @Put('rank')
  @ApiOperation({ summary: 'Change the rank of a status' })
  async moveStatusPut(
    @Body()
    body: {
      email?: string;
      shopOwnerEmail?: string;
      name: string;
      rank: number;
    },
  ) {
    const targetEmail = (body.email || body.shopOwnerEmail || '').trim();
    return this.shopStatusesService.moveStatus(targetEmail, body.name, Number(body.rank));
  }

  @Delete(':name')
  @ApiOperation({ summary: 'Delete a status if not used by any lead' })
  async removeStatus(
    @Param('name') name: string,
    @Query('email') email?: string,
    @Query('shopOwnerEmail') shopOwnerEmail?: string,
  ) {
    const targetEmail = (email || shopOwnerEmail || '').trim();
    return this.shopStatusesService.removeStatus(targetEmail, name);
  }

  @Delete()
  @ApiOperation({ summary: 'Delete a status via query parameter' })
  async removeStatusQuery(
    @Query('name') name: string,
    @Query('email') email?: string,
    @Query('shopOwnerEmail') shopOwnerEmail?: string,
  ) {
    const targetEmail = (email || shopOwnerEmail || '').trim();
    return this.shopStatusesService.removeStatus(targetEmail, name);
  }
}
