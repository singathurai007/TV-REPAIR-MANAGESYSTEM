import { Module } from '@nestjs/common';
import { TenantUsersService } from './tenant-users.service.js';
import { TenantUsersController } from './tenant-users.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [TenantUsersController],
  providers: [TenantUsersService],
  exports: [TenantUsersService],
})
export class TenantUsersModule {}
