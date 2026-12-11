import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getSearchMonths } from "@/features/palliative/lib/search-dates";
import { roleLabels } from "@/features/profile/profile-data";
import { requireSession } from "@/lib/auth/session";
import { formatBuddhistDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  CalendarDays,
  CircleAlert,
  Clock3,
  FileHeart,
  House,
  ScanLine,
  Search,
  UsersRound,
} from "lucide-react";
import { io } from "next/cache";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import {
  getRegistryCategories,
  registryAccentStyles,
  registryGroups,
} from "./workspace-navigation";
import {
  getWorkspaceOverviewMetrics,
  type WorkspaceOverviewMetrics,
} from "./workspace-overview-queries";
import { WorkspaceRegistryChart } from "./workspace-registry-chart";

const numberFormat = new Intl.NumberFormat("th-TH");

function OverviewLiveSkeleton() {
  return (
    <div className="space-y-5 sm:space-y-6" role="status">
      <span className="sr-only">กำลังโหลดข้อมูลสรุปจาก HOSxP</span>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="flex items-center gap-3.5 rounded-2xl border border-primary/10 bg-card p-4"
          >
            <Skeleton className="size-11 shrink-0 rounded-xl bg-primary/10" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-7 w-24 bg-primary/15" />
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-primary/10 bg-card p-5">
        <Skeleton className="h-5 w-60 bg-primary/15" />
        <Skeleton className="mt-2 h-3.5 w-72 max-w-full" />
        <Skeleton className="mt-5 h-68 w-full rounded-xl" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-5 w-44" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="space-y-4 rounded-2xl border border-primary/10 bg-card p-4"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-xl bg-primary/10" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-40" />
                </div>
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-9 flex-1 rounded-xl" />
                <Skeleton className="h-9 w-24 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function RegistryLauncherGrid({
  metrics,
}: {
  metrics: WorkspaceOverviewMetrics | null;
}) {
  const categories = getRegistryCategories(registryGroups);

  return (
    <section aria-labelledby="workspace-registries-title" className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="workspace-registries-title"
            className="text-lg font-bold tracking-tight text-foreground sm:text-xl"
          >
            ทางลัดเข้าทะเบียนและรายงานทั้งหมด
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            เลือกเปิดทะเบียนผู้ป่วยหรือระบบรายงานได้ทันทีใน 1 คลิก
          </p>
        </div>
        <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-primary tabular-nums">
          ทั้งหมด {registryGroups.length} ระบบ
        </span>
      </div>

      <div className="space-y-6">
        {categories.map(({ category, groups }) => (
          <div key={category} className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground">
              {category}
            </h3>
            <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
              {groups.map((group) => {
                const accent = registryAccentStyles[group.accent];
                const Icon = group.icon;
                const count = metrics?.countsByRegistry[group.id];
                const isCt = group.id === "ct-scan";

                return (
                  <article
                    key={group.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-primary/12 bg-card p-4 shadow-xs transition-colors hover:border-primary/25"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span
                          className={cn(
                            "grid size-10 shrink-0 place-items-center rounded-xl",
                            accent.iconBox,
                          )}
                        >
                          <Icon aria-hidden="true" className="size-5" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h4 className="truncate text-sm font-bold text-foreground sm:text-base">
                              {group.label}
                            </h4>
                            {group.code && (
                              <span
                                className={cn(
                                  "shrink-0 rounded-md border px-1.5 py-0.5 text-[0.65rem] leading-none font-semibold",
                                  accent.badge,
                                )}
                              >
                                {group.code}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {group.thaiLabel}
                          </p>
                        </div>
                      </div>

                      {count !== undefined && (
                        <span className="shrink-0 rounded-lg bg-muted/65 px-2.5 py-1 text-xs font-bold text-primary tabular-nums">
                          {numberFormat.format(count)}{" "}
                          <span className="font-medium text-muted-foreground">
                            {isCt ? "รายการ" : "ราย"}
                          </span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-primary/8 pt-3">
                      {group.links.map((link, index) => {
                        const LinkIcon = link.icon;
                        const primaryLink = index === 0;
                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            className={buttonVariants({
                              variant: primaryLink ? "default" : "outline",
                              size: "sm",
                              className: cn(
                                "h-9 gap-1.5 rounded-xl px-3 text-xs font-semibold",
                                primaryLink
                                  ? "flex-1 shadow-xs shadow-primary/15"
                                  : "border-primary/15 bg-background/60 text-foreground hover:bg-muted",
                              ),
                            })}
                          >
                            <LinkIcon aria-hidden="true" className="size-3.5" />
                            {link.label}
                          </Link>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

async function WorkspaceLiveOverview({
  startDate,
  endDate,
}: {
  startDate: string;
  endDate: string;
}) {
  const metrics = await getWorkspaceOverviewMetrics(startDate, endDate).catch(
    () => null,
  );

  const visitedRate =
    metrics && metrics.totalTargetPatients > 0
      ? Math.round(
          (metrics.visitedTargetPatients / metrics.totalTargetPatients) * 100,
        )
      : 0;

  return (
    <div className="space-y-5 sm:space-y-6">
      {metrics ? (
        <>
          {/* 4 Monthly KPI Cards */}
          <section aria-label="สรุปตัวเลขเดือนนี้">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="flex items-start gap-3.5 rounded-2xl border border-primary/15 bg-card p-4 shadow-xs">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <UsersRound aria-hidden="true" className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    ผู้ป่วยในทะเบียนเดือนนี้
                  </p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {numberFormat.format(metrics.totalTargetPatients)}{" "}
                    <span className="text-xs font-medium text-muted-foreground">
                      ราย
                    </span>
                  </p>
                  <p className="mt-1 text-[0.7rem] text-muted-foreground">
                    รวม 7 ทะเบียน (HN ไม่ซ้ำ)
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-primary/10 bg-card p-4 shadow-xs">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-healthcare/12 text-healthcare">
                  <House aria-hidden="true" className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    การเยี่ยมบ้านเดือนนี้
                  </p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {numberFormat.format(metrics.totalHomeVisits)}{" "}
                    <span className="text-xs font-medium text-muted-foreground">
                      ครั้ง
                    </span>
                  </p>
                  <p className="mt-1 text-[0.7rem] text-muted-foreground">
                    บันทึกบริการชุมชนใน HOSxP
                  </p>
                </div>
              </div>

              <Link
                href="/action-queue"
                className="group flex items-start gap-3.5 rounded-2xl border border-primary/10 bg-card p-4 shadow-xs transition-colors hover:border-primary/25 hover:bg-muted/25"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary/12 text-secondary">
                  <Clock3 aria-hidden="true" className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    รอติดตามเยี่ยมบ้านเดือนนี้
                  </p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {numberFormat.format(metrics.unvisitedTargetPatients)}{" "}
                    <span className="text-xs font-medium text-muted-foreground">
                      ราย
                    </span>
                  </p>
                  <p className="mt-1 text-[0.7rem] font-medium text-primary tabular-nums">
                    เยี่ยมแล้ว {numberFormat.format(metrics.visitedTargetPatients)}{" "}
                    ราย ({visitedRate}%) · เปิดคิวติดตาม →
                  </p>
                </div>
              </Link>

              <Link
                href="/ct-scan"
                className="group flex items-start gap-3.5 rounded-2xl border border-primary/10 bg-card p-4 shadow-xs transition-colors hover:border-primary/25 hover:bg-muted/25"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent/12 text-accent">
                  <ScanLine aria-hidden="true" className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    ตรวจ CT Scan เดือนนี้
                  </p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {numberFormat.format(metrics.ctScanItems)}{" "}
                    <span className="text-xs font-medium text-muted-foreground">
                      รายการ
                    </span>
                  </p>
                  <p className="mt-1 text-[0.7rem] font-medium text-primary tabular-nums">
                    มูลค่ารวม {numberFormat.format(metrics.ctScanAmount)} บาท
                  </p>
                </div>
              </Link>
            </div>
          </section>

          {/* Recharts Registry Comparison Chart */}
          <WorkspaceRegistryChart
            data={metrics.chartData}
            startDate={metrics.startDate}
            endDate={metrics.endDate}
          />
        </>
      ) : (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-amber-500/25 bg-amber-500/8 px-4 py-3.5 text-sm text-amber-900"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>
            ไม่สามารถดึงตัวเลขสรุปเดือนนี้จาก HOSxP ได้ในขณะนี้
            แต่ยังสามารถเปิดเวชระเบียนและเข้าสู่ทะเบียนแต่ละระบบได้ตามปกติ
          </p>
        </div>
      )}

      {/* Registry Launcher Cards */}
      <RegistryLauncherGrid metrics={metrics} />
    </div>
  );
}

export async function WorkspaceOverview() {
  const { user } = await requireSession();
  await io();
  const { current, today } = getSearchMonths();

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      {/* Hero Greeting + Quick Patient EMR Search */}
      <header className="relative isolate overflow-hidden rounded-2xl border border-primary/15 bg-linear-to-br from-muted via-card to-card p-5 shadow-xs sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute end-0 top-0 -z-10 hidden h-full w-80 opacity-85 mask-[linear-gradient(to_right,transparent,black_55%)] lg:block"
        >
          <Image
            src="/images/branding/Community-Nursing-Home-Visit-1.png"
            alt=""
            fill
            sizes="320px"
            className="object-cover object-right"
          />
        </div>

        <div className="max-w-2xl space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-card/90 px-3 py-1 font-semibold text-primary">
              {roleLabels[user.role]}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-card/80 px-3 py-1 text-muted-foreground">
              <CalendarDays
                aria-hidden="true"
                className="size-3.5 text-primary"
              />
              วันนี้ {formatBuddhistDate(today)}
            </span>
          </div>

          <div>
            <h1 className="text-2xl leading-tight font-bold tracking-tight text-foreground sm:text-3xl">
              สวัสดี, {user.name}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              ศูนย์รวมงานสุขภาพชุมชน โรงพยาบาลอรัญประเทศ —
              ค้นหาเวชระเบียนผู้ป่วย ติดตามยอดผู้ป่วยประจำเดือน
              และเข้าถึงทุกทะเบียนได้จากหน้านี้
            </p>
          </div>

          {/* Quick EMR Search Form -> hands off to /patient-emr?q= */}
          <form
            action="/patient-emr"
            method="get"
            aria-label="ค้นหาเวชระเบียนผู้ป่วยด่วน"
            className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
          >
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">
                ค้นหาเวชระเบียนผู้ป่วยด้วย HN, เลขบัตร 13 หลัก หรือชื่อ-นามสกุล
              </span>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-primary/75"
              />
              <input
                type="search"
                name="q"
                required
                maxLength={100}
                autoComplete="off"
                placeholder="ค้นหาเวชระเบียนด่วน (HN, เลขบัตร 13 หลัก หรือชื่อ-นามสกุล)…"
                className="h-12 w-full rounded-xl border border-primary/20 bg-card/95 ps-10 pe-3 text-sm text-foreground shadow-xs outline-none transition-colors placeholder:text-muted-foreground hover:border-primary/35 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15"
              />
            </label>
            <button
              type="submit"
              className={buttonVariants({
                size: "lg",
                className:
                  "h-12 gap-2 rounded-xl px-5 shadow-md shadow-primary/20 sm:shrink-0",
              })}
            >
              <FileHeart aria-hidden="true" className="size-4" />
              เปิด EMR
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
          </form>
        </div>
      </header>

      {/* Live Monthly Snapshot + Chart + Registry Launcher */}
      <Suspense fallback={<OverviewLiveSkeleton />}>
        <WorkspaceLiveOverview startDate={current.startDate} endDate={today} />
      </Suspense>
    </section>
  );
}
