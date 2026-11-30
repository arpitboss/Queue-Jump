import { redis, pingRedis } from "../../config/redis";
import { pingPostgres } from "../../config/db";

export interface VisitPayload {
  path: string;
  referrer?: string;
  ipAddress: string;
  country?: string;
  city?: string;
  userAgent?: string;
}

export class TelemetryService {
  async recordVisit(payload: VisitPayload): Promise<void> {
    const timestamp = Date.now();
    const cleanPath = (payload.path || "/").trim().slice(0, 64) || "/";

    let cleanOrigin = "Direct";
    if (payload.referrer && payload.referrer.trim().length > 0) {
      try {
        const u = new URL(payload.referrer);
        cleanOrigin = u.hostname.replace(/^www\./, "") || "Direct";
      } catch {
        cleanOrigin = payload.referrer.slice(0, 32);
      }
    }

    const country = payload.country?.trim() || "Local / Direct";
    const logItem = JSON.stringify({
      path: cleanPath,
      referrer: cleanOrigin,
      country,
      city: payload.city || null,
      userAgent: (payload.userAgent || "").slice(0, 80),
      timestamp,
    });

    try {
      const pipeline = redis.pipeline();
      pipeline.incr("telemetry:total_visits");
      pipeline.zincrby("telemetry:paths", 1, cleanPath);
      pipeline.zincrby("telemetry:referrers", 1, cleanOrigin);
      pipeline.zincrby("telemetry:countries", 1, country);
      pipeline.lpush("telemetry:recent_visits", logItem);
      pipeline.ltrim("telemetry:recent_visits", 0, 99);
      await pipeline.exec();
    } catch (err: any) {
      console.warn("Telemetry record warning:", err.message);
    }
  }

  async getStats(): Promise<any> {
    const [pgResult, redisResult] = await Promise.all([
      pingPostgres(),
      pingRedis(),
    ]);

    const allHealthy = pgResult.status === "up" && redisResult.status === "up";
    const backendStatus = {
      status: allHealthy ? "healthy" : "degraded",
      postgres: pgResult.status,
      postgresLatencyMs: pgResult.latencyMs ?? null,
      redis: redisResult.status,
      redisLatencyMs: redisResult.latencyMs ?? null,
      uptimeSeconds: Math.floor(process.uptime()),
      memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
      serverTime: new Date().toISOString(),
    };

    try {
      const pipeline = redis.pipeline();
      pipeline.get("telemetry:total_visits");
      pipeline.zrevrange("telemetry:referrers", 0, 9, "WITHSCORES");
      pipeline.zrevrange("telemetry:countries", 0, 9, "WITHSCORES");
      pipeline.lrange("telemetry:recent_visits", 0, 19);
      pipeline.zrevrange("telemetry:paths", 0, 7, "WITHSCORES");

      const results = await pipeline.exec();
      if (!results) {
        return {
          totalVisits: 0,
          topReferrers: [],
          topCountries: [],
          topPaths: [],
          recentVisits: [],
          backendStatus,
        };
      }

      const totalVisits = Number(results[0][1] || 0);

      const parsePairs = (raw: string[] = []) => {
        const items: { key: string; count: number }[] = [];
        for (let i = 0; i < raw.length; i += 2) {
          items.push({ key: raw[i], count: Number(raw[i + 1]) });
        }
        return items;
      };

      const topReferrers = parsePairs((results[1][1] as string[]) || []).map(
        ({ key, count }) => ({ source: key, count })
      );
      const topCountries = parsePairs((results[2][1] as string[]) || []).map(
        ({ key, count }) => ({ country: key, count })
      );
      const topPaths = parsePairs((results[4][1] as string[]) || []).map(
        ({ key, count }) => ({ path: key, count })
      );

      const rawRecent = (results[3][1] as string[]) || [];
      const recentVisits = rawRecent
        .map((r) => {
          try {
            return JSON.parse(r);
          } catch {
            return null;
          }
        })
        .filter(Boolean);

      return {
        totalVisits,
        topReferrers,
        topCountries,
        topPaths,
        recentVisits,
        backendStatus,
      };
    } catch {
      return {
        totalVisits: 0,
        topReferrers: [],
        topCountries: [],
        topPaths: [],
        recentVisits: [],
        backendStatus,
      };
    }
  }
}

export const telemetryService = new TelemetryService();
