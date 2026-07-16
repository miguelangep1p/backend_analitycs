import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from "@nestjs/swagger";
import { Customer } from "../../database/entities";
import { FeaturesService } from "../features/features.service";
import { CustomerEventsQueryDto, CustomersQueryDto } from "./customers.dto";
import { CustomersService } from "./customers.service";

@ApiTags("Customers")
@Controller("customers")
export class CustomersController {
  constructor(private readonly service: CustomersService, private readonly features: FeaturesService) {}

  @Get()
  @ApiOperation({ summary: "Listar y buscar clientes" })
  list(@Query() query: CustomersQueryDto) { return this.service.list(query); }

  @Get(":externalUserId")
  @ApiOperation({ summary: "Consultar detalle de cliente" })
  @ApiParam({ name: "externalUserId", example: "123" })
  @ApiResponse({ status: 200, type: Customer })
  get(@Param("externalUserId") id: string) { return this.service.get(id); }

  @Get(":externalUserId/events")
  @ApiOperation({ summary: "Consultar eventos del cliente" })
  events(@Param("externalUserId") id: string, @Query() query: CustomerEventsQueryDto) { return this.service.getEvents(id, query); }

  @Get(":externalUserId/features")
  @ApiOperation({ summary: "Consultar variables calculadas del cliente" })
  featuresHistory(@Param("externalUserId") id: string) { return this.features.history(id); }
}
