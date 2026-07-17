import { ApiProperty } from "@nestjs/swagger";
import { IsString, MinLength } from "class-validator";

export class LoginDto {
  @ApiProperty({ example: "admin" })
  @IsString()
  @MinLength(1)
  username: string;

  @ApiProperty({ example: "admin123" })
  @IsString()
  @MinLength(1)
  password: string;
}

export class AuthResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty({ example: "Bearer" })
  tokenType: string;

  @ApiProperty({ example: 43200 })
  expiresIn: number;

  @ApiProperty({ example: "admin" })
  username: string;
}
