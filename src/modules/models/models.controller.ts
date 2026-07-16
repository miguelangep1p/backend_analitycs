import { Controller, Get, Post } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { ModelVersion } from "../../database/entities";
import { ModelsService } from "./models.service";

@ApiTags("Models")
@Controller("models")
export class ModelsController {
  constructor(private readonly service: ModelsService) {}

  @Get()
  @ApiOperation({ summary: "Listar modelos reales cargados en FastAPI" })
  @ApiResponse({ status: 200, type: [ModelVersion] })
  list() { return this.service.list(); }

  @Post("reload")
  @ApiOperation({ summary: "Recargar artefactos desde FastAPI" })
  reload() { return this.service.reload(); }
}
