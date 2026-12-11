import type { ProfilePersonalDetails } from "@/features/profile/profile-data";
import type { OAuthAvailability } from "@/lib/auth/oauth-providers";
import type { UserRole } from "../../../prisma/generated/enums";

export const adminRoleOptions: readonly {
  value: UserRole;
  label: string;
  description: string;
}[] = [
  {
    value: "admin",
    label: "ผู้ดูแลระบบ",
    description: "สิทธิ์เต็มรูปแบบ จัดการผู้ใช้งานและตั้งค่าระบบ",
  },
  {
    value: "doctor",
    label: "แพทย์",
    description: "เข้าถึงทะเบียนผู้ป่วย เวชระเบียน EMR และรายงาน",
  },
  {
    value: "nurse",
    label: "พยาบาล",
    description: "ติดตามเยี่ยมบ้าน ทะเบียนโรคเรื้อรัง และรายงาน KPI",
  },
  {
    value: "user",
    label: "ผู้ใช้งาน",
    description: "บุคลากรทั่วไปที่ได้รับสิทธิ์เข้าใช้งานระบบ",
  },
];

export type AdminUserAccountInfo = {
  id: string;
  providerId: string;
  accountId: string;
  createdAt: string;
};

export type AdminUserSessionInfo = {
  id: string;
  createdAt: string;
  expiresAt: string;
  ipAddress: string | null;
  userAgent: string | null;
};

export type AdminUserRecord = {
  id: string;
  name: string;
  email: string;
  username: string | null;
  role: UserRole;
  image: string | null;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  personal: ProfilePersonalDetails;
  accounts: AdminUserAccountInfo[];
  activeSessions: AdminUserSessionInfo[];
};

export type AdminUserStats = {
  totalUsers: number;
  byRole: Record<UserRole, number>;
  credentialUsers: number;
  providerIdUsers: number;
  oauthLinkedUsers: number;
  activeSessionsTotal: number;
  onlineUsers: number;
};

export type AdminUsersDashboardData = {
  currentAdminId: string;
  users: AdminUserRecord[];
  stats: AdminUserStats;
  oauthAvailability: OAuthAvailability;
  today: string;
};

export type AdminActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

export const providerLabels: Record<string, string> = {
  credential: "รหัสผ่าน",
  providerid: "Provider ID",
};
