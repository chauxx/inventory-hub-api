import Anthropic from '@anthropic-ai/sdk';
import { Module } from '@nestjs/common';
import { ReceiptExtractionController } from './receipt-extraction.controller.js';
import { ReceiptExtractionService } from './receipt-extraction.service.js';

@Module({
  controllers: [ReceiptExtractionController],
  providers: [
    ReceiptExtractionService,
    { provide: Anthropic, useFactory: () => new Anthropic({ maxRetries: 0 }) },
  ],
})
export class ReceiptExtractionModule {}
