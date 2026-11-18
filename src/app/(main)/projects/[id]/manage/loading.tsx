import { LoadingState } from "@/components/ui/state";

export default function LoadingManageProject() {
  return <section className="flex flex-col gap-6"><h1 className="text-3xl font-bold">Manage project</h1><LoadingState label="Loading project..." /></section>;
}
