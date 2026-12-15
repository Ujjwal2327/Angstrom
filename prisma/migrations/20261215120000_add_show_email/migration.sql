-- Public profiles hide the owner's email unless they opt in.
ALTER TABLE "User" ADD COLUMN "showEmail" BOOLEAN NOT NULL DEFAULT false;
