import type { IUser } from './models/User.js';

export {};

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
    }
  }
}
