-- CreateTable
CREATE TABLE "acquisition_attribution" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "utmTerm" TEXT,
    "utmContent" TEXT,
    "ref" TEXT,
    "landingPath" TEXT,
    "firstSeenAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "acquisition_attribution_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "acquisition_attribution_userId_key" ON "acquisition_attribution"("userId");

-- CreateIndex
CREATE INDEX "acquisition_attribution_createdAt_idx" ON "acquisition_attribution"("createdAt");

-- AddForeignKey
ALTER TABLE "acquisition_attribution" ADD CONSTRAINT "acquisition_attribution_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
