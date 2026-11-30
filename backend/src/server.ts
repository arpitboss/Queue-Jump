import { app } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/db";
import { redis } from "./config/redis";
import { loadDisposableDomains } from "./modules/fraud/disposableDomainService";
import { startEmailWorker } from "./jobs/emailJob";

process.on("unhandledRejection", (reason: any) => {
  console.warn("Unhandled promise rejection:", reason?.message || reason);
});

process.on("uncaughtException", (err: any) => {
  console.error("Uncaught exception:", err?.message || err);
});

async function bootstrap() {
  // Bind dual-stack (IPv4 + IPv6) in local dev so http://localhost never stalls on ::1 fallback;
  // bind 0.0.0.0 explicitly in production containers.
  const port = env.PORT || 4000;
  const onListen = () => {
    console.log(`QueueJump Backend listening on port ${port} (${env.NODE_ENV})`);
    console.log(`Health endpoint: http://localhost:${port}/api/v1/health`);
  };

  const server =
    env.NODE_ENV === "production"
      ? app.listen(port, "0.0.0.0", onListen)
      : app.listen(port, onListen);

  // Load disposable email domains blocklist asynchronously without blocking port listening
  // Start BullMQ email worker for asynchronous double opt-in processing
  try {
    startEmailWorker();
    console.log("BullMQ email worker initialized.");
  } catch (err: any) {
    console.warn("Could not start email worker:", err.message);
  }

  // Self-ping heartbeat every 8 minutes to prevent Render free-tier instance from sleeping
  const keepAliveUrl = process.env.RENDER_EXTERNAL_URL || env.API_URL;
  if (keepAliveUrl && env.NODE_ENV === "production") {
    setInterval(async () => {
      try {
        await fetch(`${keepAliveUrl}/api/v1/health`);
      } catch {}
    }, 8 * 60 * 1000).unref();
  }

  loadDisposableDomains()
    .then((count) => console.log(`Loaded ${count} disposable email domains into blocklist.`))
    .catch((err) => console.warn("Failed to load disposable domains blocklist:", err.message));

  // Graceful shutdown handling
  let isShuttingDown = false;

  async function gracefulShutdown(signal: string) {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`\nReceived ${signal}. Starting graceful shutdown...`);

    server.close(async () => {
      console.log("HTTP server closed.");
      try {
        await prisma.$disconnect();
        console.log("PostgreSQL connection disconnected.");
      } catch (e: any) {
        console.warn("Error disconnecting PostgreSQL:", e.message);
      }

      try {
        await redis.quit();
        console.log("Redis connection closed.");
      } catch (err: any) {
        console.warn("Error disconnecting Redis:", err.message);
      }
      process.exit(0);
    });

    // Force close after 10 seconds if graceful close hangs
    setTimeout(() => {
      console.error("Forced shutdown: timeout exceeded.");
      process.exit(1);
    }, 10000).unref();
  }

  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
}

bootstrap().catch((err) => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});
