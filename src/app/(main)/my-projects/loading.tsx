import { LoadingState } from "@/components/ui/state";

export default function LoadingMyProjects() {
  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">My Projects</h1>
      <LoadingState label="กำลังโหลดโปรเจกต์ของคุณ..." />
    </section>
  );
}
