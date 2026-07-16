import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { DashboardService } from "./dashboard.service";

@ApiTags("Dashboard")
@Controller("dashboard")
export class DashboardController {
  constructor(private readonly service: DashboardService) {}
  @Get("summary") @ApiOperation({ summary: "Indicadores principales" }) summary() { return this.service.summary(); }
  @Get("prediction-distribution") @ApiOperation({ summary: "Distribucion de probabilidades" }) distribution() { return this.service.distribution(); }
  @Get("recent-predictions") @ApiOperation({ summary: "Predicciones recientes" }) recent() { return this.service.recent(); }
}
