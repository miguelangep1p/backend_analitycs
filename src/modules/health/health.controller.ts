import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { Public } from "../../common/decorators/public.decorator";
import { DataSource } from "typeorm";
import { FastApiClientService } from "../fastapi-client/fastapi-client.service";

@ApiTags("Health")
@Public()
@Controller("health")
export class HealthController {
  constructor(private readonly dataSource: DataSource, private readonly fastApi: FastApiClientService) {}

  @Get()
  @ApiOperation({ summary: "Estado del backend y PostgreSQL" })
  @ApiResponse({ status: 200 })
  async health() {
    await this.dataSource.query("SELECT 1");
    return { status: "ok", database: "available", timestamp: new Date().toISOString() };
  }

  @Get("fastapi")
  @ApiOperation({ summary: "Estado del servicio FastAPI" })
  async fastapi() {
    return this.fastApi.ready();
  }
}
