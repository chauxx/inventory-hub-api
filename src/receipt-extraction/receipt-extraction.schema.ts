import { z } from 'zod';

export const receiptExtractionSchema = z.object({
  purchaseDate: z.iso.date().nullable(),
  store: z.string().nullable(),
  orderNumber: z.string().nullable(),
  products: z.array(
    z.object({
      name: z.string().nullable(),
      model: z.string().nullable(),
      brand: z.string().nullable(),
      quantity: z.number().nullable(),
      unitPrice: z.number().nullable(),
    }),
  ),
});

export type ReceiptExtraction = z.infer<typeof receiptExtractionSchema>;
