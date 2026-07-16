import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";
import { Request, Response } from "express";

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const request = host.switchToHttp().getRequest<Request>();
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const payload = exception instanceof HttpException ? exception.getResponse() : null;
    const objectPayload = typeof payload === "object" && payload !== null ? payload as Record<string, unknown> : {};
    const rawMessage = objectPayload.message ?? (typeof payload === "string" ? payload : "Error interno del servidor.");
    const details = Array.isArray(rawMessage) ? rawMessage : objectPayload.details ?? [];
    const message = Array.isArray(rawMessage) ? "La informacion enviada no es valida." : String(rawMessage);

    response.status(status).json({
      statusCode: status,
      code: String(objectPayload.code ?? (status === 400 ? "VALIDATION_ERROR" : `HTTP_${status}`)),
      message,
      details,
      timestamp: new Date().toISOString(),
      path: request.originalUrl,
    });
  }
}
