import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { EcommerceEvent } from "./ecommerce-event.entity";

@Entity("customers")
export class Customer {
  @ApiProperty({ format: "uuid" })
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ApiProperty({ example: "123" })
  @Index()
  @Column({ name: "external_user_id", type: "bigint", unique: true })
  externalUserId: string;

  @ApiPropertyOptional({ format: "date-time", nullable: true })
  @Column({ name: "first_event_at", type: "timestamptz", nullable: true })
  firstEventAt: Date | null;

  @ApiPropertyOptional({ format: "date-time", nullable: true })
  @Column({ name: "last_event_at", type: "timestamptz", nullable: true })
  lastEventAt: Date | null;

  @ApiProperty({ example: "0" })
  @Column({ name: "total_events", type: "bigint", default: "0" })
  totalEvents: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt: Date;

  @OneToMany(() => EcommerceEvent, (event) => event.customer)
  events: EcommerceEvent[];
}
