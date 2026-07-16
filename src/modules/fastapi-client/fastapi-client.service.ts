import { HttpService } from "@nestjs/axios";
import { BadGatewayException, Injectable, ServiceUnavailableException } from "@nestjs/common";
import { AxiosError } from "axios";
import { firstValueFrom } from "rxjs";
import { FastApiPredictionResponse, ModelMetadataResponse, PredictionFeatures } from "./fastapi-client.types";

const FASTAPI_BASE_URL = process.env.NODE_ENV === "production" ? "http://fastapi:8000" : "http://localhost:8000";

@Injectable()
export class FastApiClientService {
  constructor(private readonly http: HttpService) {}

  async health(): Promise<Record<string, unknown>> {
    return this.request("GET", "/health");
  }

  async ready(): Promise<Record<string, unknown>> {
    return this.request("GET", "/ready");
  }

  async getModels(): Promise<ModelMetadataResponse[]> {
    return this.request("GET", "/api/v1/models");
  }

  async reloadModels(): Promise<ModelMetadataResponse[]> {
    return this.request("POST", "/api/v1/models/reload");
  }

  async predict(modelKey: string, features: PredictionFeatures): Promise<FastApiPredictionResponse> {
    return this.request("POST", "/api/v1/predictions", { model_key: modelKey, features });
  }

  async predictBatch(items: Array<{ model_key: string; features: PredictionFeatures }>): Promise<FastApiPredictionResponse[]> {
    const response = await this.request<{ predictions: FastApiPredictionResponse[] }>("POST", "/api/v1/predictions/batch", { predictions: items });
    return response.predictions;
  }

  private async request<T = Record<string, unknown>>(method: "GET" | "POST", path: string, data?: unknown): Promise<T> {
    try {
      const response = await firstValueFrom(this.http.request<T>({ method, url: `${FASTAPI_BASE_URL}${path}`, data }));
      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError<{ code?: string; message?: string; details?: unknown }>;
      if (!axiosError.response) {
        throw new ServiceUnavailableException({ code: "FASTAPI_UNAVAILABLE", message: "El servicio de inferencia no esta disponible." });
      }
      const status = axiosError.response.status;
      const remote = axiosError.response.data;
      if (status === 404 || status === 503) {
        throw new ServiceUnavailableException({ code: remote?.code ?? "MODEL_NOT_LOADED", message: remote?.message ?? "El modelo no esta disponible.", details: remote?.details });
      }
      throw new BadGatewayException({ code: "INVALID_FASTAPI_RESPONSE", message: "FastAPI devolvio una respuesta invalida.", details: remote });
    }
  }
}
