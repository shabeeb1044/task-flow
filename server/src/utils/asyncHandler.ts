import { Request, Response, NextFunction, RequestHandler } from 'express';

type DefaultParams = Request['params'];
type DefaultQuery = Request['query'];

export type AsyncRequestHandler<
  P = DefaultParams,
  ResBody = unknown,
  ReqBody = unknown,
  ReqQuery = DefaultQuery,
> = (
  req: Request<P, ResBody, ReqBody, ReqQuery>,
  res: Response<ResBody>,
  next: NextFunction,
) => Promise<void>;

export const asyncHandler = <
  P = DefaultParams,
  ResBody = unknown,
  ReqBody = unknown,
  ReqQuery = DefaultQuery,
>(
  handler: AsyncRequestHandler<P, ResBody, ReqBody, ReqQuery>,
): RequestHandler<P, ResBody, ReqBody, ReqQuery> => {
  return (req, res, next): void => {
    void Promise.resolve(handler(req, res, next)).catch(next);
  };
};

