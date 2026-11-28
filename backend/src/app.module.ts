import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { BookingsModule } from './bookings/bookings.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ShopProfileModule } from './shop-profile/shop-profile.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { SubscriptionsModule } from './subscriptions/subscriptions.module.js';
import { TenantUsersModule } from './tenant-users/tenant-users.module.js';
import { ShopStatusesModule } from './shop-statuses/shop-statuses.module.js';

@Module({
  imports: [
    BookingsModule,
    AuthModule,
    ShopProfileModule,
    PaymentsModule,
    SubscriptionsModule,
    TenantUsersModule,
    ShopStatusesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
