import { BadRequestException, Controller, Get, Param, ParseUUIDPipe, Post, Query, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBody, ApiConsumes, ApiOperation, ApiParam, ApiResponse, ApiTags } from "@nestjs/swagger";
import { randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, extname } from "node:path";
import { diskStorage } from "multer";
import { PaginationQueryDto } from "../../common/dto/pagination.dto";
import { ImportJob } from "../../database/entities";
import { ImportsService } from "./imports.service";

@ApiTags("Imports")
@Controller("imports")
export class ImportsController {
  constructor(private readonly service: ImportsService) {}

  @Post("events")
  @ApiOperation({ summary: "Importar eventos desde un CSV", description: "Columnas: event_time,event_type,product_id,category_id,category_code,brand,price,user_id,user_session" })
  @ApiConsumes("multipart/form-data")
  @ApiBody({ schema: { type: "object", required: ["file"], properties: { file: { type: "string", format: "binary" } } } })
  @ApiResponse({ status: 201, type: ImportJob })
  @UseInterceptors(FileInterceptor("file", {
    storage: diskStorage({ destination: tmpdir(), filename: (_request, file, callback) => callback(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`) }),
    fileFilter: (_request, file, callback) => callback(null, extname(file.originalname).toLowerCase() === ".csv" || file.mimetype === "text/csv"),
  }))
  async upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException({ code: "CSV_REQUIRED", message: "Debe seleccionar un archivo CSV valido." });
    try {
      return await this.service.process(basename(file.originalname), file.path);
    } finally {
      await unlink(file.path).catch(() => undefined);
    }
  }

  @Get()
  @ApiOperation({ summary: "Listar importaciones" })
  list(@Query() query: PaginationQueryDto) { return this.service.list(query); }

  @Get(":id")
  @ApiOperation({ summary: "Consultar una importacion" })
  @ApiParam({ name: "id", format: "uuid" })
  get(@Param("id", ParseUUIDPipe) id: string) { return this.service.get(id); }

  @Get(":id/errors")
  @ApiOperation({ summary: "Consultar filas invalidas" })
  errors(@Param("id", ParseUUIDPipe) id: string, @Query() query: PaginationQueryDto) { return this.service.getErrors(id, query); }
}
