import { ApiProperty } from "@nestjs/swagger";
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { Customer } from "../customers/customer.entity";

@Entity("feature_snapshots")
@Unique(["customerId", "cutoffDate"])
@Index(["customerId", "cutoffDate"])
export class FeatureSnapshot {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "customer_id", type: "uuid" })
  customerId: string;

  @ApiProperty({ format: "date-time" })
  @Column({ name: "cutoff_date", type: "timestamptz" })
  cutoffDate: Date;

  @Column({ name: "days_since_last_activity", type: "integer" })
  daysSinceLastActivity: number;

  @Column({ name: "days_since_last_purchase", type: "integer" })
  daysSinceLastPurchase: number;

  @Column({ name: "never_purchased", type: "boolean" })
  neverPurchased: boolean;

  @Column({ name: "views_last_30_days", type: "integer" })
  viewsLast30Days: number;

  @Column({ name: "carts_last_30_days", type: "integer" })
  cartsLast30Days: number;

  @Column({ name: "previous_purchases", type: "integer" })
  previousPurchases: number;

  @Column({ name: "sessions_last_30_days", type: "integer" })
  sessionsLast30Days: number;

  @Column({ name: "days_since_last_cart", type: "integer" })
  daysSinceLastCart: number;

  @Column({
    name: "historical_conversion_rate",
    type: "numeric",
    precision: 8,
    scale: 6,
  })
  historicalConversionRate: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt: Date;

  @ManyToOne(() => Customer, { onDelete: "CASCADE" })
  @JoinColumn({ name: "customer_id" })
  customer: Customer;
}
