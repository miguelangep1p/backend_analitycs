import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { FastApiClientService } from "./fastapi-client.service";

@Module({
  imports: [HttpModule.register({ timeout: 10_000, maxRedirects: 0 })],
  providers: [FastApiClientService],
  exports: [FastApiClientService],
})
export class FastApiClientModule {}
