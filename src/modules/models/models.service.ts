import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ModelStatus, ModelVersion } from "../../database/entities";
import { FastApiClientService } from "../fastapi-client/fastapi-client.service";
import { ModelMetadataResponse } from "../fastapi-client/fastapi-client.types";

@Injectable()
export class ModelsService {
  constructor(@InjectRepository(ModelVersion) private readonly models: Repository<ModelVersion>, private readonly fastApi: FastApiClientService) {}

  async list(): Promise<ModelVersion[]> {
    const remote = await this.fastApi.getModels();
    return this.sync(remote);
  }

  async active(): Promise<ModelVersion | null> {
    const remote = await this.fastApi.getModels();
    const synced = await this.sync(remote);
    return synced.find((model) => model.status === ModelStatus.AVAILABLE) ?? null;
  }

  async reload(): Promise<ModelVersion[]> {
    const remote = await this.fastApi.reloadModels();
    return this.sync(remote);
  }

  async requireActive(): Promise<{ entity: ModelVersion; metadata: ModelMetadataResponse }> {
    const remote = await this.fastApi.getModels();
    await this.sync(remote);
    const metadata = remote[0];
    const entity = metadata ? await this.models.findOne({ where: { modelKey: metadata.model_key } }) : null;
    if (!metadata || !entity || entity.status !== ModelStatus.AVAILABLE) {
      throw new ServiceUnavailableException({ code: "MODEL_NOT_LOADED", message: "El modelo activo no se encuentra disponible." });
    }
    return { entity, metadata };
  }

  async requireAvailable(modelKey: string): Promise<{ entity: ModelVersion; metadata: ModelMetadataResponse }> {
    const remote = await this.fastApi.getModels();
    await this.sync(remote);
    const metadata = remote.find((model) => model.model_key === modelKey);
    const entity = await this.models.findOne({ where: { modelKey } });
    if (!metadata || !entity || entity.status !== ModelStatus.AVAILABLE) {
      throw new ServiceUnavailableException({ code: "MODEL_NOT_LOADED", message: "El modelo solicitado no se encuentra disponible.", details: { model_key: modelKey } });
    }
    return { entity, metadata };
  }

  private async sync(remote: ModelMetadataResponse[]): Promise<ModelVersion[]> {
    const availableKeys = new Set(remote.map((model) => model.model_key));
    await this.models.createQueryBuilder().update().set({ status: ModelStatus.UNAVAILABLE }).where("model_key NOT IN (:...keys)", { keys: availableKeys.size ? [...availableKeys] : ["__none__"] }).andWhere("status != :disabled", { disabled: ModelStatus.DISABLED }).execute();
    for (const metadata of remote) {
      const existing = await this.models.findOne({ where: { modelKey: metadata.model_key } });
      await this.models.save(this.models.create({
        ...existing,
        modelKey: metadata.model_key,
        modelName: metadata.model_name,
        algorithm: metadata.algorithm,
        version: metadata.version,
        threshold: String(metadata.threshold),
        featureOrder: metadata.feature_order,
        status: existing?.status === ModelStatus.DISABLED ? ModelStatus.DISABLED : ModelStatus.AVAILABLE,
        metadata: metadata as unknown as Record<string, unknown>,
      }));
    }
    return this.models.find({ order: { modelName: "ASC" } });
  }
}
