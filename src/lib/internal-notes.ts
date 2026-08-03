import { supabase } from "@/integrations/supabase/client";

/**
 * Internal staff notes are not readable through normal table access — the
 * `internal_notes` column is revoked from API roles so customers can never see
 * it. Staff read/write it through these owner/admin-only database helpers.
 */
export type InternalNotesTable =
  | "capability_pricing"
  | "discoveries"
  | "organization_projects"
  | "pricing_requests"
  | "recommendations";

const EXPLICIT_SELECT: Record<InternalNotesTable, string> = {
  capability_pricing:
    "id, capability_id, pricing_type, starting_price, monthly_price, setup_price, custom_required, build_transfer_available, build_relationship_available, notes, created_at, updated_at",
  discoveries:
    "id, organization_id, status, scheduled_at, completed_at, assigned_employee_id, flow_pillar, goals, challenges, current_technology, areas_of_improvement, budget_range, timeline_preference, relationship_preference, summary, created_by, created_at, updated_at",
  organization_projects:
    "id, organization_id, name, description, status, start_date, target_date, completed_at, created_at, updated_at, priority, project_type, flow_pillar, created_by",
  pricing_requests:
    "id, organization_id, capability_id, status, message, converted_project_id, requested_by, created_at, updated_at",
  recommendations:
    "id, organization_id, discovery_id, roadmap_id, area_of_improvement, title, summary, reason, priority, status, converted_project_id, created_by, created_at, updated_at",
};

/** Column list to use instead of `*` for tables that hold internal notes. */
export function safeColumns(table: InternalNotesTable) {
  return EXPLICIT_SELECT[table];
}

export async function getInternalNotes(table: InternalNotesTable, id: string) {
  const { data, error } = await (supabase.rpc as any)("staff_get_internal_notes", {
    _table: table,
    _id: id,
  });
  if (error) return "";
  return (data as string | null) ?? "";
}

export async function setInternalNotes(table: InternalNotesTable, id: string, notes: string) {
  const { error } = await (supabase.rpc as any)("staff_set_internal_notes", {
    _table: table,
    _id: id,
    _notes: notes || null,
  });
  if (error) throw new Error("Couldn't save internal notes. Please try again.");
}
