import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { paginate } from "../../common/dto/pagination.dto";
import { Customer, EcommerceEvent } from "../../database/entities";
import { CustomerEventsQueryDto, CustomersQueryDto } from "./customers.dto";

@Injectable()
export class CustomersService {
  constructor(@InjectRepository(Customer) private readonly customers: Repository<Customer>, @InjectRepository(EcommerceEvent) private readonly events: Repository<EcommerceEvent>) {}

  async list(query: CustomersQueryDto) {
    const builder = this.customers.createQueryBuilder("customer");
    if (query.search) builder.where("customer.external_user_id::text LIKE :search", { search: `%${query.search.trim()}%` });
    builder.orderBy("customer.last_event_at", query.order, "NULLS LAST").skip((query.page - 1) * query.limit).take(query.limit);
    const [data, total] = await builder.getManyAndCount();
    return paginate(data, total, query);
  }

  async get(externalUserId: string): Promise<Customer> {
    this.validateExternalId(externalUserId);
    const customer = await this.customers.findOne({ where: { externalUserId } });
    if (!customer) throw new NotFoundException({ code: "CUSTOMER_NOT_FOUND", message: "El cliente no existe." });
    return customer;
  }

  async getEvents(externalUserId: string, query: CustomerEventsQueryDto) {
    const customer = await this.get(externalUserId);
    const where = query.eventType ? { customerId: customer.id, eventType: query.eventType } : { customerId: customer.id };
    const [data, total] = await this.events.findAndCount({ where, order: { eventTime: query.order }, skip: (query.page - 1) * query.limit, take: query.limit });
    return paginate(data, total, query);
  }

  private validateExternalId(value: string): void {
    if (!/^\d+$/.test(value) || BigInt(value) <= 0n) throw new BadRequestException({ code: "INVALID_CUSTOMER_ID", message: "externalUserId debe ser un entero positivo." });
  }
}
