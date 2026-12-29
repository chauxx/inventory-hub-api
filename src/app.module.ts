import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ReceiptExtractionModule } from './receipt-extraction/receipt-extraction.module.js';

@Module({
  imports: [ReceiptExtractionModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
