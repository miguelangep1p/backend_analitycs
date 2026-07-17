import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { Request } from "express";
import { IS_PUBLIC_KEY } from "../../common/decorators/public.decorator";

type AuthenticatedRequest = Request & {
  user?: { sub: string; username: string; iat?: number; exp?: number };
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request);
    try {
      request.user = await this.jwt.verifyAsync<NonNullable<AuthenticatedRequest["user"]>>(token);
      return true;
    } catch {
      throw new UnauthorizedException({ code: "INVALID_TOKEN", message: "El token JWT no es valido o expiro." });
    }
  }

  private extractBearerToken(request: Request): string {
    const [scheme, token] = request.headers.authorization?.split(" ") ?? [];
    if (scheme !== "Bearer" || !token) {
      throw new UnauthorizedException({ code: "AUTH_REQUIRED", message: "Debes iniciar sesion para acceder a este recurso." });
    }
    return token;
  }
}
