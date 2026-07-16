import { Controller, Get, Param, ParseUUIDPipe } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { DataQualityService } from "./data-quality.service";

@ApiTags("Data Quality")
@Controller("data-quality")
export class DataQualityController {
  constructor(private readonly service: DataQualityService) {}
  @Get("summary") @ApiOperation({ summary: "Resumen global de calidad" }) summary() { return this.service.summary(); }
  @Get("imports/:importId") @ApiOperation({ summary: "Calidad de una importacion" }) byImport(@Param("importId", ParseUUIDPipe) id: string) { return this.service.importSummary(id); }
  @Get("session-conflicts") @ApiOperation({ summary: "Sesiones asociadas a multiples clientes" }) conflicts() { return this.service.sessionConflicts(); }
}
