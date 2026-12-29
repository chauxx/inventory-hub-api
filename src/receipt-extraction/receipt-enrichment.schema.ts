import { z } from 'zod';

const text = z.string().max(300).nullable();

export const receiptEnrichmentRequestSchema = z.object({
  store: text,
  products: z.array(z.object({ name: text, brand: text, model: text })).max(50),
  categories: z.array(z.string().max(120)).max(500),
});

/** What Claude claims to have found. Nothing here is trusted until verified. */
export const receiptLookupSchema = z.object({
  storeUrl: z.string().nullable(),
  products: z.array(
    z.object({
      index: z.number().int(),
      category: z.string().nullable(),
      brandUrl: z.string().nullable(),
      productUrl: z.string().nullable(),
      model: z.string().nullable(),
    }),
  ),
});

export type ReceiptEnrichmentRequest = z.infer<
  typeof receiptEnrichmentRequestSchema
>;
export type ReceiptLookup = z.infer<typeof receiptLookupSchema>;

export interface ReceiptEnrichment {
  storeUrl: string | null;
  /** Same order as the requested products. */
  products: Omit<ReceiptLookup['products'][number], 'index'>[];
}
