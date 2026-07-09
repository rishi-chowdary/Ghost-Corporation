import { Request, Response, NextFunction } from "express";
import { logger } from "@ghost-corp/shared";

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
) {
  logger.error(
    { err, path: req.path, method: req.method },
    "An unhandled request error was intercepted by express"
  );

  const status = err.status || err.statusCode || 500;
  const message = err.message || "Internal Server Error";

  res.status(status).json({
    error: {
      message,
      status,
      code: err.code || "INTERNAL_SERVER_ERROR",
    },
  });
}

export default errorHandler;
