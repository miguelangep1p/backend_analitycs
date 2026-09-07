import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Customer } from "./customer.entity";
import { EventType } from "../../enums/enums";
import { ImportJob } from "../jobs/import-job.entity";

@Entity("ecommerce_events")
@Index(["customerId", "eventTime"])
@Index(["externalUserId", "eventTime"])
export class EcommerceEvent {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "customer_id", type: "uuid" })
  customerId: string;

  @Column({ name: "external_user_id", type: "bigint" })
  externalUserId: string;

  @Column({ name: "event_time", type: "timestamptz" })
  eventTime: Date;

  @ApiProperty({ enum: EventType })
  @Index()
  @Column({ name: "event_type", type: "enum", enum: EventType })
  eventType: EventType;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: "product_id", type: "bigint", nullable: true })
  productId: string | null;

  @Column({ name: "category_id", type: "bigint", nullable: true })
  categoryId: string | null;

  @Column({ name: "category_code", type: "varchar", nullable: true })
  categoryCode: string | null;

  @Column({ type: "varchar", nullable: true })
  brand: string | null;

  @Column({ type: "numeric", precision: 18, scale: 4, nullable: true })
  price: string | null;

  @Index()
  @Column({ name: "user_session", type: "varchar", nullable: true })
  userSession: string | null;

  @Column({ name: "row_hash", type: "varchar", unique: true })
  rowHash: string;

  @Index()
  @Column({ name: "import_job_id", type: "uuid" })
  importJobId: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt: Date;

  @ManyToOne(() => Customer, (customer) => customer.events, {
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "customer_id" })
  customer: Customer;

  @ManyToOne(() => ImportJob, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "import_job_id" })
  importJob: ImportJob;
}
