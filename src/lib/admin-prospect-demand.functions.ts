import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { scanProspectDemandHandler, validateDemandScanInput } from "@/lib/prospect-demand.server";

export const scanProspectDemand = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(validateDemandScanInput)
  .handler(scanProspectDemandHandler);
