-- Add otherDifficulties column to UserSettings
ALTER TABLE "UserSettings" ADD COLUMN IF NOT EXISTS "otherDifficulties" text;
