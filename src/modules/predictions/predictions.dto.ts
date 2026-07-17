import { Transform } from "class-transformer";
import { ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsInt, IsOptional, IsString, Matches, Max, Min } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { PaginationQueryDto } from "../../common/dto/pagination.dto";

export class CreatePredictionDto {
  @ApiProperty({ format: "date-time", example: "2026-07-16T00:00:00Z" })
  @IsDateString()
  cutoffDate: string;

  @ApiProperty({ example: "random_forest_v1" })
  @IsString()
  @Matches(/^[a-zA-Z0-9_-]+$/)
  modelKey: string;
}

export class BatchPredictionDto extends CreatePredictionDto {
  @ApiProperty({ type: [String], example: ["123", "456"] })
  @Transform(({ value }) => Array.isArray(value) ? value.map(String) : value)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @Matches(/^\d+$/, { each: true })
  customerIds: string[];
}

export class PredictionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  customerId?: string;

  @ApiPropertyOptional({ enum: [0, 1] })
  @Transform(({ value }) => value === undefined ? value : Number(value))
  @IsInt()
  @Min(0)
  @Max(1)
  @IsOptional()
  predictedClass?: number;

  @ApiPropertyOptional({ format: "date-time" })
  @IsDateString()
  @IsOptional()
  cutoffFrom?: string;

  @ApiPropertyOptional({ format: "date-time" })
  @IsDateString()
  @IsOptional()
  cutoffTo?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  modelKey?: string;
}
