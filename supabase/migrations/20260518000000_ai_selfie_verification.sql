ALTER TABLE check_ins 
ADD COLUMN IF NOT EXISTS match_confidence NUMERIC,
ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'verified';
