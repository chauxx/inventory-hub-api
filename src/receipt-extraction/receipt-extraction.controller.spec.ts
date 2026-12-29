import { Test, TestingModule } from '@nestjs/testing';
import { ReceiptExtractionController } from './receipt-extraction.controller.js';

describe('ReceiptExtractionController', () => {
  let controller: ReceiptExtractionController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReceiptExtractionController],
    }).compile();

    controller = module.get<ReceiptExtractionController>(ReceiptExtractionController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
