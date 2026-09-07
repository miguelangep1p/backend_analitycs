import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Customer } from "../customers/customer.entity";
import { FeatureSnapshot } from "./feature-snapshot.entity";
import { ModelVersion } from "./model-version.entity";

@Entity("predictions")
@Index(["customerId", "createdAt"])
export class Prediction {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "customer_id", type: "uuid" })
  customerId: string;

  @Column({ name: "feature_snapshot_id", type: "uuid" })
  featureSnapshotId: string;

  @Index()
  @Column({ name: "model_version_id", type: "uuid" })
  modelVersionId: string;

  @Column({ name: "cutoff_date", type: "timestamptz" })
  cutoffDate: Date;

  @Column({ type: "numeric", precision: 10, scale: 8 })
  probability: string;

  @Column({ name: "predicted_class", type: "integer" })
  predictedClass: number;

  @Column({ type: "numeric", precision: 8, scale: 6 })
  threshold: string;

  @Column({ name: "input_features", type: "jsonb" })
  inputFeatures: Record<string, number | boolean>;

  @Column({ name: "model_response", type: "jsonb" })
  modelResponse: Record<string, unknown>;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt: Date;

  @ManyToOne(() => Customer, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "customer_id" })
  customer: Customer;

  @ManyToOne(() => FeatureSnapshot, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "feature_snapshot_id" })
  featureSnapshot: FeatureSnapshot;

  @ManyToOne(() => ModelVersion, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "model_version_id" })
  modelVersion: ModelVersion;
}
