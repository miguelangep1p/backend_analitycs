import { BadRequestException, Injectable, NotFoundException, UnprocessableEntityException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { createReadStream } from "node:fs";
import { parse } from "csv-parse";
import { Repository } from "typeorm";
import { Customer, EcommerceEvent, ImportErrorRecord, ImportJob, ImportStatus } from "../../database/entities";
import { PaginationQueryDto, paginate } from "../../common/dto/pagination.dto";
import { PredictionsService } from "../predictions/predictions.service";
import { CsvRowValidationError, EXPECTED_COLUMNS, validateCsvRow } from "./csv-row.validator";

@Injectable()
export class ImportsService {
  constructor(
    @InjectRepository(ImportJob) private readonly jobs: Repository<ImportJob>,
    @InjectRepository(ImportErrorRecord) private readonly errors: Repository<ImportErrorRecord>,
    @InjectRepository(EcommerceEvent) private readonly events: Repository<EcommerceEvent>,
    @InjectRepository(Customer) private readonly customers: Repository<Customer>,
    private readonly predictions: PredictionsService,
  ) {}

  async process(filename: string, filePath: string): Promise<ImportJob> {
    const job = await this.jobs.save(this.jobs.create({ filename, status: ImportStatus.PROCESSING, startedAt: new Date() }));
    let total = 0;
    let valid = 0;
    let invalid = 0;
    let duplicates = 0;
    const impactedCustomers = new Set<string>();
    let latestImportedEvent: Date | null = null;

    try {
      const parser = createReadStream(filePath).pipe(parse({ columns: true, bom: true, skip_empty_lines: true, trim: false }));
      let headersChecked = false;
      for await (const raw of parser as AsyncIterable<Record<string, unknown>>) {
        total += 1;
        if (!headersChecked) {
          const headers = Object.keys(raw);
          const missing = EXPECTED_COLUMNS.filter((column) => !headers.includes(column));
          if (missing.length) throw new BadRequestException({ code: "CSV_COLUMNS_MISSING", message: `Faltan columnas requeridas: ${missing.join(", ")}.` });
          headersChecked = true;
        }
        try {
          const row = validateCsvRow(raw);
          impactedCustomers.add(row.externalUserId);
          latestImportedEvent = !latestImportedEvent || row.eventTime.getTime() > latestImportedEvent.getTime() ? row.eventTime : latestImportedEvent;
          const exists = await this.events.exist({ where: { rowHash: row.rowHash } });
          if (exists) {
            duplicates += 1;
          } else {
            const customer = await this.upsertCustomer(row.externalUserId, row.eventTime);
            await this.events.save(this.events.create({ ...row, customerId: customer.id, importJobId: job.id }));
            valid += 1;
          }
        } catch (error) {
          if (!(error instanceof CsvRowValidationError)) throw error;
          invalid += 1;
          await this.errors.save(this.errors.create({ importJobId: job.id, rowNumber: String(total + 1), rawData: raw, errorCode: error.code, errorMessage: error.message }));
        }
        if (total % 100 === 0) await this.updateCounters(job.id, total, valid, invalid, duplicates, "99");
      }
      if (total === 0) throw new UnprocessableEntityException({ code: "CSV_EMPTY", message: "El archivo CSV no contiene filas de datos." });
      this.assignCounters(job, total, valid, invalid, duplicates, "100");
      job.status = invalid > 0 ? ImportStatus.COMPLETED_WITH_ERRORS : ImportStatus.COMPLETED;
      job.finishedAt = new Date();
      const saved = await this.jobs.save(job);
      await this.generatePredictionsIfPossible([...impactedCustomers], latestImportedEvent);
      return saved;
    } catch (error) {
      job.status = ImportStatus.FAILED;
      job.errorMessage = error instanceof Error ? error.message : "No fue posible procesar el archivo.";
      job.finishedAt = new Date();
      this.assignCounters(job, total, valid, invalid, duplicates, "100");
      await this.jobs.save(job);
      throw error;
    }
  }

  private async generatePredictionsIfPossible(customerIds: string[], cutoffDate: Date | null): Promise<void> {
    if (!customerIds.length || !cutoffDate) return;
    try {
      await this.predictions.createBatchWithActiveModel(customerIds, cutoffDate);
    } catch (error) {
      console.warn("No fue posible generar predicciones automáticas tras la importación.", error);
    }
  }

  async list(query: PaginationQueryDto) {
    const [data, total] = await this.jobs.findAndCount({ order: { createdAt: query.order }, skip: (query.page - 1) * query.limit, take: query.limit });
    return paginate(data, total, query);
  }

  async get(id: string): Promise<ImportJob> {
    const job = await this.jobs.findOne({ where: { id } });
    if (!job) throw new NotFoundException({ code: "IMPORT_NOT_FOUND", message: "La importacion no existe." });
    return job;
  }

  async getErrors(id: string, query: PaginationQueryDto) {
    await this.get(id);
    const [data, total] = await this.errors.findAndCount({ where: { importJobId: id }, order: { rowNumber: "ASC" }, skip: (query.page - 1) * query.limit, take: query.limit });
    return paginate(data, total, query);
  }

  private async upsertCustomer(externalUserId: string, eventTime: Date): Promise<Customer> {
    let customer = await this.customers.findOne({ where: { externalUserId } });
    if (!customer) {
      customer = this.customers.create({ externalUserId, firstEventAt: eventTime, lastEventAt: eventTime, totalEvents: "1" });
    } else {
      customer.firstEventAt = !customer.firstEventAt || eventTime < customer.firstEventAt ? eventTime : customer.firstEventAt;
      customer.lastEventAt = !customer.lastEventAt || eventTime > customer.lastEventAt ? eventTime : customer.lastEventAt;
      customer.totalEvents = (BigInt(customer.totalEvents) + 1n).toString();
    }
    return this.customers.save(customer);
  }

  private async updateCounters(id: string, total: number, valid: number, invalid: number, duplicates: number, progress: string): Promise<void> {
    await this.jobs.update(id, { totalRows: String(total), validRows: String(valid), invalidRows: String(invalid), duplicateRows: String(duplicates), progressPercentage: progress });
  }

  private assignCounters(job: ImportJob, total: number, valid: number, invalid: number, duplicates: number, progress: string): void {
    job.totalRows = String(total);
    job.validRows = String(valid);
    job.invalidRows = String(invalid);
    job.duplicateRows = String(duplicates);
    job.progressPercentage = progress;
  }
}
