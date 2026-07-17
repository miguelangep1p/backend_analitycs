import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { AuthResponseDto } from "./auth.dto";

@Injectable()
export class AuthService {
  constructor(private readonly config: ConfigService, private readonly jwt: JwtService) {}

  async login(username: string, password: string): Promise<AuthResponseDto> {
    const configuredUsername = this.config.get<string>("AUTH_USERNAME") ?? "admin";
    const configuredPassword = this.config.get<string>("AUTH_PASSWORD") ?? "admin123";
    if (username !== configuredUsername || password !== configuredPassword) {
      throw new UnauthorizedException({ code: "INVALID_CREDENTIALS", message: "Credenciales invalidas." });
    }

    const expiresIn = Number(this.config.get<string>("AUTH_TOKEN_TTL_SECONDS") ?? "43200");
    const accessToken = await this.jwt.signAsync({ sub: username, username });
    return { accessToken, tokenType: "Bearer", expiresIn, username };
  }
}
