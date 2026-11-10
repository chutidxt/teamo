import { LoadingState } from "@/components/ui/state";

export default function LoadingApplicantBoard() {
  return <section className="flex flex-col gap-6"><h1 className="text-3xl font-bold">Applicant Board</h1><LoadingState label="Loading applicants..." /></section>;
}
