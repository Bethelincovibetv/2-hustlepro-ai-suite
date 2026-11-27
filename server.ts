import express from "express";
import type { NextFunction, Request, Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ApiError,
  generateGraphicDesignPost,
  generateSalesPageCreativePack,
  generateToolCopy,
  generateWebsitePlan,
  generateWebsiteTemplateConfig,
  runExecutionEngine,
  runExecutorEngine,
  runOnboardingTurn,
} from "./server/gemini.ts";
import { AdminAuthError, adminAuthManager } from "./server/adminAuth.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === "production";

  app.use(express.json({ limit: "4mb" }));

  app.use("/api", (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    next();
  });

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.get("/api/admin/auth/status", (_req: Request, res: Response) => {
    res.json(adminAuthManager.getStatus());
  });

  app.post("/api/admin/auth/setup", (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body ?? {};
      const result = adminAuthManager.setupFirstAdmin(email, password);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/admin/auth/login", (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body ?? {};
      const result = adminAuthManager.login(email, password);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/admin/auth/verify", (req: Request, res: Response, next: NextFunction) => {
    try {
      const admin = adminAuthManager.verifyBearer(req.headers.authorization);
      res.json({ ok: true, admin });
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/admin/auth/logout", (req: Request, res: Response) => {
    adminAuthManager.logoutBearer(req.headers.authorization);
    res.json({ ok: true });
  });

  app.post("/api/ai/generate", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { toolType, userPrompt } = req.body ?? {};
      const result = await generateToolCopy(String(toolType || "strategy"), String(userPrompt || ""));
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/ai/execution-engine", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await runExecutionEngine(req.body ?? {});
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/ai/onboarding", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await runOnboardingTurn(req.body ?? {});
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/ai/website-template", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await generateWebsiteTemplateConfig(req.body ?? {});
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/ai/website-design", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await generateWebsitePlan(req.body ?? {});
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/ai/executor", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await runExecutorEngine(req.body ?? {});
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/ai/graphic-design", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await generateGraphicDesignPost(req.body ?? {});
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/ai/sales-page-creative", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await generateSalesPageCreativePack(req.body ?? {});
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.use("/api", (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ApiError || err instanceof AdminAuthError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    const message = err instanceof Error ? err.message : "Internal server error";
    console.error("[API Error]", err);
    res.status(500).json({ error: message });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== "GET" || req.path.startsWith("/api")) {
        return next();
      }
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
        return res.sendFile(indexFile);
      }
      return res.status(404).send("Build output missing. Run npm run build first.");
    });
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`HustlePro AI server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
