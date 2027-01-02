import type { AuthResult } from "@/services/supabase/auth";
import { createGroup } from "@/services/supabase/social";
import { createGroupWirdPlan } from "@/services/supabase/wird";

/** A personal wird is an ordinary private group with one member, so friends can be invited later. */
export async function startSoloWird(input: {
  name: string;
  timezone: string;
  pages: number;
}): Promise<AuthResult<true>> {
  const group = await createGroup({ name: input.name, timezone: input.timezone });
  if (group.error || !group.data) return { data: null, error: group.error ?? "Could not create group." };

  const plan = await createGroupWirdPlan({ groupId: group.data.id, unitType: "pages", targetAmount: input.pages });
  if (plan.error) return { data: null, error: plan.error };

  return { data: true, error: null };
}
