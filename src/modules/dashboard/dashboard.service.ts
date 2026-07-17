import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Customer, EcommerceEvent, EventType, ImportJob, ModelStatus, ModelVersion, Prediction } from "../../database/entities";

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Customer) private readonly customers: Repository<Customer>,
    @InjectRepository(EcommerceEvent) private readonly events: Repository<EcommerceEvent>,
    @InjectRepository(ImportJob) private readonly imports: Repository<ImportJob>,
    @InjectRepository(Prediction) private readonly predictions: Repository<Prediction>,
    @InjectRepository(ModelVersion) private readonly models: Repository<ModelVersion>,
  ) {}

  async summary() {
    const [customers, events, imports, predictions, activeModel, views, carts, purchases] = await Promise.all([
      this.customers.count(), this.events.count(), this.imports.count(), this.predictions.count(),
      this.models.findOne({ where: { status: ModelStatus.AVAILABLE }, order: { updatedAt: "DESC" } }),
      this.events.count({ where: { eventType: EventType.VIEW } }),
      this.events.count({ where: { eventType: EventType.CART } }),
      this.events.count({ where: { eventType: EventType.PURCHASE } }),
    ]);
    return {
      customers,
      events,
      views,
      carts,
      purchases,
      imports,
      predictions,
      activeModel: activeModel ? { modelName: activeModel.modelName, version: activeModel.version, algorithm: activeModel.algorithm } : null,
    };
  }

  async distribution() {
    const rows = await this.predictions.createQueryBuilder("prediction")
      .select("CASE WHEN prediction.probability < 0.25 THEN '0-25%' WHEN prediction.probability < 0.5 THEN '25-50%' WHEN prediction.probability < 0.75 THEN '50-75%' ELSE '75-100%' END", "range")
      .addSelect("COUNT(*)", "count").groupBy("range").orderBy("range", "ASC").getRawMany();
    return rows;
  }

  recent() {
    return this.predictions.find({ order: { createdAt: "DESC" }, take: 10, relations: { customer: true, modelVersion: true } });
  }
}
