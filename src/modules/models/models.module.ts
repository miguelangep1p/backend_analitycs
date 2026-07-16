import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ModelVersion } from "../../database/entities";
import { FastApiClientModule } from "../fastapi-client/fastapi-client.module";
import { ModelsController } from "./models.controller";
import { ModelsService } from "./models.service";

@Module({ imports: [TypeOrmModule.forFeature([ModelVersion]), FastApiClientModule], controllers: [ModelsController], providers: [ModelsService], exports: [ModelsService] })
export class ModelsModule {}
