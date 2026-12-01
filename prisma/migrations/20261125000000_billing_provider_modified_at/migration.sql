-- AlterTable
ALTER TABLE "BillingSubscription" ADD COLUMN "currentPeriodStart" TIMESTAMP(3),
ADD COLUMN "providerModifiedAt" TIMESTAMP(3);
