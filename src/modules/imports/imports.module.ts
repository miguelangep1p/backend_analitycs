import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Customer, EcommerceEvent, ImportErrorRecord, ImportJob } from "../../database/entities";
import { ImportsController } from "./imports.controller";
import { ImportsService } from "./imports.service";

@Module({ imports: [TypeOrmModule.forFeature([ImportJob, ImportErrorRecord, EcommerceEvent, Customer])], controllers: [ImportsController], providers: [ImportsService] })
export class ImportsModule {}
