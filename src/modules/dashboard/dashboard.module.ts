import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Customer, EcommerceEvent, ImportJob, ModelVersion, Prediction } from "../../database/entities";
import { DashboardController } from "./dashboard.controller";
import { DashboardService } from "./dashboard.service";

@Module({ imports: [TypeOrmModule.forFeature([Customer, EcommerceEvent, ImportJob, Prediction, ModelVersion])], controllers: [DashboardController], providers: [DashboardService] })
export class DashboardModule {}
