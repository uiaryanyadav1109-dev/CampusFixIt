-- AlterTable
ALTER TABLE "Location" ADD COLUMN     "areaType" TEXT,
ADD COLUMN     "coordinatesVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "longitude" DOUBLE PRECISION,
ADD COLUMN     "verifiedAt" TIMESTAMP(3),
ADD COLUMN     "verifiedById" TEXT;

-- CreateIndex
CREATE INDEX "Location_coordinatesVerified_idx" ON "Location"("coordinatesVerified");
