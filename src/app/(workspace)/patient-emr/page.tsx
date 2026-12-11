import { resolvePatientEmrQuery } from "@/features/patient-emr/actions";
import { PatientEmrViewer } from "@/features/patient-emr/components/patient-emr-viewer";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "เวชระเบียนผู้ป่วย (Patient EMR)",
};

export default async function PatientEmrPage({
  searchParams,
}: PageProps<"/patient-emr">) {
  await requireSession();
  const params = await searchParams;
  const rawQ = Array.isArray(params.q) ? params.q[0] : params.q;
  const initialQuery = typeof rawQ === "string" ? rawQ.trim() : "";
  const initialState = initialQuery
    ? await resolvePatientEmrQuery(initialQuery)
    : undefined;

  return (
    <PatientEmrViewer
      key={initialQuery || "default"}
      initialQuery={initialQuery}
      initialState={initialState}
    />
  );
}
