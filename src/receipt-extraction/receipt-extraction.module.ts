import { Module } from '@nestjs/common';
import { ReceiptExtractionController } from './receipt-extraction.controller.js';
import { ReceiptExtractionService } from './receipt-extraction.service.js';

@Module({
  controllers: [ReceiptExtractionController],
  providers: [ReceiptExtractionService]
})
export class ReceiptExtractionModule {}
