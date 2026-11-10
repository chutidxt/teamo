import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ApplicationsList } from "./applications-list";

export default async function ApplicationsPage() {
  const userId = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("applications")
    .select(`
      application_id, application_status, message, applied_at, accepted_at, rejection_feedback,
      project_positions!inner(positions(position_name), projects!inner(project_id, title))
    `)
    .eq("user_id", userId)
    .neq("project_positions.projects.created_by", userId)
    .order("applied_at", { ascending: false })
    .order("application_id", { ascending: false });

  if (error) {
    return (
      <section className="flex flex-col gap-6">
        <h1 className="text-3xl font-bold">My Applications</h1>
        <Card role="alert">
          <h2 className="font-semibold">Could not load your applications</h2>
          <p className="mt-1 text-sm text-gray-text">Refresh this page to try again.</p>
        </Card>
      </section>
    );
  }

  const applications = data.map((application) => ({
    id: application.application_id,
    projectId: application.project_positions.projects.project_id,
    title: application.project_positions.projects.title,
    position: application.project_positions.positions.position_name,
    status: application.application_status,
    appliedAt: application.applied_at,
    acceptedAt: application.accepted_at,
    message: application.message,
    feedback: application.rejection_feedback,
  }));
  return <ApplicationsList applications={applications} />;
}
