import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { EcommerceEvent, ImportErrorRecord, ImportJob } from "../../database/entities";
import { DataQualityController } from "./data-quality.controller";
import { DataQualityService } from "./data-quality.service";

@Module({ imports: [TypeOrmModule.forFeature([ImportJob, ImportErrorRecord, EcommerceEvent])], controllers: [DataQualityController], providers: [DataQualityService] })
export class DataQualityModule {}
