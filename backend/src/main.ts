import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';


async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Allow requests with no origin (like mobile apps, curl, or file:// where origin is 'null' or undefined)
      if (!origin || origin === 'null') {
        return callback(null, true);
      }
      // Allow any localhost origin (3001, 8080, 5500, etc.)
      if (
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:') ||
        origin.startsWith('https://localhost:') ||
        origin.startsWith('https://127.0.0.1:')
      ) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  });

  const config = new DocumentBuilder()
    .setTitle('TV Repair & Lead Gen API')
    .setDescription(
      'Complete Backend API for TV Repair Lead Generation, Shop Onboarding, Role-Based Access Control, Razorpay Payments, and Subscriptions',
    )
    .setVersion('2.0')
    .addBearerAuth()
    .addTag('Auth', 'User Authentication, OTP Verification, and Google OAuth')
    .addTag('Bookings', 'Customer Repair Leads and Geo-matched Bookings')
    .addTag('ShopProfile', 'Mechanic Profiles and Admin Verification')
    .addTag('Payments', 'Razorpay Order Creation, Verification, and Webhooks')
    .addTag('Subscriptions', 'Shop Owner Subscription Plans and Paywall Status')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);



  await app.listen(process.env.PORT ?? 3000);

  console.log('TV Repair API is running on port 3000');
  console.log('Swagger UI: http://localhost:3000/api');
}

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

bootstrap();
