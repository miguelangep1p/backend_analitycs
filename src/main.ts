import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { GlobalExceptionFilter } from "./common/filters/http-exception.filter";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const frontendPort = process.env.FRONTEND_PORT ?? "3000";
  app.use(helmet());
  app.enableCors({
    origin: [`http://localhost:${frontendPort}`, `http://127.0.0.1:${frontendPort}`],
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false,
  });
  app.setGlobalPrefix("api", { exclude: ["api/docs", "api/docs-json"] });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new GlobalExceptionFilter());

  const config = new DocumentBuilder()
    .setTitle("Sistema Predictivo de Compras API")
    .setDescription("API para importación de eventos, calidad de datos, variables predictivas, modelos y predicciones de compra.")
    .setVersion("1.0.0")
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api/docs", app, document, { jsonDocumentUrl: "api/docs-json" });

  await app.listen(Number(process.env.BACKEND_PORT ?? 3001), "0.0.0.0");
}

void bootstrap();
