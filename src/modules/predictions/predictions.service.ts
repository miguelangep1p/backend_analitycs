import { BadGatewayException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { paginate } from "../../common/dto/pagination.dto";
import { Prediction } from "../../database/entities";
import { CustomersService } from "../customers/customers.service";
import { FastApiClientService } from "../fastapi-client/fastapi-client.service";
import { FastApiPredictionResponse } from "../fastapi-client/fastapi-client.types";
import { FeaturesService } from "../features/features.service";
import { ModelsService } from "../models/models.service";
import { BatchPredictionDto, CreatePredictionDto, PredictionsQueryDto } from "./predictions.dto";

@Injectable()
export class PredictionsService {
  constructor(
    @InjectRepository(Prediction) private readonly predictions: Repository<Prediction>,
    private readonly customers: CustomersService,
    private readonly features: FeaturesService,
    private readonly models: ModelsService,
    private readonly fastApi: FastApiClientService,
  ) {}

  async create(externalUserId: string, dto: CreatePredictionDto): Promise<Prediction> {
    const customer = await this.customers.get(externalUserId);
    const model = await this.models.requireAvailable(dto.modelKey);
    const cutoff = new Date(dto.cutoffDate);
    return this.createResolved(customer.id, externalUserId, cutoff, model);
  }

  async createWithActiveModel(externalUserId: string, cutoff: Date): Promise<Prediction> {
    const customer = await this.customers.get(externalUserId);
    const model = await this.models.requireActive();
    return this.createResolved(customer.id, externalUserId, cutoff, model);
  }

  async createBatchWithActiveModel(customerIds: string[], cutoff: Date) {
    const model = await this.models.requireActive();
    const uniqueCustomerIds = [...new Set(customerIds)];
    const data: Prediction[] = [];
    for (const externalUserId of uniqueCustomerIds) {
      const customer = await this.customers.get(externalUserId);
      data.push(await this.createResolved(customer.id, externalUserId, cutoff, model));
    }
    return { data, total: data.length };
  }

  async createBatch(dto: BatchPredictionDto) {
    const data: Prediction[] = [];
    for (const externalUserId of dto.customerIds) data.push(await this.create(externalUserId, dto));
    return { data, total: data.length };
  }

  async list(query: PredictionsQueryDto) {
    const builder = this.predictions.createQueryBuilder("prediction").leftJoinAndSelect("prediction.customer", "customer").leftJoinAndSelect("prediction.modelVersion", "model");
    if (query.customerId) builder.andWhere("customer.external_user_id = :customerId", { customerId: query.customerId });
    if (query.predictedClass !== undefined) builder.andWhere("prediction.predicted_class = :predictedClass", { predictedClass: query.predictedClass });
    if (query.cutoffFrom) builder.andWhere("prediction.cutoff_date >= :cutoffFrom", { cutoffFrom: new Date(query.cutoffFrom) });
    if (query.cutoffTo) builder.andWhere("prediction.cutoff_date <= :cutoffTo", { cutoffTo: new Date(query.cutoffTo) });
    if (query.modelKey) builder.andWhere("model.model_key = :modelKey", { modelKey: query.modelKey });
    builder.orderBy("prediction.createdAt", query.order).skip((query.page - 1) * query.limit).take(query.limit);
    const [data, total] = await builder.getManyAndCount();
    return paginate(data, total, query);
  }

  async get(id: string): Promise<Prediction> {
    const prediction = await this.predictions.findOne({ where: { id }, relations: { customer: true, modelVersion: true, featureSnapshot: true } });
    if (!prediction) throw new NotFoundException({ code: "PREDICTION_NOT_FOUND", message: "La prediccion no existe." });
    return prediction;
  }

  async latest(externalUserId: string): Promise<Prediction> {
    const customer = await this.customers.get(externalUserId);
    const prediction = await this.predictions.findOne({ where: { customerId: customer.id }, order: { createdAt: "DESC" }, relations: { modelVersion: true, featureSnapshot: true } });
    if (!prediction) throw new NotFoundException({ code: "PREDICTION_NOT_FOUND", message: "El cliente no tiene predicciones." });
    return prediction;
  }

  private async createResolved(
    customerId: string,
    externalUserId: string,
    cutoff: Date,
    model: Awaited<ReturnType<ModelsService["requireAvailable"]>>,
  ): Promise<Prediction> {
    const calculated = await this.features.calculate(externalUserId, cutoff, model.metadata.no_purchase_recency_value, model.metadata.no_cart_recency_value);
    const response = await this.fastApi.predict(model.entity.modelKey, calculated.features);
    this.validateResponse(response, model.entity.modelKey);
    const existing = await this.predictions.findOne({ where: { customerId, modelVersionId: model.entity.id, cutoffDate: cutoff } });
    return this.predictions.save(this.predictions.create({
      ...existing,
      customerId,
      featureSnapshotId: calculated.snapshot.id,
      modelVersionId: model.entity.id,
      cutoffDate: cutoff,
      probability: String(response.probability),
      predictedClass: response.predicted_class,
      threshold: String(response.threshold),
      inputFeatures: { ...calculated.features },
      modelResponse: response as unknown as Record<string, unknown>,
    }));
  }

  private validateResponse(response: FastApiPredictionResponse, expectedModelKey: string): void {
    const valid = response.model_key === expectedModelKey && Number.isFinite(response.probability) && response.probability >= 0 && response.probability <= 1
      && Number.isFinite(response.threshold) && response.threshold >= 0 && response.threshold <= 1 && [0, 1].includes(response.predicted_class);
    if (!valid) throw new BadGatewayException({ code: "INVALID_FASTAPI_RESPONSE", message: "FastAPI devolvio una prediccion invalida." });
  }
}
