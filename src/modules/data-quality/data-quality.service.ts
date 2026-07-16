import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { EcommerceEvent, ImportErrorRecord, ImportJob } from "../../database/entities";

@Injectable()
export class DataQualityService {
  constructor(
    @InjectRepository(ImportJob) private readonly jobs: Repository<ImportJob>,
    @InjectRepository(ImportErrorRecord) private readonly errors: Repository<ImportErrorRecord>,
    @InjectRepository(EcommerceEvent) private readonly events: Repository<EcommerceEvent>,
  ) {}

  async summary() {
    const raw = await this.jobs.createQueryBuilder("job").select("COUNT(*)", "imports")
      .addSelect("COALESCE(SUM(job.total_rows), 0)", "totalRows")
      .addSelect("COALESCE(SUM(job.valid_rows), 0)", "validRows")
      .addSelect("COALESCE(SUM(job.invalid_rows), 0)", "invalidRows")
      .addSelect("COALESCE(SUM(job.duplicate_rows), 0)", "duplicateRows").getRawOne<Record<string, string>>();
    const total = Number(raw?.totalRows ?? 0);
    const valid = Number(raw?.validRows ?? 0);
    return { ...raw, validityRate: total === 0 ? null : valid / total };
  }

  async importSummary(importId: string) {
    const job = await this.jobs.findOne({ where: { id: importId } });
    if (!job) throw new NotFoundException({ code: "IMPORT_NOT_FOUND", message: "La importacion no existe." });
    const groupedErrors = await this.errors.createQueryBuilder("error").select("error.error_code", "code").addSelect("COUNT(*)", "count")
      .where("error.import_job_id = :importId", { importId }).groupBy("error.error_code").orderBy("COUNT(*)", "DESC").getRawMany();
    return { job, errorsByCode: groupedErrors };
  }

  async sessionConflicts() {
    return this.events.createQueryBuilder("event").select("event.user_session", "userSession")
      .addSelect("COUNT(DISTINCT event.external_user_id)", "customerCount")
      .where("event.user_session IS NOT NULL").groupBy("event.user_session")
      .having("COUNT(DISTINCT event.external_user_id) > 1").orderBy("COUNT(DISTINCT event.external_user_id)", "DESC").limit(100).getRawMany();
  }
}
