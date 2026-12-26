-- CreateEnum
CREATE TYPE "EnvelopeStatus" AS ENUM ('DRAFT', 'AWAITING_ZEC', 'SWAPPING', 'READY', 'EMPTY', 'EXPIRED', 'RETURNED', 'FAILED');

-- CreateEnum
CREATE TYPE "ClaimStatus" AS ENUM ('RESERVED', 'SENT', 'CONFIRMED', 'FAILED');

-- CreateTable
CREATE TABLE "Envelope" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "chainId" INTEGER NOT NULL,
    "address" TEXT NOT NULL,
    "ownerAddress" TEXT NOT NULL,
    "salt" TEXT NOT NULL,
    "shareAmount" TEXT NOT NULL,
    "shares" INTEGER NOT NULL,
    "expiry" TIMESTAMP(3) NOT NULL,
    "design" TEXT NOT NULL,
    "fromName" TEXT,
    "message" TEXT,
    "status" "EnvelopeStatus" NOT NULL DEFAULT 'DRAFT',
    "showProof" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Envelope_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Claim" (
    "id" TEXT NOT NULL,
    "envelopeId" TEXT NOT NULL,
    "claimantHash" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "status" "ClaimStatus" NOT NULL DEFAULT 'RESERVED',
    "txHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Claim_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Swap" (
    "id" TEXT NOT NULL,
    "envelopeId" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "depositAddress" TEXT NOT NULL,
    "quote" JSONB NOT NULL,
    "status" TEXT NOT NULL,
    "simulated" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Swap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Receipt" (
    "id" TEXT NOT NULL,
    "envelopeId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "chain" TEXT NOT NULL,
    "txHash" TEXT NOT NULL,
    "explorerUrl" TEXT NOT NULL,
    "isPublic" BOOLEAN NOT NULL,
    "amount" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Receipt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Envelope_slug_key" ON "Envelope"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Envelope_address_key" ON "Envelope"("address");

-- CreateIndex
CREATE UNIQUE INDEX "Claim_txHash_key" ON "Claim"("txHash");

-- CreateIndex
CREATE UNIQUE INDEX "Claim_envelopeId_claimantHash_key" ON "Claim"("envelopeId", "claimantHash");

-- CreateIndex
CREATE UNIQUE INDEX "Claim_envelopeId_recipient_key" ON "Claim"("envelopeId", "recipient");

-- CreateIndex
CREATE UNIQUE INDEX "Swap_depositAddress_key" ON "Swap"("depositAddress");

-- CreateIndex
CREATE UNIQUE INDEX "Receipt_chain_txHash_kind_key" ON "Receipt"("chain", "txHash", "kind");

-- AddForeignKey
ALTER TABLE "Claim" ADD CONSTRAINT "Claim_envelopeId_fkey" FOREIGN KEY ("envelopeId") REFERENCES "Envelope"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Swap" ADD CONSTRAINT "Swap_envelopeId_fkey" FOREIGN KEY ("envelopeId") REFERENCES "Envelope"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receipt" ADD CONSTRAINT "Receipt_envelopeId_fkey" FOREIGN KEY ("envelopeId") REFERENCES "Envelope"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
