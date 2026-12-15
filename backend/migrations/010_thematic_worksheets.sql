-- Retain existing notes, completion, revisions and the original primary key.
ALTER TABLE biblioteca_thematic_progress
  ADD COLUMN IF NOT EXISTS individual boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS answers jsonb NOT NULL DEFAULT '{}'::jsonb;
