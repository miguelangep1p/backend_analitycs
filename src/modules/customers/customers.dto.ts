import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsOptional, IsString } from "class-validator";
import { PaginationQueryDto } from "../../common/dto/pagination.dto";
import { EventType } from "../../database/entities";

export class CustomersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: "Coincidencia por user_id" })
  @IsString()
  @IsOptional()
  search?: string;
}

export class CustomerEventsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: EventType })
  @IsEnum(EventType)
  @IsOptional()
  eventType?: EventType;
}
