import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { BookingsModule } from './bookings/bookings.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ShopProfileModule } from './shop-profile/shop-profile.module.js';

@Module({
  imports: [BookingsModule, AuthModule, ShopProfileModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}