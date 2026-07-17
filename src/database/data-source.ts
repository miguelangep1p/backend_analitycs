import "reflect-metadata";
import { DataSource } from "typeorm";
import { Customer, EcommerceEvent, FeatureSnapshot, ImportErrorRecord, ImportJob, ModelVersion, Prediction } from "./entities";
import { InitialSchema1721174400000 } from "./migrations/1721174400000-InitialSchema";
import { FeatureSnapshotExtension1721260800000 } from "./migrations/1721260800000-FeatureSnapshotExtension";

export const entities = [Customer, EcommerceEvent, ImportJob, ImportErrorRecord, FeatureSnapshot, ModelVersion, Prediction];

export const dataSourceOptions = {
  type: "postgres" as const,
  host: process.env.POSTGRES_HOST ?? "localhost",
  port: Number(process.env.POSTGRES_PORT ?? 5432),
  username: process.env.POSTGRES_USER ?? "predictive",
  password: process.env.POSTGRES_PASSWORD ?? "predictive",
  database: process.env.POSTGRES_DB ?? "predictive_purchase",
  entities,
  migrations: [InitialSchema1721174400000, FeatureSnapshotExtension1721260800000],
  synchronize: false,
  logging: false,
};

export default new DataSource(dataSourceOptions);
