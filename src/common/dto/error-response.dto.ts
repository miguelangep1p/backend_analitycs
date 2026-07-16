import { ApiProperty } from "@nestjs/swagger";

export class ErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode: number;
  @ApiProperty({ example: "VALIDATION_ERROR" })
  code: string;
  @ApiProperty({ example: "La informacion enviada no es valida." })
  message: string;
  @ApiProperty({ type: [Object] })
  details: unknown;
  @ApiProperty({ format: "date-time" })
  timestamp: string;
  @ApiProperty({ example: "/api/predictions/customer/123" })
  path: string;
}
