import { Router, Request, Response } from "express";
import { env } from "../config/env";

export const swaggerRouter = Router();

export function getOpenApiSpec(hostUrl: string) {
  return {
    openapi: "3.0.0",
    info: {
      title: "QueueJump REST API",
      version: "1.2.0",
      description:
        "High-concurrency viral waitlist and referral engine with sub-millisecond live rank calculations via Redis ZSETs, anti-fraud shields, HMAC-SHA256 signed webhooks, and automated cohort rollouts.",
      contact: {
        name: "QueueJump Product & Dashboard",
        url: env.APP_URL,
      },
    },
    externalDocs: {
      description: "QueueJump Web App & Interactive Playground",
      url: env.APP_URL,
    },
    servers: [
      { url: hostUrl, description: "Active API Host" },
      { url: env.API_URL, description: "Configured API Environment" },
    ],
    tags: [
      { name: "Public Waitlist", description: "Widget embeds, headless signups, live leaderboard, and double opt-in verification" },
      { name: "Campaign Management", description: "Tenant-authenticated campaign CRUD, webhook config, and anti-fraud audit logs" },
      { name: "Cohort Management", description: "Staged beta rollouts and participant spreadsheet exports" },
      { name: "Tenant Authentication", description: "Founder registration, JWT sessions, and token rotation" },
      { name: "System Telemetry", description: "PostgreSQL and Redis health probes and traffic origin analytics" },
    ],
    paths: {
      "/api/v1/health": {
        get: {
          tags: ["System Telemetry"],
          summary: "System Health & Latency Probe",
          description: "Returns connection status and round-trip latencies for PostgreSQL and Redis.",
          responses: {
            200: { description: "All core services operational" },
            503: { description: "Database or cache degraded" },
          },
        },
      },
      "/api/v1/telemetry/visit": {
        post: {
          tags: ["System Telemetry"],
          summary: "Record Page Telemetry Hit",
          description: "Logs page path and referrer attribution into Redis counters (rate-limited).",
          requestBody: {
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    path: { type: "string", example: "/" },
                    referrer: { type: "string", example: "https://news.ycombinator.com" },
                  },
                },
              },
            },
          },
          responses: { 200: { description: "Visit accepted" } },
        },
      },
      "/api/v1/telemetry/stats": {
        get: {
          tags: ["System Telemetry"],
          summary: "Get Live Infrastructure & Origin Telemetry",
          description: "Returns live PostgreSQL/Redis probe latencies, API uptime, memory usage, traffic sources, regions, and recent access hits.",
          responses: { 200: { description: "Live telemetry snapshot" } },
        },
      },
      "/api/v1/tenants/register": {
        post: {
          tags: ["Tenant Authentication"],
          summary: "Create Founder Account",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    name: { type: "string", example: "Arpit Verma" },
                    email: { type: "string", format: "email", example: "founder@acme.dev" },
                    password: { type: "string", minLength: 8, example: "securepass123" },
                  },
                  required: ["name", "email", "password"],
                },
              },
            },
          },
          responses: { 201: { description: "Tenant registered with JWT access token" } },
        },
      },
      "/api/v1/tenants/login": {
        post: {
          tags: ["Tenant Authentication"],
          summary: "Sign In to Workspace",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    email: { type: "string", format: "email", example: "demo@queuejump.dev" },
                    password: { type: "string", example: "demopass123" },
                  },
                  required: ["email", "password"],
                },
              },
            },
          },
          responses: { 200: { description: "JWT session token and refresh cookie returned" } },
        },
      },
      "/api/v1/tenants/refresh": {
        post: {
          tags: ["Tenant Authentication"],
          summary: "Rotate Access Token",
          description: "Issues a fresh JWT access token using the HTTP-only refresh cookie or token body.",
          responses: {
            200: { description: "Fresh JWT access token" },
            401: { description: "Missing or expired refresh token" },
          },
        },
      },
      "/api/v1/tenants/logout": {
        post: {
          tags: ["Tenant Authentication"],
          summary: "Revoke Session",
          responses: { 200: { description: "Session cleared" } },
        },
      },
      "/api/v1/tenants/me": {
        get: {
          tags: ["Tenant Authentication"],
          summary: "Get Current Tenant Profile",
          security: [{ BearerAuth: [] }],
          responses: { 200: { description: "Authenticated tenant metadata" } },
        },
      },
      "/api/v1/campaigns": {
        post: {
          tags: ["Campaign Management"],
          summary: "Create Waitlist Campaign",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    name: { type: "string", example: "V2 Early Access" },
                    referralBonusSec: { type: "number", example: 86400, description: "Priority bonus in seconds per verified referral (86400 = 24h)" },
                    requireEmailVerification: { type: "boolean", default: false, description: "Require double opt-in confirmation before crediting referrals" },
                    allowedDomains: { type: "string", example: "https://queuejump.arpitverma.me", description: "Comma-separated allowed embed origins" },
                    webhookUrl: { type: "string", example: "https://api.acme.dev/webhooks/queuejump" },
                    milestones: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          count: { type: "number", example: 3 },
                          reward: { type: "string", example: "Early Beta Access" },
                        },
                      },
                    },
                  },
                  required: ["name"],
                },
              },
            },
          },
          responses: { 201: { description: "Campaign created with public and secret keys" } },
        },
        get: {
          tags: ["Campaign Management"],
          summary: "List Campaigns",
          security: [{ BearerAuth: [] }],
          responses: { 200: { description: "Array of tenant campaigns with stats" } },
        },
      },
      "/api/v1/campaigns/{id}": {
        get: {
          tags: ["Campaign Management"],
          summary: "Get Campaign Details",
          security: [{ BearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: { 200: { description: "Campaign configuration and key metadata" } },
        },
        patch: {
          tags: ["Campaign Management"],
          summary: "Update Campaign Settings",
          security: [{ BearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          requestBody: {
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    name: { type: "string" },
                    referralBonusSec: { type: "number" },
                    requireEmailVerification: { type: "boolean" },
                    webhookUrl: { type: "string", nullable: true },
                    allowedDomains: { type: "string", nullable: true },
                  },
                },
              },
            },
          },
          responses: { 200: { description: "Updated campaign" } },
        },
        delete: {
          tags: ["Campaign Management"],
          summary: "Delete Campaign",
          security: [{ BearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: { 200: { description: "Campaign deleted" } },
        },
      },
      "/api/v1/campaigns/{id}/fraud-logs": {
        get: {
          tags: ["Campaign Management"],
          summary: "List Anti-Fraud Blocks",
          description: "Returns blocked signups and referral abuse attempts caught by disposable domain, MX, alias, or velocity checks.",
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
            { name: "limit", in: "query", schema: { type: "number", default: 50 } },
          ],
          responses: { 200: { description: "Blocked events log" } },
        },
      },
      "/api/v1/campaigns/{id}/export": {
        get: {
          tags: ["Cohort Management"],
          summary: "Export Waitlist (.xlsx / CSV)",
          description: "Generates and downloads a sorted waitlist export ordered by live queue rank.",
          security: [{ BearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" }, description: "Campaign ID" }],
          responses: { 200: { description: "Spreadsheet file download" } },
        },
      },
      "/api/v1/campaigns/{id}/admit": {
        post: {
          tags: ["Cohort Management"],
          summary: "Admit Top Cohort to Beta",
          description: "Marks top N verified participants as ADMITTED and dispatches signed webhook events.",
          security: [{ BearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" }, description: "Campaign ID" }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    count: { type: "number", example: 25, description: "Number of top participants to admit" },
                  },
                  required: ["count"],
                },
              },
            },
          },
          responses: { 200: { description: "Cohort admitted and webhooks queued" } },
        },
      },
      "/api/v1/waitlist/join": {
        post: {
          tags: ["Public Waitlist"],
          summary: "Join Waitlist (Widget & Headless API)",
          description: "Enrolls an email in the campaign queue. Returns rank, total count, and referral code idempotently.",
          parameters: [
            {
              name: "X-Campaign-Key",
              in: "header",
              required: true,
              schema: { type: "string", example: "pk_live_demo_queuejump" },
              description: "Public campaign key from dashboard",
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    email: { type: "string", format: "email", example: "alex@buildspace.so" },
                    referralCode: { type: "string", example: "nadia01", nullable: true },
                    originUrl: { type: "string", example: "https://queuejump.arpitverma.me", description: "Host page URL for attribution" },
                  },
                  required: ["email"],
                },
              },
            },
          },
          responses: {
            201: { description: "Participant created with rank and unique referral link" },
            200: { description: "Existing participant returned idempotently" },
          },
        },
      },
      "/api/v1/waitlist/demo-simulate": {
        post: {
          tags: ["Public Waitlist"],
          summary: "Simulate Demo Referral Jump",
          description: "Credits a sandboxed referral on the live demo campaign and returns recalculated Redis ZSET rank.",
          parameters: [
            { name: "X-Campaign-Key", in: "header", required: true, schema: { type: "string", example: "pk_live_demo_queuejump" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    referralCode: { type: "string", example: "alex82" },
                  },
                  required: ["referralCode"],
                },
              },
            },
          },
          responses: { 200: { description: "Updated rank position and spots jumped" } },
        },
      },
      "/api/v1/waitlist/status/{referralCode}": {
        get: {
          tags: ["Public Waitlist"],
          summary: "Get Participant Rank & Status",
          parameters: [
            { name: "X-Campaign-Key", in: "header", required: true, schema: { type: "string", example: "pk_live_demo_queuejump" } },
            { name: "referralCode", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: { 200: { description: "Live queue position, total participants, and verified referral count" } },
        },
      },
      "/api/v1/waitlist/leaderboard": {
        get: {
          tags: ["Public Waitlist"],
          summary: "Get Public Campaign Leaderboard",
          parameters: [
            { name: "X-Campaign-Key", in: "header", required: true, schema: { type: "string", example: "pk_live_demo_queuejump" } },
            { name: "limit", in: "query", schema: { type: "number", default: 20 } },
          ],
          responses: { 200: { description: "Ranked participants with masked emails and verified referral counts" } },
        },
      },
      "/api/v1/waitlist/verify": {
        get: {
          tags: ["Public Waitlist"],
          summary: "Confirm Double-Opt-In Token (Link)",
          parameters: [{ name: "token", in: "query", required: true, schema: { type: "string" } }],
          responses: { 200: { description: "Email confirmed and referrer rank jumped" } },
        },
        post: {
          tags: ["Public Waitlist"],
          summary: "Confirm Double-Opt-In Token (API)",
          parameters: [{ name: "token", in: "query", required: true, schema: { type: "string" } }],
          responses: { 200: { description: "Email confirmed and referrer rank jumped" } },
        },
      },
    },
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  };
}

