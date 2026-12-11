import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  Clock3,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import { formatThaiDate } from "../formatters";
import type { PatientEmrSafetySignal } from "../model";

const signalStyles: Record<
  PatientEmrSafetySignal["type"],
  { label: string; icon: LucideIcon; iconClass: string; badgeClass: string }
> = {
  adr: {
    label: "ADR",
    icon: AlertTriangle,
    iconClass: "bg-amber-500/15 text-amber-700",
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-800",
  },
  allergy: {
    label: "แพ้ยา",
    icon: ShieldAlert,
    iconClass: "bg-destructive/12 text-destructive",
    badgeClass: "border-destructive/25 bg-destructive/10 text-destructive",
  },
};

export function PatientSafetySignals({
  signals,
}: {
  signals: PatientEmrSafetySignal[];
}) {
  if (!signals.length) return null;

  return (
    <section
      id="patient-safety-signals"
      aria-labelledby="safety-signals-title"
      className="scroll-mt-20 overflow-hidden rounded-2xl border border-destructive/20 bg-card shadow-sm"
    >
      <header className="flex items-start gap-3 border-b border-destructive/15 bg-destructive/5 px-4 py-4 sm:px-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-destructive/12 text-destructive">
          <ShieldAlert className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3
            id="safety-signals-title"
            className="text-base font-bold tracking-tight text-foreground sm:text-lg"
          >
            ประวัติแพ้ยาและอาการไม่พึงประสงค์ (Allergy / ADR)
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            ข้อมูลเฝ้าระวังจาก HOSxP ที่ควรตรวจสอบก่อนสั่งจ่ายยาหรือให้การรักษา
          </p>
        </div>
      </header>

      <div className="grid gap-3 p-4 sm:p-5 md:grid-cols-2">
        {signals.map((event, index) => {
          const style = signalStyles[event.type];
          const Icon = style.icon;
          const eventKey =
            event.id && event.id !== "null"
              ? event.id
              : `${event.type}:${event.date}:${index}`;

          return (
            <article
              key={eventKey}
              className="rounded-xl border border-primary/10 bg-background/60 p-4"
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-xl",
                    style.iconClass,
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-semibold text-foreground">
                      {event.title}
                    </h4>
                    <span
                      className={cn(
                        "inline-flex rounded-md border px-2 py-0.5 text-[0.6875rem] leading-none font-semibold",
                        style.badgeClass,
                      )}
                    >
                      {style.label}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {event.detail}
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock3 className="size-3.5" aria-hidden="true" />
                    {formatThaiDate(event.date)}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
