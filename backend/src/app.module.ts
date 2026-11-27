import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { CartModule } from './cart/cart.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthController } from './health.controller.js';
import { OrdersModule } from './orders/orders.module.js';

@Module({
  imports: [DatabaseModule, AuthModule, OrdersModule, CartModule],
  controllers: [HealthController],
})
export class AppModule {}
