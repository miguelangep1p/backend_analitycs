import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { dataSourceOptions } from "./database/data-source";
import { AuthModule } from "./modules/auth/auth.module";
import { CustomersModule } from "./modules/customers/customers.module";
import { DashboardModule } from "./modules/dashboard/dashboard.module";
import { DataQualityModule } from "./modules/data-quality/data-quality.module";
import { EventsModule } from "./modules/events/events.module";
import { FastApiClientModule } from "./modules/fastapi-client/fastapi-client.module";
import { FeaturesModule } from "./modules/features/features.module";
import { HealthModule } from "./modules/health/health.module";
import { ImportsModule } from "./modules/imports/imports.module";
import { ModelsModule } from "./modules/models/models.module";
import { PredictionsModule } from "./modules/predictions/predictions.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(dataSourceOptions),
    AuthModule,
    CustomersModule, DashboardModule, DataQualityModule, EventsModule, FastApiClientModule,
    FeaturesModule, HealthModule, ImportsModule, ModelsModule, PredictionsModule,
  ],
})
export class AppModule {}
