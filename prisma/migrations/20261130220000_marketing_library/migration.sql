CREATE TABLE IF NOT EXISTS "MarketingLibraryOverride" (
 "projectId" text NOT NULL,
 "driveId" text NOT NULL,
 "hidden" boolean NOT NULL DEFAULT false,
 "asset" jsonb,
 "updatedAt" timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY ("projectId","driveId"),
 CHECK ("asset" IS NULL OR jsonb_typeof("asset")='object')
);
INSERT INTO "MarketingLibraryOverride" ("projectId","driveId","hidden") VALUES ('vida','1GDPqcCAM8qzrnIoHiy43TXbCGiI5lWnz',true) ON CONFLICT ("projectId","driveId") DO NOTHING;
