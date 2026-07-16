import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Customer, EcommerceEvent, FeatureSnapshot } from "../../database/entities";
import { FeaturesService } from "./features.service";

@Module({ imports: [TypeOrmModule.forFeature([Customer, EcommerceEvent, FeatureSnapshot])], providers: [FeaturesService], exports: [FeaturesService] })
export class FeaturesModule {}
