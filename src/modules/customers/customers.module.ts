import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Customer, EcommerceEvent } from "../../database/entities";
import { FeaturesModule } from "../features/features.module";
import { CustomersController } from "./customers.controller";
import { CustomersService } from "./customers.service";

@Module({ imports: [TypeOrmModule.forFeature([Customer, EcommerceEvent]), FeaturesModule], controllers: [CustomersController], providers: [CustomersService], exports: [CustomersService] })
export class CustomersModule {}
