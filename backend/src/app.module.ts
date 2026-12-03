import { Module } from '@nestjs/common';
import { AccountModule } from './account/account.module.js';
import { AdminModule } from './admin/admin.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CartModule } from './cart/cart.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthController } from './health.controller.js';
import { OrdersModule } from './orders/orders.module.js';
import { OwnerModule } from './owner/owner.module.js';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    OrdersModule,
    CartModule,
    CatalogModule,
    AccountModule,
    AdminModule,
    OwnerModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
