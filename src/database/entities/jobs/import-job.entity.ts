import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { ImportStatus } from "../../enums/enums";
import { ImportErrorRecord } from "../../errors/import-error.entity";

@Entity("import_jobs")
export class ImportJob {
  @ApiProperty({ format: "uuid" })
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ApiProperty()
  @Column({ type: "varchar" })
  filename: string;

  @ApiProperty({ enum: ImportStatus })
  @Column({ type: "enum", enum: ImportStatus, default: ImportStatus.PENDING })
  status: ImportStatus;

  @Column({ name: "total_rows", type: "bigint", default: "0" })
  totalRows: string;

  @Column({ name: "valid_rows", type: "bigint", default: "0" })
  validRows: string;

  @Column({ name: "invalid_rows", type: "bigint", default: "0" })
  invalidRows: string;

  @Column({ name: "duplicate_rows", type: "bigint", default: "0" })
  duplicateRows: string;

  @Column({
    name: "progress_percentage",
    type: "numeric",
    precision: 5,
    scale: 2,
    default: 0,
  })
  progressPercentage: string;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: "error_message", type: "text", nullable: true })
  errorMessage: string | null;

  @Column({ name: "started_at", type: "timestamptz", nullable: true })
  startedAt: Date | null;

  @Column({ name: "finished_at", type: "timestamptz", nullable: true })
  finishedAt: Date | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt: Date;

  @OneToMany(() => ImportErrorRecord, (error) => error.importJob)
  errors: ImportErrorRecord[];
}