swaggerRouter.get("/spec.json", (req: Request, res: Response) => {
  const hostUrl = `${req.protocol}://${req.get("host")}`;
  res.json(getOpenApiSpec(hostUrl));
});

swaggerRouter.get("/", (_req: Request, res: Response) => {
  res.removeHeader("Content-Security-Policy");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <title>QueueJump API Reference</title>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css">
  <style>
    :root {
      --bg: #FAFAFA;
      --surface: #FFFFFF;
      --ink: #0A0A0A;
      --ink-2: #525252;
      --ink-3: #737373;
      --border: rgba(0, 0, 0, 0.08);
      --emerald: #059669;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .qj-topbar {
      position: sticky;
      top: 0;
      z-index: 50;
      height: 58px;
      background: rgba(255, 255, 255, 0.92);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border);
    }
    .qj-topbar-inner {
      max-width: 1080px;
      margin: 0 auto;
      padding: 0 24px;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .qj-brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      color: var(--ink);
      font-weight: 600;
      font-size: 14.5px;
      letter-spacing: -0.02em;
    }
    .qj-brand-sub {
      color: #D4D4D4;
      font-weight: 400;
    }
    .qj-brand-tag {
      color: var(--ink-3);
      font-weight: 500;
      font-size: 13px;
    }
    .qj-nav-right {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .qj-nav-link {
      color: var(--ink-2);
      text-decoration: none;
      font-size: 13px;
      font-weight: 500;
      transition: color 0.15s ease;
    }
    .qj-nav-link:hover { color: var(--ink); }
    .qj-pill {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      font-weight: 500;
      color: #065F46;
      background: #ECFDF5;
      border: 1px solid rgba(16, 185, 129, 0.25);
      padding: 4px 10px;
      border-radius: 999px;
      text-decoration: none;
    }
    .qj-intro {
      max-width: 1080px;
      margin: 28px auto 0;
      padding: 0 24px;
    }
    .qj-intro-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 20px 24px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .qj-intro-card h1 {
      margin: 0 0 4px;
      font-size: 18px;
      font-weight: 600;
      letter-spacing: -0.02em;
      color: var(--ink);
    }
    .qj-intro-card p {
      margin: 0;
      font-size: 13px;
      color: var(--ink-3);
    }
    .qj-intro-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11.5px;
      color: var(--ink-2);
    }
    .qj-chip {
      background: #FAFAFA;
      border: 1px solid var(--border);
      padding: 5px 10px;
      border-radius: 8px;
    }

    /* Clean Light Editorial Swagger Overrides */
    .swagger-ui .topbar { display: none; }
    .swagger-ui {
      font-family: 'Plus Jakarta Sans', sans-serif !important;
      max-width: 1080px;
      margin: 0 auto;
      padding: 8px 24px 64px;
      color: var(--ink);
    }
    .swagger-ui .wrapper { padding: 0; }
    .swagger-ui .info { margin: 20px 0 18px; }
    .swagger-ui .info .title {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 700;
      letter-spacing: -0.025em;
      color: var(--ink);
    }
    .swagger-ui .info p,
    .swagger-ui .info li {
      font-size: 13.5px;
      color: var(--ink-2);
    }
    .swagger-ui .scheme-container {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      box-shadow: 0 1px 2px rgba(0,0,0,0.02);
      padding: 16px 20px;
      margin-bottom: 20px;
    }
    .swagger-ui .opblock-tag {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 15px;
      font-weight: 600;
      letter-spacing: -0.015em;
      color: var(--ink);
      border-bottom: 1px solid var(--border);
      padding: 12px 4px;
      margin: 22px 0 10px;
    }
    .swagger-ui .opblock-tag small {
      font-size: 12.5px;
      font-weight: 400;
      color: var(--ink-3);
      margin-left: 10px;
    }
    .swagger-ui .opblock {
      background: var(--surface);
      border: 1px solid var(--border) !important;
      border-radius: 12px;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.025);
      margin: 0 0 10px;
      overflow: hidden;
    }
    .swagger-ui .opblock .opblock-summary {
      padding: 10px 14px;
      border-color: var(--border);
    }
    .swagger-ui .opblock .opblock-summary-method {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      font-weight: 600;
      border-radius: 7px;
      min-width: 66px;
      padding: 5px 10px;
    }
    .swagger-ui .opblock.opblock-post .opblock-summary-method { background: #059669; }
    .swagger-ui .opblock.opblock-get .opblock-summary-method { background: #0A0A0A; }
    .swagger-ui .opblock.opblock-patch .opblock-summary-method { background: #D97706; }
    .swagger-ui .opblock.opblock-delete .opblock-summary-method { background: #DC2626; }
    .swagger-ui .opblock .opblock-summary-path {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12.5px;
      font-weight: 500;
      color: var(--ink);
    }
    .swagger-ui .opblock .opblock-summary-description {
      font-size: 12.5px;
      color: var(--ink-3);
    }
    .swagger-ui .btn.authorize {
      color: #059669;
      border-color: #059669;
      border-radius: 8px;
      font-weight: 600;
    }
    .swagger-ui .btn.authorize svg { fill: #059669; }
    .swagger-ui .btn.execute {
      background: #0A0A0A !important;
      border-color: #0A0A0A !important;
      color: #FFFFFF !important;
      border-radius: 8px;
      font-weight: 500;
    }
    .swagger-ui select,
    .swagger-ui input[type=text],
    .swagger-ui textarea {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      border-radius: 8px;
      border-color: rgba(0,0,0,0.14);
    }
    .swagger-ui .microlight {
      font-family: 'JetBrains Mono', monospace !important;
      font-size: 12px !important;
      border-radius: 10px !important;
      background: #121214 !important;
      color: #E4E4E7 !important;
      padding: 12px 14px !important;
    }
  </style>
</head>
<body>
  <header class="qj-topbar">
    <div class="qj-topbar-inner">
      <a class="qj-brand" href="${env.APP_URL}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#0A0A0A"/>
          <path d="M7 9.5C7 7.567 8.567 6 10.5 6H13.5C15.433 6 17 7.567 17 9.5V12.5C17 14.433 15.433 16 13.5 16H10.5C8.567 16 7 14.433 7 12.5V9.5Z" stroke="#10B981" stroke-width="2"/>
          <path d="M13.5 13.5L17.5 17.5" stroke="#10B981" stroke-width="2" stroke-linecap="round"/>
        </svg>
        <span>QueueJump</span>
        <span class="qj-brand-sub">/</span>
        <span class="qj-brand-tag">API Reference</span>
      </a>
      <nav class="qj-nav-right">
        <a class="qj-nav-link" href="${env.APP_URL}/dashboard">Dashboard</a>
        <a class="qj-nav-link" href="/api/docs/spec.json" target="_blank" rel="noopener">OpenAPI JSON</a>
        <span class="qj-pill">v1.2.0 • OpenAPI 3.0</span>
      </nav>
    </div>
  </header>

  <section class="qj-intro">
    <div class="qj-intro-card">
      <div>
        <h1>Developer &amp; Webhook Reference</h1>
        <p>Use public campaign keys (<code>pk_live_...</code>) for embeds and Bearer JWTs for tenant automation.</p>
      </div>
      <div class="qj-intro-meta">
        <span class="qj-chip">Header: X-Campaign-Key</span>
        <span class="qj-chip">Auth: Bearer JWT</span>
        <span class="qj-chip">Webhooks: X-QueueJump-Signature (HMAC-SHA256)</span>
      </div>
    </div>
  </section>

  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.onload = function() {
      SwaggerUIBundle({
        url: "/api/docs/spec.json",
        dom_id: '#swagger-ui',
        deepLinking: true,
        docExpansion: "list",
        defaultModelsExpandDepth: 1,
        presets: [
          SwaggerUIBundle.presets.apis,
          SwaggerUIBundle.SwaggerUIStandalonePreset
        ],
        layout: "BaseLayout"
      });
    };
  </script>
</body>
</html>`;

  res.send(html);
});
