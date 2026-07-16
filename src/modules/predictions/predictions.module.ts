import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Prediction } from "../../database/entities";
import { CustomersModule } from "../customers/customers.module";
import { FastApiClientModule } from "../fastapi-client/fastapi-client.module";
import { FeaturesModule } from "../features/features.module";
import { ModelsModule } from "../models/models.module";
import { PredictionsController } from "./predictions.controller";
import { PredictionsService } from "./predictions.service";

@Module({
  imports: [TypeOrmModule.forFeature([Prediction]), CustomersModule, FeaturesModule, ModelsModule, FastApiClientModule],
  controllers: [PredictionsController], providers: [PredictionsService], exports: [PredictionsService],
})
export class PredictionsModule {}
