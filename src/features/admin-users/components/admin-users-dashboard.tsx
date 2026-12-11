"use client";

import { Button } from "@/components/ui/button";
import {
  DataTable,
  SortableHeader,
  type DataTableColumnDef,
  type DataTableFacetFilter,
} from "@/components/ui/data-table";
import { ProfileAvatar } from "@/features/profile/profile-avatar";
import { roleLabels } from "@/features/profile/profile-data";
import { formatBuddhistDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Menu } from "@base-ui/react/menu";
import {
  Activity,
  Check,
  Fingerprint,
  KeyRound,
  LockKeyhole,
  MoreHorizontal,
  Phone,
  RefreshCw,
  Shield,
  ShieldCheck,
  Trash2,
  UserCog,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import type { UserRole } from "../../../../prisma/generated/enums";
import {
  providerLabels,
  type AdminUserRecord,
  type AdminUsersDashboardData,
} from "../types";
import {
  CreateUserDialog,
  DeleteUserDialog,
  EditUserDialog,
  ResetPasswordDialog,
  SecuritySessionsDialog,
} from "./admin-user-dialogs";

const numberFormat = new Intl.NumberFormat("th-TH");

type UserTableRow = AdminUserRecord & {
  primaryAuthFilter: "oauth" | "credential";
  onlineKey: "online" | "offline";
  sessionCount: number;
};

const roleBadgeStyles: Record<UserRole, string> = {
  admin: "border-primary/25 bg-primary/12 text-primary",
  doctor: "border-healthcare/25 bg-healthcare/12 text-healthcare",
  nurse: "border-accent/25 bg-accent/12 text-accent",
  user: "border-primary/12 bg-muted text-muted-foreground",
};

function maskNationalId(cid: string): string {
  if (!/^\d{13}$/.test(cid)) return cid;
  return `${cid[0]}-${cid.slice(1, 5)}-xxxxx-xx-${cid.slice(12)}`;
}

export function AdminUsersDashboard({
  data,
}: {
  data: AdminUsersDashboardData;
}) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [createOpen, setCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserRecord | null>(null);
  const [resetUser, setResetUser] = useState<AdminUserRecord | null>(null);
  const [securityUserId, setSecurityUserId] = useState<string | null>(null);
  const [deletingUser, setDeletingUser] = useState<AdminUserRecord | null>(null);

  const securityUser = useMemo(
    () => data.users.find((u) => u.id === securityUserId) ?? null,
    [data.users, securityUserId],
  );

  function handleActionSuccess(message: string) {
    toast.success(message);
    startRefresh(() => {
      router.refresh();
    });
  }

  const rows = useMemo<UserTableRow[]>(
    () =>
      data.users.map((user) => {
        const hasOAuth = user.accounts.some(
          (a) => a.providerId === "providerid",
        );
        return {
          ...user,
          primaryAuthFilter: hasOAuth ? "oauth" : "credential",
          onlineKey: user.activeSessions.length > 0 ? "online" : "offline",
          sessionCount: user.activeSessions.length,
        };
      }),
    [data.users],
  );

  const columns = useMemo<DataTableColumnDef<UserTableRow>[]>(
    () => [
      {
        id: "user",
        accessorFn: (row) =>
          `${row.name} ${row.username ?? ""} ${row.email} ${row.personal.nationalId}`,
        meta: { label: "ผู้ใช้งาน" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ผู้ใช้งาน" />
        ),
        cell: ({ row }) => {
          const user = row.original;
          const isSelf = user.id === data.currentAdminId;
          return (
            <div className="flex min-w-[14rem] items-center gap-3">
              <div className="relative shrink-0">
                <ProfileAvatar
                  src={user.image}
                  sizes="40px"
                  className="size-10 rounded-xl border border-primary/10"
                />
                {user.sessionCount > 0 && (
                  <span
                    title={`ออนไลน์ ${user.sessionCount} เซสชัน`}
                    className="absolute -end-0.5 -bottom-0.5 size-3 rounded-full bg-healthcare ring-2 ring-card"
                  />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate font-semibold text-foreground">
                    {user.name}
                  </p>
                  {isSelf && (
                    <span className="shrink-0 rounded-md bg-primary/10 px-1.5 py-0.5 text-[0.625rem] font-bold text-primary">
                      คุณ
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {user.username && (
                    <span className="me-1.5 font-medium text-foreground/75">
                      @{user.username}
                    </span>
                  )}
                  <span>{user.email}</span>
                </p>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "role",
        filterFn: "equalsString",
        meta: { label: "บทบาท" },
        header: ({ column }) => (
          <SortableHeader column={column} label="บทบาท" />
        ),
        cell: ({ row }) => {
          const role = row.original.role;
          return (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
                roleBadgeStyles[role],
              )}
            >
              {role === "admin" && (
                <Shield aria-hidden="true" className="size-3" />
              )}
              {roleLabels[role]}
            </span>
          );
        },
      },
      {
        id: "staffDetails",
        accessorFn: (row) =>
          `${row.personal.position} ${row.personal.positionLevel} ${row.personal.phone}`,
        meta: { label: "ตำแหน่ง / ติดต่อ" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ตำแหน่ง / ติดต่อ" />
        ),
        cell: ({ row }) => {
          const { position, positionLevel, phone, nationalId } =
            row.original.personal;
          return (
            <div className="min-w-[10.5rem] space-y-0.5 text-xs">
              <p className="font-medium text-foreground">
                {position || "–"}
                {positionLevel && (
                  <span className="ms-1 text-muted-foreground">
                    ({positionLevel})
                  </span>
                )}
              </p>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[0.7rem] text-muted-foreground tabular-nums">
                {phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone aria-hidden="true" className="size-3 text-primary" />
                    {phone}
                  </span>
                )}
                {nationalId && (
                  <span title="เลขบัตรประชาชน (ปิดบังบางส่วน)">
                    CID {maskNationalId(nationalId)}
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "primaryAuthFilter",
        filterFn: "equalsString",
        meta: { label: "ช่องทางเข้าสู่ระบบ" },
        header: "ช่องทางเข้าสู่ระบบ",
        cell: ({ row }) => {
          const providers = Array.from(
            new Set(row.original.accounts.map((a) => a.providerId)),
          );
          if (providers.length === 0) {
            return <span className="text-xs text-muted-foreground">–</span>;
          }
          return (
            <div className="flex flex-wrap gap-1">
              {providers.map((providerId) => (
                <span
                  key={providerId}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[0.6875rem] font-semibold whitespace-nowrap",
                    providerId === "providerid"
                      ? "border-healthcare/25 bg-healthcare/10 text-healthcare"
                      : "border-primary/12 bg-muted/70 text-muted-foreground",
                  )}
                >
                  {providerId === "providerid" ? (
                    <ShieldCheck aria-hidden="true" className="size-3" />
                  ) : (
                    <LockKeyhole aria-hidden="true" className="size-3" />
                  )}
                  {providerLabels[providerId] ?? providerId}
                </span>
              ))}
            </div>
          );
        },
      },
      {
        accessorKey: "onlineKey",
        filterFn: "equalsString",
        meta: { label: "เซสชัน", align: "center" },
        header: ({ column }) => (
          <SortableHeader column={column} label="เซสชัน" align="center" />
        ),
        cell: ({ row }) => {
          const count = row.original.sessionCount;
          return (
            <button
              type="button"
              onClick={() => setSecurityUserId(row.original.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors hover:ring-2 hover:ring-primary/20",
                count > 0
                  ? "bg-healthcare/12 text-healthcare"
                  : "bg-muted text-muted-foreground",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 rounded-full",
                  count > 0 ? "bg-healthcare" : "bg-muted-foreground/45",
                )}
              />
              {count > 0 ? `ออนไลน์ (${count})` : "ออฟไลน์"}
            </button>
          );
        },
      },
      {
        accessorKey: "createdAt",
        meta: { label: "วันที่สร้าง" },
        header: ({ column }) => (
          <SortableHeader column={column} label="วันที่สร้าง" />
        ),
        cell: ({ row }) => (
          <time
            dateTime={row.original.createdAt}
            className="text-xs whitespace-nowrap text-muted-foreground tabular-nums"
          >
            {formatBuddhistDate(row.original.createdAt.slice(0, 10))}
          </time>
        ),
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: { label: "จัดการ", align: "right" },
        header: () => <span className="sr-only">จัดการ</span>,
        cell: ({ row }) => {
          const user = row.original;
          const isSelf = user.id === data.currentAdminId;
          return (
            <Menu.Root modal={false}>
              <Menu.Trigger
                aria-label={`จัดการบัญชี ${user.name}`}
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="size-8.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                  />
                }
              >
                <MoreHorizontal aria-hidden="true" className="size-4" />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Positioner align="end" sideOffset={6} className="z-50">
                  <Menu.Popup className="w-52 origin-(--transform-origin) overflow-hidden rounded-xl border border-primary/15 bg-popover p-1.5 text-popover-foreground shadow-xl shadow-primary/12 outline-none">
                    <Menu.Item
                      onClick={() => setEditingUser(user)}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium outline-none data-highlighted:bg-muted"
                    >
                      <UserCog aria-hidden="true" className="size-4 text-primary" />
                      แก้ไขข้อมูล & บทบาท
                    </Menu.Item>
                    <Menu.Item
                      onClick={() => setResetUser(user)}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium outline-none data-highlighted:bg-muted"
                    >
                      <KeyRound aria-hidden="true" className="size-4 text-accent" />
                      ตั้งรหัสผ่านใหม่
                    </Menu.Item>
                    <Menu.Item
                      onClick={() => setSecurityUserId(user.id)}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium outline-none data-highlighted:bg-muted"
                    >
                      <ShieldCheck
                        aria-hidden="true"
                        className="size-4 text-healthcare"
                      />
                      เซสชัน & การเชื่อม OAuth
                    </Menu.Item>
                    {!isSelf && (
                      <>
                        <Menu.Separator className="my-1 h-px bg-primary/10" />
                        <Menu.Item
                          onClick={() => setDeletingUser(user)}
                          className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-destructive outline-none data-highlighted:bg-destructive/10"
                        >
                          <Trash2 aria-hidden="true" className="size-4" />
                          ลบบัญชีผู้ใช้งาน
                        </Menu.Item>
                      </>
                    )}
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.Root>
          );
        },
      },
    ],
    [data.currentAdminId],
  );

  const facetFilters = useMemo<DataTableFacetFilter[]>(
    () => [
      {
        columnId: "role",
        label: "บทบาท",
        options: [
          { label: "ผู้ดูแลระบบ", value: "admin" },
          { label: "แพทย์", value: "doctor" },
          { label: "พยาบาล", value: "nurse" },
          { label: "ผู้ใช้งาน", value: "user" },
        ],
      },
      {
        columnId: "primaryAuthFilter",
        label: "ช่องทางเชื่อมต่อ",
        options: [
          { label: "เชื่อม Provider ID", value: "oauth" },
          { label: "รหัสผ่านอย่างเดียว", value: "credential" },
        ],
      },
      {
        columnId: "onlineKey",
        label: "สถานะเซสชัน",
        options: [
          { label: "ออนไลน์อยู่", value: "online" },
          { label: "ออฟไลน์", value: "offline" },
        ],
      },
    ],
    [],
  );

  const { stats, oauthAvailability } = data;
  const oauthPercent =
    stats.totalUsers > 0
      ? Math.round((stats.oauthLinkedUsers / stats.totalUsers) * 100)
      : 0;

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      {/* Premium Hero Banner */}
      <header className="relative isolate overflow-hidden rounded-3xl border border-primary/15 bg-linear-to-br from-primary via-primary to-secondary p-6 text-primary-foreground shadow-lg shadow-primary/15 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -end-16 -top-16 size-64 rounded-full bg-white/10 blur-3xl"
        />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              <ShieldCheck aria-hidden="true" className="size-3.5" />
              Admin Console · สิทธิ์ผู้ดูแลระบบ
            </div>
            <h1 className="text-2xl leading-tight font-bold tracking-tight sm:text-3xl">
              ระบบจัดการผู้ใช้งานและสิทธิ์การเข้าถึง
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-white/85">
              บริหารจัดการบัญชีบุคลากร กำหนดบทบาท ตั้งรหัสผ่าน ตรวจสอบเซสชันที่ออนไลน์
              และดูสถานะการเชื่อมต่อ Provider ID ในที่เดียว
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              disabled={refreshing}
              onClick={() => startRefresh(() => router.refresh())}
              className="h-11 gap-2 rounded-xl border-white/25 bg-white/10 px-4 text-white hover:bg-white/20 hover:text-white"
            >
              <RefreshCw
                aria-hidden="true"
                className={cn("size-4", refreshing && "motion-safe:animate-spin")}
              />
              รีเฟรช
            </Button>
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="h-11 gap-2 rounded-xl bg-white px-5 font-semibold text-primary shadow-md hover:bg-white/90"
            >
              <UserPlus aria-hidden="true" className="size-4" />
              เพิ่มผู้ใช้งานใหม่
            </Button>
          </div>
        </div>
      </header>

      {/* 4 Premium KPI Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-primary/15 bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground">
              ผู้ใช้งานทั้งหมด
            </span>
            <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary">
              <UsersRound aria-hidden="true" className="size-4.5" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {numberFormat.format(stats.totalUsers)}{" "}
            <span className="text-xs font-medium text-muted-foreground">บัญชี</span>
          </p>
          <p className="mt-1.5 text-[0.7rem] text-muted-foreground tabular-nums">
            Admin {stats.byRole.admin} · แพทย์ {stats.byRole.doctor} · พยาบาล{" "}
            {stats.byRole.nurse} · ทั่วไป {stats.byRole.user}
          </p>
        </div>

        <div className="rounded-2xl border border-primary/15 bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground">
              เชื่อม Provider ID
            </span>
            <span className="grid size-9 place-items-center rounded-xl bg-healthcare/12 text-healthcare">
              <Fingerprint aria-hidden="true" className="size-4.5" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {numberFormat.format(stats.oauthLinkedUsers)}{" "}
            <span className="text-xs font-semibold text-healthcare">
              ({oauthPercent}%)
            </span>
          </p>
          <p className="mt-1.5 text-[0.7rem] text-muted-foreground tabular-nums">
            Provider ID {stats.providerIdUsers} · รหัสผ่าน{" "}
            {stats.credentialUsers}
          </p>
        </div>

        <div className="rounded-2xl border border-primary/15 bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground">
              กำลังออนไลน์อยู่
            </span>
            <span className="grid size-9 place-items-center rounded-xl bg-accent/12 text-accent">
              <Activity aria-hidden="true" className="size-4.5" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {numberFormat.format(stats.onlineUsers)}{" "}
            <span className="text-xs font-medium text-muted-foreground">คน</span>
          </p>
          <p className="mt-1.5 text-[0.7rem] text-muted-foreground tabular-nums">
            รวม {numberFormat.format(stats.activeSessionsTotal)} เซสชันที่ยังไม่หมดอายุ
          </p>
        </div>

        <div className="rounded-2xl border border-primary/15 bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground">
              สถานะ OAuth ภาครัฐ
            </span>
            <span className="grid size-9 place-items-center rounded-xl bg-secondary/12 text-secondary">
              <ShieldCheck aria-hidden="true" className="size-4.5" />
            </span>
          </div>
          <div className="mt-2.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-foreground">Provider ID (สธ.)</span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold",
                  oauthAvailability.providerid
                    ? "bg-healthcare/12 text-healthcare"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {oauthAvailability.providerid && (
                  <Check aria-hidden="true" className="size-3" />
                )}
                {oauthAvailability.providerid ? "พร้อมใช้งาน" : "รอตั้งค่า .env"}
              </span>
            </div>
            <p className="text-[0.6875rem] text-muted-foreground">
              ยืนยันตัวตนบุคลากร สธ. (Health ID → Provider ID)
            </p>
          </div>
        </div>
      </div>

      {/* Main TanStack DataTable */}
      <section aria-labelledby="admin-users-table-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="admin-users-table-title"
            className="text-base font-bold tracking-tight sm:text-lg"
          >
            รายชื่อผู้ใช้งานทั้งหมด ({numberFormat.format(rows.length)} บัญชี)
          </h2>
          <p className="text-xs text-muted-foreground">
            คลิกที่ปุ่ม <span className="font-semibold text-foreground">⋯</span>{" "}
            ด้านขวาของแต่ละแถวเพื่อแก้ไขสิทธิ์ รีเซ็ตรหัสผ่าน หรือจัดการเซสชัน
          </p>
        </div>

        <DataTable
          columns={columns}
          data={rows}
          defaultPageSize={10}
          minTableWidthClass="min-w-[66rem]"
          searchPlaceholder="ค้นหาชื่อ-สกุล, @username, อีเมล, ตำแหน่ง, เบอร์โทร หรือเลขบัตร 13 หลัก…"
          facetFilters={facetFilters}
          emptyTitle="ไม่พบบัญชีผู้ใช้งาน"
          emptyDescription="ลองเปลี่ยนคำค้นหาหรือตัวกรอง หรือกดปุ่มเพิ่มผู้ใช้งานใหม่"
        />
      </section>

      {/* Modals */}
      <CreateUserDialog
        open={createOpen}
        today={data.today}
        onOpenChange={setCreateOpen}
        onSuccess={handleActionSuccess}
      />

      <EditUserDialog
        key={editingUser ? `edit-${editingUser.id}-${editingUser.updatedAt}` : "edit-none"}
        user={editingUser}
        isSelf={editingUser?.id === data.currentAdminId}
        today={data.today}
        onClose={() => setEditingUser(null)}
        onSuccess={handleActionSuccess}
      />

      <ResetPasswordDialog
        key={resetUser ? `reset-${resetUser.id}` : "reset-none"}
        user={resetUser}
        isSelf={resetUser?.id === data.currentAdminId}
        onClose={() => setResetUser(null)}
        onSuccess={handleActionSuccess}
      />

      <SecuritySessionsDialog
        user={securityUser}
        onClose={() => setSecurityUserId(null)}
        onSuccess={handleActionSuccess}
      />

      <DeleteUserDialog
        user={deletingUser}
        onClose={() => setDeletingUser(null)}
        onSuccess={handleActionSuccess}
      />
    </section>
  );
}
