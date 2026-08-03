import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { enrichProspectContactsHandler, validateProspectEnrichmentInput } from "@/lib/prospect-enrichment.server";

export const enrichProspectContacts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(validateProspectEnrichmentInput)
  .handler(enrichProspectContactsHandler);