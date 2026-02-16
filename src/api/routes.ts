import type { Router, Request, Response } from "express";
import { CarrierService } from "../service/carrier-service.js";
import { nowISO } from "../core/time/index.js";
import { logger } from "../core/logger/index.js";

export function registerRoutes(router: Router, service: CarrierService): void {
  router.get("/health", (_req: Request, res: Response) => {
    res.json({
      status: "ok",
      timestamp: nowISO(),
    });
  });

  router.post("/rates", async (req: Request, res: Response, next) => {
    try {
      const body = req.body as unknown;
      const start = Date.now();
      const response = await service.getRates(body);
      response.requestedAt = nowISO();
      logger.info("Rate request completed", {
        quoteCount: response.quotes.length,
        durationMs: Date.now() - start,
      });
      res.json(response);
    } catch (err) {
      next(err);
    }
  });
}
