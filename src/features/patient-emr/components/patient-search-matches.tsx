"use client";

import { Button } from "@/components/ui/button";
import { ChevronRight, FileSearch, Phone, UsersRound } from "lucide-react";
import { formatThaiDate } from "../formatters";
import type { PatientSearchMatch } from "../model";

export function PatientSearchMatches({
  matches,
  formAction,
  pending,
}: {
  matches: PatientSearchMatch[];
  formAction: (formData: FormData) => void;
  pending: boolean;
}) {
  if (!matches.length) return null;

  return (
    <section
      aria-labelledby="emr-matches-title"
      className="overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-sm"
    >
      <header className="flex items-start gap-3 border-b border-primary/10 bg-linear-to-r from-muted/65 to-card px-4 py-4 sm:px-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <UsersRound className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2
            id="emr-matches-title"
            className="text-base font-bold tracking-tight sm:text-lg"
          >
            เลือกผู้ป่วยที่ต้องการเปิดเวชระเบียน
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            พบผู้ป่วยตรงตามคำค้นหา {matches.length.toLocaleString("th-TH")} ราย
            กรุณาตรวจสอบ HN และวันเกิดก่อนเลือก
          </p>
        </div>
      </header>

      <div className="grid gap-2.5 p-4 sm:p-5 md:grid-cols-2">
        {matches.map((match) => (
          <form key={match.hn} action={formAction}>
            <input type="hidden" name="query" value={match.hn} />
            <Button
              type="submit"
              variant="outline"
              disabled={pending}
              className="group h-auto w-full justify-start gap-3 rounded-xl border-primary/12 bg-background/60 p-3.5 text-start whitespace-normal hover:border-primary/30 hover:bg-muted/50"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <FileSearch className="size-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-foreground">
                  {match.name}
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
                  <span className="font-medium text-primary">
                    HN {match.hn}
                  </span>
                  {match.sex && <span>· {match.sex}</span>}
                  {match.birthDate && (
                    <span>· เกิด {formatThaiDate(match.birthDate)}</span>
                  )}
                  {match.phone && (
                    <span className="inline-flex items-center gap-1 text-foreground/85">
                      · <Phone aria-hidden="true" className="size-3 shrink-0 text-primary" />
                      {match.phone}
                    </span>
                  )}
                </span>
              </span>
              <ChevronRight
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
              />
            </Button>
          </form>
        ))}
      </div>
    </section>
  );
}
