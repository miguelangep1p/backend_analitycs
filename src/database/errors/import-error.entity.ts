import { ApiProperty } from "@nestjs/swagger";
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { ImportJob } from "../entities/jobs/import-job.entity";

@Entity("import_errors")
export class ImportErrorRecord {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ApiProperty({ format: "uuid" })
  @Index()
  @Column({ name: "import_job_id", type: "uuid" })
  importJobId: string;

  @Column({ name: "row_number", type: "bigint" })
  rowNumber: string;

  @Column({ name: "raw_data", type: "jsonb" })
  rawData: Record<string, unknown>;

  @Column({ name: "error_code", type: "varchar" })
  errorCode: string;

  @Column({ name: "error_message", type: "text" })
  errorMessage: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt: Date;

  @ManyToOne(() => ImportJob, (job) => job.errors, { onDelete: "CASCADE" })
  @JoinColumn({ name: "import_job_id" })
  importJob: ImportJob;
}
