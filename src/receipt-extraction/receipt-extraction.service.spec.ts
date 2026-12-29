import { Test, TestingModule } from '@nestjs/testing';
import { ReceiptExtractionService } from './receipt-extraction.service.js';

describe('ReceiptExtractionService', () => {
  let service: ReceiptExtractionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ReceiptExtractionService],
    }).compile();

    service = module.get<ReceiptExtractionService>(ReceiptExtractionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
