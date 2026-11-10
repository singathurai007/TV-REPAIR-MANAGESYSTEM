import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ShopProfileService } from './shop-profile.service.js';
import { ShopProfileController } from './shop-profile.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard.js';

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
      signOptions: { expiresIn: '1h' },
    }),
  ],
  controllers: [ShopProfileController],
  providers: [ShopProfileService, JwtAuthGuard],
  exports: [ShopProfileService],
})
export class ShopProfileModule {}
