import { requireRole } from "@/lib/auth/authorization";
import { StudentAssessmentResult } from "@/components/assessments/student-assessment-result";

type Props = { params: Promise<{ attemptId: string }> };

export default async function StudentAssessmentResultPage({ params }: Props) {
  await requireRole(["student"]);
  const { attemptId } = await params;
  return <StudentAssessmentResult attemptId={attemptId} />;
}
