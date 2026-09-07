import { ApiProperty } from "@nestjs/swagger";
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { ModelStatus } from "../../enums/enums";
@Entity("model_versions")
export class ModelVersion {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ApiProperty({ example: "random_forest_v1" })
  @Column({ name: "model_key", type: "varchar", unique: true })
  modelKey: string;

  @Column({ name: "model_name", type: "varchar" })
  modelName: string;

  @Column({ type: "varchar" })
  algorithm: string;

  @Column({ type: "varchar" })
  version: string;

  @Column({ type: "numeric", precision: 8, scale: 6 })
  threshold: string;

  @Column({ name: "feature_order", type: "jsonb" })
  featureOrder: string[];

  @Column({ type: "enum", enum: ModelStatus })
  status: ModelStatus;

  @Column({ type: "jsonb" })
  metadata: Record<string, unknown>;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt: Date;
}
