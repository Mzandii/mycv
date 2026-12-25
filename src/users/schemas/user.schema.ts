import { z } from 'zod';

export const userSchemaResponse = z.object({
  id: z.number(),
  email: z.string(),
  date: z.date().nullable(),
  delete: z.date().nullable(),
});
