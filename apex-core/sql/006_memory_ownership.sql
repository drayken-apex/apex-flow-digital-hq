-- Memories belong to their author; identical text from two people is not one record.
BEGIN;
DROP INDEX IF EXISTS public.yui_memory_identity_idx;
CREATE UNIQUE INDEX IF NOT EXISTS yui_memory_owner_identity_idx
  ON public.yui_memory (kind, subject, content_digest, user_id) NULLS NOT DISTINCT;
COMMIT;
