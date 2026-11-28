import { Module } from '@nestjs/common';
import { ShopStatusesController } from './shop-statuses.controller.js';
import { ShopStatusesService } from './shop-statuses.service.js';

@Module({
  controllers: [ShopStatusesController],
  providers: [ShopStatusesService],
  exports: [ShopStatusesService],
})
export class ShopStatusesModule {}
