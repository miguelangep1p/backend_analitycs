import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from "@nestjs/swagger";
import { Prediction } from "../../database/entities";
import { BatchPredictionDto, CreatePredictionDto, PredictionsQueryDto } from "./predictions.dto";
import { PredictionsService } from "./predictions.service";

@ApiTags("Predictions")
@Controller("predictions")
export class PredictionsController {
  constructor(private readonly service: PredictionsService) {}

  @Post("customer/:externalUserId")
  @ApiOperation({ summary: "Calcular y almacenar una prediccion individual" })
  @ApiParam({ name: "externalUserId", example: "123" })
  @ApiResponse({ status: 201, type: Prediction })
  create(@Param("externalUserId") id: string, @Body() dto: CreatePredictionDto) { return this.service.create(id, dto); }

  @Post("batch")
  @ApiOperation({ summary: "Calcular predicciones para varios clientes" })
  batch(@Body() dto: BatchPredictionDto) { return this.service.createBatch(dto); }

  @Get("customer/:externalUserId/latest")
  @ApiOperation({ summary: "Ultima prediccion de un cliente" })
  latest(@Param("externalUserId") id: string) { return this.service.latest(id); }

  @Get()
  @ApiOperation({ summary: "Listar predicciones almacenadas" })
  list(@Query() query: PredictionsQueryDto) { return this.service.list(query); }

  @Get(":id")
  @ApiOperation({ summary: "Consultar una prediccion" })
  get(@Param("id", ParseUUIDPipe) id: string) { return this.service.get(id); }
}
