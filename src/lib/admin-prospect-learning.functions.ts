import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getLearningReportHandler } from "@/lib/prospect-learning.server";

export const getProspectLearning = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(getLearningReportHandler);
