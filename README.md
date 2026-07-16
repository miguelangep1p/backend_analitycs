# Backend NestJS

API principal modular con TypeORM, PostgreSQL, DTO validados y Swagger generado desde controladores reales.

Módulos: Customers, Events, Imports, DataQuality, Features, Models, Predictions, Dashboard, FastApiClient y Health. La migración `1721174400000-InitialSchema` crea las siete tablas, restricciones, relaciones e índices.

Comandos: `npm run migration:run`, `npm run start:dev`, `npm test`, `npm run lint` y `npm run build`. Swagger: `/api/docs`; JSON OpenAPI: `/api/docs-json`.

FastAPI se resuelve internamente como `http://localhost:8000` en desarrollo y `http://fastapi:8000` en producción Docker. Un fallo remoto se convierte en un error controlado y nunca en una predicción alternativa.
