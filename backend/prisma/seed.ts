import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import Redis from "ioredis";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

const DEMO_PARTICIPANTS = [
  { email: "nadia@vercel.com", code: "nadia-01", referrals: 4, offsetHours: 96, status: "ADMITTED" as const },
  { email: "devon@linear.app", code: "devon-02", referrals: 3, offsetHours: 84, status: "ADMITTED" as const },
  { email: "maya@raycast.com", code: "maya-03", referrals: 3, offsetHours: 72, status: "VERIFIED" as const },
  { email: "lucas@stripe.com", code: "lucas-04", referrals: 2, offsetHours: 60, status: "VERIFIED" as const },
  { email: "sarah@acme.dev", code: "sarah-05", referrals: 2, offsetHours: 54, status: "VERIFIED" as const },
  { email: "liam@supabase.io", code: "liam-06", referrals: 1, offsetHours: 48, status: "VERIFIED" as const },
  { email: "elena@figma.com", code: "elena-07", referrals: 1, offsetHours: 36, status: "VERIFIED" as const },
  { email: "omar@resend.com", code: "omar-08", referrals: 1, offsetHours: 24, status: "VERIFIED" as const },
  { email: "priya@planetscale.com", code: "priya-09", referrals: 0, offsetHours: 18, status: "VERIFIED" as const },
  { email: "noah@clerk.com", code: "noah-10", referrals: 0, offsetHours: 12, status: "VERIFIED" as const },
  { email: "hana@loops.so", code: "hana-11", referrals: 0, offsetHours: 8, status: "VERIFIED" as const },
  { email: "eli@cal.com", code: "eli-12", referrals: 0, offsetHours: 5, status: "VERIFIED" as const },
  { email: "zara@fly.io", code: "zara-13", referrals: 0, offsetHours: 3, status: "VERIFIED" as const },
  { email: "theo@turso.tech", code: "theo-14", referrals: 0, offsetHours: 1, status: "PENDING" as const },
];

async function main() {
  console.log("Seeding QueueJump database...");

  // 1. Demo Tenant
  const demoEmail = "demo@queuejump.dev";
  const passwordHash = await bcrypt.hash("demopassword123", 10);

  const tenant = await prisma.tenant.upsert({
    where: { email: demoEmail },
    update: {},
    create: {
      name: "QueueJump Demo Founder",
      email: demoEmail,
      passwordHash,
    },
  });

  console.log(`Demo tenant ready: ${tenant.email} (${tenant.id})`);

  // 2. Demo Campaign for Interactive Hero Playground
  const demoPublicKey = "pk_live_demo_queuejump";
  const demoSecretKey = "sk_live_demo_secret_key_queuejump_2026";
  const demoSecretKeyHash = crypto.createHash("sha256").update(demoSecretKey).digest("hex");

  const milestones = [
    { count: 3, reward: "Priority Early Access" },
    { count: 5, reward: "Free Pro Tier for 1 Year" },
    { count: 10, reward: "Founder Swag Box + Lifetime VIP" },
  ];

  const campaign = await prisma.campaign.upsert({
    where: { publicKey: demoPublicKey },
    update: {
      isDemo: true,
      milestonesJson: JSON.stringify(milestones),
    },
    create: {
      tenantId: tenant.id,
      name: "QueueJump Cloud Beta (Live Playground)",
      publicKey: demoPublicKey,
      secretKeyHash: demoSecretKeyHash,
      webhookSecret: "whsec_demo_signature_secret_test",
      referralBonusSec: 86400, // 24 hours per verified referral
      milestonesJson: JSON.stringify(milestones),
      isDemo: true,
    },
  });

  // 3. Seed realistic demo waitlist queue & sync Redis ZSET
  const now = Date.now();

  // Clean up previous demo simulation rows so re-seeding keeps the demo queue crisp
  await prisma.participant.deleteMany({
    where: {
      campaignId: campaign.id,
      OR: [
        { rawEmail: { endsWith: "@devtest.internal" } },
        { canonicalEmail: "alex@buildspace.so" },
      ],
    },
  });

  for (const p of DEMO_PARTICIPANTS) {
    const joinedAt = new Date(now - p.offsetHours * 3600 * 1000);
    await prisma.participant.upsert({
      where: {
        campaignId_canonicalEmail: {
          campaignId: campaign.id,
          canonicalEmail: p.email,
        },
      },
      update: {},
      create: {
        campaignId: campaign.id,
        rawEmail: p.email,
        canonicalEmail: p.email,
        referralCode: p.code,
        status: p.status,
        verifiedReferrals: p.referrals,
        ipAddress: "127.0.0.1",
        joinedAt,
        verifiedAt: p.status === "PENDING" ? null : joinedAt,
      },
    });
  }

  // Sync Redis leaderboard scores from PostgreSQL for demo campaign
  const redisUrl = (process.env.REDIS_URL || "redis://localhost:6379").trim();
  const redis = new Redis(redisUrl, {
    maxRetriesPerRequest: 2,
    connectTimeout: 4000,
    ...(redisUrl.startsWith("rediss://") ? { tls: { rejectUnauthorized: false } } : {}),
  });

  try {
    const allParticipants = await prisma.participant.findMany({
      where: { campaignId: campaign.id },
      select: { id: true, joinedAt: true, verifiedReferrals: true },
    });
    const leaderboardKey = `campaign:${campaign.id}:leaderboard`;
    const pipeline = redis.pipeline();
    pipeline.del(leaderboardKey);
    pipeline.del(`campaign:pk:${campaign.publicKey}`);
    for (const row of allParticipants) {
      const joinedSec = Math.floor(row.joinedAt.getTime() / 1000);
      const score = joinedSec - row.verifiedReferrals * campaign.referralBonusSec;
      pipeline.zadd(leaderboardKey, score, row.id);
    }
    await pipeline.exec();
    console.log(`Synced ${allParticipants.length} participants to Redis (${leaderboardKey}).`);
  } finally {
    await redis.quit();
  }

  console.log(`Demo campaign ready: ${campaign.name}`);
  console.log(`  Public Key: ${campaign.publicKey}`);
  console.log(`  Campaign ID: ${campaign.id}`);
  console.log("Seeding completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
