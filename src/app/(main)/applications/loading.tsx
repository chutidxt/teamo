import { LoadingState } from "@/components/ui/state";

export default function LoadingApplications() {
  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">My Applications</h1>
      <LoadingState label="Loading your applications..." />
    </section>
  );
}
