import { AuthenticatedUser } from '#src/users/schemas/user.auth.interface.js';

export interface RequestWithUser extends Request {
  cookies: any;
  user: AuthenticatedUser;
}
