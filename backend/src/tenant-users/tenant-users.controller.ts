import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Query,
  Param,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { TenantUsersService } from './tenant-users.service.js';

@ApiTags('Tenant Users')
@Controller('tenant-users')
export class TenantUsersController {
  constructor(private readonly tenantUsersService: TenantUsersService) {}

  @Get()
  @ApiOperation({ summary: 'Get staff users for a shop owner with quota limit' })
  async getStaffUsers(@Query('shopOwnerEmail') shopOwnerEmail: string) {
    return this.tenantUsersService.getStaffUsers(shopOwnerEmail);
  }

  @Post()
  @ApiOperation({ summary: 'Add a staff user under a shop owner (Paid plans only, enforced up to admin limit)' })
  async addStaffUser(
    @Body()
    body: {
      shopOwnerEmail: string;
      name: string;
      email: string;
      phone: string;
      password?: string;
    },
  ) {
    return this.tenantUsersService.addStaffUser(body.shopOwnerEmail, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a staff user from a shop' })
  async deleteStaffUser(
    @Param('id') id: string,
    @Query('shopOwnerEmail') shopOwnerEmail: string,
  ) {
    return this.tenantUsersService.deleteStaffUser(shopOwnerEmail, id);
  }
}
