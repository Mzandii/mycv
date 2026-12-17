import { z } from 'zod';
import { userSchemaResponse } from './user.schema.js';

export const userAdminSchemaResponse = userSchemaResponse.extend({
  password: z.string().nullable(),
});
