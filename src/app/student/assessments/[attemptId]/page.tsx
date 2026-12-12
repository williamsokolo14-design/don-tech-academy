import { requireRole } from "@/lib/auth/authorization";
import { StudentAttempt } from "@/components/assessments/student-attempt";

type Props = { params: Promise<{ attemptId: string }> };

export default async function StudentAttemptPage({ params }: Props) {
  await requireRole(["student"]);
  const { attemptId } = await params;
  return <StudentAttempt attemptId={attemptId} />;
}
