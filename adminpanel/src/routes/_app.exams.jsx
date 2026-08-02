import { createFileRoute } from "@tanstack/react-router";
import { ExamSchedule } from "@/pages/ExamSchedule";
export const Route = createFileRoute("/_app/exams")({
  head: () => ({
    meta: [
      { title: "Exam Schedule — School Admin Portal" },
      { name: "description", content: "Plan and publish exams per term." },
      { property: "og:title", content: "Exam Schedule — School Admin Portal" },
      {
        property: "og:description",
        content: "Create, edit and publish exams on the academic calendar.",
      },
    ],
  }),
  component: ExamSchedule,
});
