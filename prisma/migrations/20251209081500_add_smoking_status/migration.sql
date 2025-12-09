-- Add smokingStatus column to UserSettings
ALTER TABLE "UserSettings" ADD COLUMN IF NOT EXISTS "smokingStatus" text;
