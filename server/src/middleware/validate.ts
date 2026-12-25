import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { HttpError } from '../utils/http.js';

export function parseOrThrow<T extends ZodTypeAny>(schema: T, data: unknown): T['_output'] {
  const result = schema.safeParse(data);
  if (!result.success) {
    const first = result.error.issues[0];
    const path = first?.path?.length ? `${first.path.join('.')}: ` : '';
    throw new HttpError(400, `${path}${first?.message ?? 'Invalid request data.'}`, 'VALIDATION_ERROR');
  }
  return result.data;
}

export function validateBody(schema: ZodTypeAny) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.body = parseOrThrow(schema, req.body);
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function validateQuery(schema: ZodTypeAny) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.query = parseOrThrow(schema, req.query) as Request['query'];
      next();
    } catch (err) {
      next(err);
    }
  };
}
