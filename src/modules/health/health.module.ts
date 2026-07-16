import { Module } from "@nestjs/common";
import { FastApiClientModule } from "../fastapi-client/fastapi-client.module";
import { HealthController } from "./health.controller";

@Module({ imports: [FastApiClientModule], controllers: [HealthController] })
export class HealthModule {}
