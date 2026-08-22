import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { briefDemandSignalsHandler, validateSignalBriefInput } from "@/lib/signal-brief.server";

export const briefDemandSignals = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(validateSignalBriefInput)
  .handler(briefDemandSignalsHandler);
