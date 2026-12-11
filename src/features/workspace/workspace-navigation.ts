import {
  Activity,
  BellRing,
  Brain,
  ClipboardCheck,
  ClipboardList,
  Database,
  Droplets,
  FileCheck2,
  FileHeart,
  Flower2,
  Heart,
  HeartHandshake,
  HeartPulse,
  LayoutDashboard,
  Printer,
  Ribbon,
  Scale,
  ScanLine,
  ShieldCheck,
  Target,
  UserCheck,
  UserRound,
  UsersRound,
  Wind,
  type LucideIcon,
} from "lucide-react";

export type RegistryAccent = "primary" | "healthcare" | "accent" | "secondary";

export type WorkspaceNavLink = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  keywords?: readonly string[];
};

export type RegistryGroup = {
  id: string;
  path: string;
  label: string;
  thaiLabel: string;
  code?: string;
  category: string;
  accent: RegistryAccent;
  icon: LucideIcon;
  links: readonly WorkspaceNavLink[];
  keywords?: readonly string[];
};

export type RegistryCategoryBucket = {
  category: string;
  groups: readonly RegistryGroup[];
};

export type WorkspaceBreadcrumb = {
  label: string;
  href?: string;
};

export type WorkspaceRouteMeta = {
  title: string;
  subtitle?: string;
  code?: string;
  accent: RegistryAccent;
  icon: LucideIcon;
  breadcrumbs: readonly WorkspaceBreadcrumb[];
  activeRegistry?: RegistryGroup;
};

export type SearchableWorkspaceEntry = {
  id: string;
  href: string;
  label: string;
  description: string;
  groupLabel: string;
  code?: string;
  accent: RegistryAccent;
  icon: LucideIcon;
  searchText: string;
};

export const registryAccentStyles: Record<
  RegistryAccent,
  {
    iconBox: string;
    iconBoxActive: string;
    badge: string;
    activeTrigger: string;
    activeRail: string;
    activeBar: string;
    activeSubLink: string;
  }
> = {
  primary: {
    iconBox: "bg-primary/10 text-primary",
    iconBoxActive:
      "bg-primary text-primary-foreground shadow-sm shadow-primary/25",
    badge: "border-primary/20 bg-primary/8 text-primary",
    activeTrigger: "border-primary/20 bg-card text-foreground shadow-xs",
    activeRail: "bg-primary/12 text-primary ring-1 ring-primary/20",
    activeBar: "before:bg-primary",
    activeSubLink:
      "aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary",
  },
  healthcare: {
    iconBox: "bg-healthcare/12 text-healthcare",
    iconBoxActive: "bg-healthcare text-white shadow-sm shadow-healthcare/25",
    badge: "border-healthcare/25 bg-healthcare/10 text-healthcare",
    activeTrigger: "border-healthcare/25 bg-card text-foreground shadow-xs",
    activeRail: "bg-healthcare/12 text-healthcare ring-1 ring-healthcare/25",
    activeBar: "before:bg-healthcare",
    activeSubLink:
      "aria-[current=page]:bg-healthcare/12 aria-[current=page]:text-healthcare",
  },
  accent: {
    iconBox: "bg-accent/12 text-accent",
    iconBoxActive: "bg-accent text-white shadow-sm shadow-accent/25",
    badge: "border-accent/25 bg-accent/10 text-accent",
    activeTrigger: "border-accent/25 bg-card text-foreground shadow-xs",
    activeRail: "bg-accent/12 text-accent ring-1 ring-accent/25",
    activeBar: "before:bg-accent",
    activeSubLink:
      "aria-[current=page]:bg-accent/12 aria-[current=page]:text-accent",
  },
  secondary: {
    iconBox: "bg-secondary/12 text-secondary",
    iconBoxActive:
      "bg-secondary text-secondary-foreground shadow-sm shadow-secondary/25",
    badge: "border-secondary/25 bg-secondary/10 text-secondary",
    activeTrigger: "border-secondary/25 bg-card text-foreground shadow-xs",
    activeRail: "bg-secondary/12 text-secondary ring-1 ring-secondary/25",
    activeBar: "before:bg-secondary",
    activeSubLink:
      "aria-[current=page]:bg-secondary/12 aria-[current=page]:text-secondary",
  },
};

export const workspaceMainLinks: readonly WorkspaceNavLink[] = [
  {
    href: "/workspace",
    label: "ภาพรวม",
    description: "หน้าหลักพื้นที่ทำงานและสรุปการเข้าถึงระบบ",
    icon: LayoutDashboard,
    keywords: ["overview", "dashboard", "home", "หน้าหลัก", "พื้นที่ทำงาน"],
  },
  {
    href: "/patient-emr",
    label: "เวชระเบียน (EMR)",
    description:
      "ค้นหาผู้ป่วยจาก HOSxP ดูประวัติ 10 VN ล่าสุด คัดกรอง ยา LAB, X-ray, วินิจฉัย และแพ้ยา",
    icon: FileHeart,
    keywords: [
      "emr",
      "patient emr",
      "เวชระเบียน",
      "ประวัติผู้ป่วย",
      "lab",
      "xray",
      "x-ray",
      "แพ้ยา",
      "adr",
      "รายการยา",
      "hn",
      "cid",
    ],
  },
  {
    href: "/action-queue",
    label: "คิวติดตามเยี่ยม / ขาดนัด",
    description:
      "ติดตามผู้ป่วยขาดเยี่ยมบ้าน, Pain Score ≥ 7 และผู้ป่วยขาดนัด (oapp) พร้อมพิมพ์ใบส่งต่อ รพ.สต.",
    icon: BellRing,
    keywords: [
      "action queue",
      "ขาดเยี่ยม",
      "ขาดนัด",
      "oapp",
      "ติดตาม",
      "pain",
      "ส่งต่อ",
      "เยี่ยมบ้าน",
      "defaulter",
    ],
  },
  {
    href: "/kpi",
    label: "รายงาน KPI",
    description:
      "ตัวชี้วัดผลงานสุขภาพชุมชนรายปีงบประมาณ ครบทุกทะเบียน พร้อมแนวโน้มรายเดือนและเปรียบเทียบ รพ.สต.",
    icon: Target,
    keywords: [
      "kpi",
      "ตัวชี้วัด",
      "ปีงบประมาณ",
      "เป้าหมาย",
      "ผลงาน",
      "รพ.สต.",
      "ความครอบคลุม",
      "เยี่ยมบ้าน",
      "pain",
      "z718",
      "ct scan",
    ],
  },
];

export const workspaceUtilityLinks: readonly WorkspaceNavLink[] = [
  {
    href: "/profile",
    label: "โปรไฟล์ของฉัน",
    description: "จัดการข้อมูลส่วนตัวและรูปโปรไฟล์บุคลากร",
    icon: UserRound,
    keywords: ["profile", "account", "user", "บัญชี", "ข้อมูลส่วนตัว"],
  },
];

/**
 * Single source of truth for all clinical registries in the workspace.
 * Add a new registry object here to automatically populate:
 * - Desktop sidebar (expanded + collapsed icon rail flyout)
 * - Mobile navigation drawer
 * - Header contextual breadcrumbs
 * - Ctrl+K quick switcher / command palette
 */
export const registryGroups: readonly RegistryGroup[] = [
  {
    id: "palliative",
    path: "/palliative",
    label: "Palliative Care",
    thaiLabel: "ผู้ป่วยประคับประคอง",
    code: "Z515",
    category: "ดูแลต่อเนื่องและชุมชน",
    accent: "primary",
    icon: HeartPulse,
    keywords: [
      "เยี่ยมบ้าน",
      "home visit",
      "ประคับประคอง",
      "hosxp",
      "pain",
      "ยังมีชีวิต",
      "เสียชีวิต",
      "living",
      "deceased",
      "z718",
    ],
    links: [
      {
        href: "/palliative",
        label: "ทะเบียนผู้ป่วย",
        description: "ค้นหาผู้ป่วยรหัส Z515 และดูประวัติเยี่ยมบ้านจาก HOSxP",
        icon: UsersRound,
        keywords: ["ค้นหา", "รายชื่อ", "เยี่ยมบ้าน", "z515", "hosxp"],
      },
      {
        href: "/palliative/living",
        label: "ผู้ป่วยที่ยังมีชีวิต",
        description:
          "ทะเบียนผู้ป่วยกลุ่ม Z515 ที่ยังมีชีวิต แยกตาม รพ.สต. รหัส Z718 และประวัติเยี่ยมบ้าน",
        icon: UserCheck,
        keywords: [
          "ยังมีชีวิต",
          "living",
          "alive",
          "z515",
          "z718",
          "ค้นหา",
          "รายชื่อ",
          "รพ.สต.",
          "เยี่ยมบ้าน",
        ],
      },
      {
        href: "/palliative/deceased",
        label: "ผู้ป่วยที่เสียชีวิต",
        description:
          "ทะเบียนผู้ป่วยกลุ่ม Z515 ที่เสียชีวิต แยกตาม รพ.สต. รหัส Z718 และประวัติเยี่ยมบ้าน",
        icon: Flower2,
        keywords: [
          "เสียชีวิต",
          "deceased",
          "death",
          "z515",
          "z718",
          "ค้นหา",
          "รายชื่อ",
          "รพ.สต.",
          "เยี่ยมบ้าน",
        ],
      },
      {
        href: "/palliative/eclaim",
        label: "ส่งเบิก E-Claim (ได้รับเงินแล้ว)",
        description:
          "ทะเบียนผู้ป่วย Palliative Care ที่ส่งเบิก E-Claim และได้รับเงินชดเชยแล้ว (rcmdb.repeclaim)",
        icon: FileCheck2,
        keywords: [
          "eclaim",
          "e-claim",
          "rep",
          "repeclaim",
          "ส่งเบิก",
          "ได้รับเงิน",
          "ชดเชย",
          "ยอดตอบกลับ",
          "palliative",
        ],
      },
      {
        href: "/palliative/eclaim-gap",
        label: "วิเคราะห์เคสตกหล่น E-Claim",
        description:
          "เทียบ HOSxP (Z515) กับ rcmdb.repeclaim เพื่อค้นหาเคสตกหล่นและติดตามสิทธิ์ชดเชย",
        icon: Scale,
        keywords: [
          "gap",
          "eclaim gap",
          "ตกหล่น",
          "ค้างเบิก",
          "ส่งเบิก",
          "ชดเชย",
          "repeclaim",
          "uc",
          "palliative",
        ],
      },
      {
        href: "/palliative/reports",
        label: "รายงานประคับประคอง",
        description: "สรุปยอดรายใหม่ รายเก่า และระดับอาการปวด (Pain Score)",
        icon: ClipboardList,
        keywords: ["รายงาน", "report", "pain", "สถิติ", "ยอดผู้ป่วย"],
      },
      {
        href: "/palliative/living/reports",
        label: "รายงานผู้ป่วยมีชีวิต",
        description:
          "รายงานผู้ป่วยกลุ่ม Z515 ที่ยังมีชีวิตแยกตาม รพ.สต. และสรุปยอดรายใหม่ / รายเก่า",
        icon: ClipboardList,
        keywords: [
          "รายงาน",
          "report",
          "ยังมีชีวิต",
          "living",
          "alive",
          "รพ.สต.",
          "สถิติ",
        ],
      },
      {
        href: "/palliative/deceased/reports",
        label: "รายงานผู้ป่วยเสียชีวิต",
        description:
          "รายงานผู้ป่วยกลุ่ม Z515 ที่เสียชีวิตแยกตาม รพ.สต. และสรุปยอดรายใหม่ / รายเก่า",
        icon: ClipboardList,
        keywords: [
          "รายงาน",
          "report",
          "เสียชีวิต",
          "deceased",
          "death",
          "รพ.สต.",
          "สถิติ",
        ],
      },
    ],
  },
  {
    id: "cancer",
    path: "/cancer",
    label: "Cancer Care",
    thaiLabel: "ผู้ป่วยโรคมะเร็ง",
    code: "C00–C97",
    category: "ดูแลต่อเนื่องและชุมชน",
    accent: "accent",
    icon: Ribbon,
    keywords: ["มะเร็ง", "cancer", "oncology", "รพ.สต.", "เยี่ยมบ้าน", "hosxp"],
    links: [
      {
        href: "/cancer",
        label: "ทะเบียนผู้ป่วย",
        description:
          "ค้นหาผู้ป่วยโรคมะเร็ง (รหัส C) กราฟแยกตาม รพ.สต. และประวัติเยี่ยมบ้าน",
        icon: UsersRound,
        keywords: [
          "มะเร็ง",
          "ค้นหา",
          "รายชื่อ",
          "กราฟ",
          "รพ.สต.",
          "เยี่ยมบ้าน",
        ],
      },
      {
        href: "/cancer/reports",
        label: "ระบบรายงาน",
        description:
          "รายงานผู้ป่วยโรคมะเร็งแยกตาม รพ.สต. และสรุปยอดรายใหม่ / รายเก่า",
        icon: ClipboardList,
        keywords: ["รายงาน", "report", "มะเร็ง", "รพ.สต.", "สถิติ"],
      },
    ],
  },
  {
    id: "stroke",
    path: "/stroke",
    label: "Stroke Care",
    thaiLabel: "ผู้ป่วยโรคหลอดเลือดสมอง",
    code: "I60–I69",
    category: "ดูแลต่อเนื่องและชุมชน",
    accent: "secondary",
    icon: Brain,
    keywords: [
      "หลอดเลือดสมอง",
      "stroke",
      "อัมพฤกษ์",
      "อัมพาต",
      "i60",
      "i63",
      "i64",
      "i69",
      "รพ.สต.",
      "เยี่ยมบ้าน",
      "hosxp",
    ],
    links: [
      {
        href: "/stroke",
        label: "ทะเบียนผู้ป่วย",
        description:
          "ค้นหาผู้ป่วยโรคหลอดเลือดสมอง (I60–I69) กราฟแยกตาม รพ.สต. และประวัติเยี่ยมบ้าน",
        icon: UsersRound,
        keywords: [
          "หลอดเลือดสมอง",
          "stroke",
          "ค้นหา",
          "รายชื่อ",
          "กราฟ",
          "รพ.สต.",
          "เยี่ยมบ้าน",
        ],
      },
      {
        href: "/stroke/reports",
        label: "ระบบรายงาน",
        description:
          "รายงานผู้ป่วยโรคหลอดเลือดสมองแยกตาม รพ.สต. และสรุปยอดรายใหม่ / รายเก่า",
        icon: ClipboardList,
        keywords: [
          "รายงาน",
          "report",
          "หลอดเลือดสมอง",
          "stroke",
          "รพ.สต.",
          "สถิติ",
        ],
      },
    ],
  },
  {
    id: "ami",
    path: "/ami",
    label: "AMI Care",
    thaiLabel: "ผู้ป่วยหัวใจขาดเลือดเฉียบพลัน",
    code: "I21/I252",
    category: "ดูแลต่อเนื่องและชุมชน",
    accent: "healthcare",
    icon: Activity,
    keywords: [
      "หัวใจขาดเลือด",
      "หัวใจขาดเลือดเฉียบพลัน",
      "ami",
      "stemi",
      "nstemi",
      "mi",
      "i210",
      "i211",
      "i212",
      "i214",
      "i252",
      "รพ.สต.",
      "เยี่ยมบ้าน",
      "hosxp",
    ],
    links: [
      {
        href: "/ami",
        label: "ทะเบียนผู้ป่วย",
        description:
          "ค้นหาผู้ป่วยหัวใจขาดเลือดเฉียบพลัน (I210–I212, I214, I252) กราฟแยกตาม รพ.สต. และประวัติเยี่ยมบ้าน",
        icon: UsersRound,
        keywords: [
          "หัวใจขาดเลือด",
          "ami",
          "ค้นหา",
          "รายชื่อ",
          "กราฟ",
          "รพ.สต.",
          "เยี่ยมบ้าน",
        ],
      },
      {
        href: "/ami/reports",
        label: "ระบบรายงาน",
        description:
          "รายงานผู้ป่วยหัวใจขาดเลือดเฉียบพลันแยกตาม รพ.สต. และสรุปยอดรายใหม่ / รายเก่า",
        icon: ClipboardList,
        keywords: [
          "รายงาน",
          "report",
          "หัวใจขาดเลือด",
          "ami",
          "รพ.สต.",
          "สถิติ",
        ],
      },
    ],
  },
  {
    id: "acs",
    path: "/acs",
    label: "ACS / Heart",
    thaiLabel: "ภาวะกล้ามเนื้อหัวใจขาดเลือดเฉียบพลัน",
    code: "I20–I52",
    category: "ดูแลต่อเนื่องและชุมชน",
    accent: "accent",
    icon: Heart,
    keywords: [
      "กล้ามเนื้อหัวใจขาดเลือด",
      "ภาวะกล้ามเนื้อหัวใจขาดเลือดเฉียบพลัน",
      "โรคหัวใจ",
      "acs",
      "heart",
      "i20",
      "i28",
      "i30",
      "i50",
      "i52",
      "รพ.สต.",
      "เยี่ยมบ้าน",
      "hosxp",
    ],
    links: [
      {
        href: "/acs",
        label: "ทะเบียนผู้ป่วย",
        description:
          "ค้นหาผู้ป่วยภาวะกล้ามเนื้อหัวใจขาดเลือดเฉียบพลันและโรคหัวใจ (I20–I28, I30–I52) กราฟแยกตาม รพ.สต. และประวัติเยี่ยมบ้าน",
        icon: UsersRound,
        keywords: [
          "กล้ามเนื้อหัวใจขาดเลือด",
          "โรคหัวใจ",
          "acs",
          "i20",
          "i52",
          "ค้นหา",
          "รายชื่อ",
          "กราฟ",
          "รพ.สต.",
          "เยี่ยมบ้าน",
        ],
      },
      {
        href: "/acs/reports",
        label: "ระบบรายงาน",
        description:
          "รายงานผู้ป่วยภาวะกล้ามเนื้อหัวใจขาดเลือดเฉียบพลันแยกตาม รพ.สต. และสรุปยอดรายใหม่ / รายเก่า",
        icon: ClipboardList,
        keywords: [
          "รายงาน",
          "report",
          "กล้ามเนื้อหัวใจขาดเลือด",
          "โรคหัวใจ",
          "acs",
          "รพ.สต.",
          "สถิติ",
        ],
      },
    ],
  },
  {
    id: "copd",
    path: "/copd",
    label: "COPD Care",
    thaiLabel: "ผู้ป่วยโรคหลอดลมอุดกั้นเรื้อรัง",
    code: "J44",
    category: "ดูแลต่อเนื่องและชุมชน",
    accent: "accent",
    icon: Wind,
    keywords: [
      "หลอดลมอุดกั้นเรื้อรัง",
      "ถุงลมโป่งพอง",
      "copd",
      "j44",
      "j440",
      "j441",
      "j449",
      "รพ.สต.",
      "เยี่ยมบ้าน",
      "hosxp",
    ],
    links: [
      {
        href: "/copd",
        label: "ทะเบียนผู้ป่วย",
        description:
          "ค้นหาผู้ป่วยโรคหลอดลมอุดกั้นเรื้อรัง (J44) กราฟแยกตาม รพ.สต. และประวัติเยี่ยมบ้าน",
        icon: UsersRound,
        keywords: [
          "หลอดลมอุดกั้นเรื้อรัง",
          "copd",
          "j44",
          "ค้นหา",
          "รายชื่อ",
          "กราฟ",
          "รพ.สต.",
          "เยี่ยมบ้าน",
        ],
      },
      {
        href: "/copd/reports",
        label: "ระบบรายงาน",
        description:
          "รายงานผู้ป่วยโรคหลอดลมอุดกั้นเรื้อรังแยกตาม รพ.สต. และสรุปยอดรายใหม่ / รายเก่า",
        icon: ClipboardList,
        keywords: [
          "รายงาน",
          "report",
          "หลอดลมอุดกั้นเรื้อรัง",
          "copd",
          "รพ.สต.",
          "สถิติ",
        ],
      },
    ],
  },
  {
    id: "ckd",
    path: "/ckd",
    label: "CKD Care",
    thaiLabel: "ผู้ป่วยโรคไตเรื้อรังระยะสุดท้าย",
    code: "N185",
    category: "ดูแลต่อเนื่องและชุมชน",
    accent: "primary",
    icon: Droplets,
    keywords: [
      "โรคไต",
      "ไตเรื้อรัง",
      "ไตวายเรื้อรัง",
      "ckd",
      "esrd",
      "n185",
      "ฟอกไต",
      "รพ.สต.",
      "เยี่ยมบ้าน",
      "hosxp",
    ],
    links: [
      {
        href: "/ckd",
        label: "ทะเบียนผู้ป่วย",
        description:
          "ค้นหาผู้ป่วยโรคไตเรื้อรังระยะสุดท้าย (N185) กราฟแยกตาม รพ.สต. และประวัติเยี่ยมบ้าน",
        icon: UsersRound,
        keywords: [
          "โรคไต",
          "ไตเรื้อรัง",
          "ckd",
          "n185",
          "ค้นหา",
          "รายชื่อ",
          "กราฟ",
          "รพ.สต.",
          "เยี่ยมบ้าน",
        ],
      },
      {
        href: "/ckd/reports",
        label: "ระบบรายงาน",
        description:
          "รายงานผู้ป่วยโรคไตเรื้อรังระยะสุดท้ายแยกตาม รพ.สต. และสรุปยอดรายใหม่ / รายเก่า",
        icon: ClipboardList,
        keywords: [
          "รายงาน",
          "report",
          "โรคไต",
          "ไตเรื้อรัง",
          "ckd",
          "รพ.สต.",
          "สถิติ",
        ],
      },
    ],
  },
  {
    id: "psychiatry",
    path: "/psychiatry",
    label: "Psychiatry",
    thaiLabel: "ผู้ป่วยจิตเวช",
    code: "F00–F90",
    category: "สุขภาพจิตและจิตเวช",
    accent: "secondary",
    icon: HeartHandshake,
    keywords: [
      "จิตเวช",
      "สุขภาพจิต",
      "psychiatry",
      "mental",
      "f20",
      "f29",
      "f32",
      "f33",
      "f41",
      "x60",
      "x84",
      "รพ.สต.",
      "เยี่ยมบ้าน",
      "hosxp",
    ],
    links: [
      {
        href: "/psychiatry",
        label: "ทะเบียนผู้ป่วย",
        description:
          "ค้นหาผู้ป่วยจิตเวช กราฟแยกตาม รพ.สต. และประวัติเยี่ยมบ้านจิตเวช (บริการ 18)",
        icon: UsersRound,
        keywords: [
          "จิตเวช",
          "psychiatry",
          "f20",
          "ค้นหา",
          "รายชื่อ",
          "กราฟ",
          "รพ.สต.",
          "เยี่ยมบ้าน",
        ],
      },
      {
        href: "/psychiatry/reports",
        label: "ระบบรายงาน",
        description:
          "รายงานผู้ป่วยจิตเวชแยกตาม รพ.สต. และสรุปยอดรายใหม่ / รายเก่า",
        icon: ClipboardList,
        keywords: [
          "รายงาน",
          "report",
          "จิตเวช",
          "psychiatry",
          "รพ.สต.",
          "สถิติ",
        ],
      },
    ],
  },
  {
    id: "ct-scan",
    path: "/ct-scan",
    label: "CT Scan",
    thaiLabel: "รายงานตรวจ CT Scan",
    code: "CT",
    category: "รังสีวินิจฉัยและรายงานเฉพาะทาง",
    accent: "accent",
    icon: ScanLine,
    keywords: [
      "ct",
      "ct scan",
      "เอกซเรย์คอมพิวเตอร์",
      "รังสี",
      "ค่าใช้จ่าย",
      "สิทธิการรักษา",
      "opitemrece",
      "hosxp",
    ],
    links: [
      {
        href: "/ct-scan",
        label: "รายงาน CT Scan",
        description:
          "ตรวจสอบรายการตรวจ CT Scan แยกตามสิทธิการรักษา สรุปยอดเงิน และส่งออก CSV",
        icon: ClipboardList,
        keywords: [
          "ct",
          "ct scan",
          "รายงาน",
          "สิทธิการรักษา",
          "บัตรทอง",
          "ข้าราชการ",
          "ประกันสังคม",
        ],
      },
    ],
  },
];

export function isPathActive(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function isRegistryGroupActive(
  pathname: string,
  group: RegistryGroup,
): boolean {
  return (
    isPathActive(pathname, group.path) ||
    group.links.some((link) => isPathActive(pathname, link.href))
  );
}

export function isLinkActive(pathname: string, href: string): boolean {
  return pathname === href;
}

export function getRegistryCategories(
  groups: readonly RegistryGroup[],
): RegistryCategoryBucket[] {
  const buckets = new Map<string, RegistryGroup[]>();
  for (const group of groups) {
    const existing = buckets.get(group.category);
    if (existing) {
      existing.push(group);
    } else {
      buckets.set(group.category, [group]);
    }
  }
  return Array.from(buckets, ([category, grouped]) => ({
    category,
    groups: grouped,
  }));
}

export function filterRegistryGroups(
  groups: readonly RegistryGroup[],
  rawQuery: string,
): RegistryGroup[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [...groups];

  return groups.filter((group) => {
    const groupHaystack = [
      group.label,
      group.thaiLabel,
      group.code,
      group.category,
      ...(group.keywords ?? []),
      ...group.links.flatMap((link) => [
        link.label,
        link.description,
        ...(link.keywords ?? []),
      ]),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return groupHaystack.includes(query);
  });
}

export function getSearchableWorkspaceEntries(): SearchableWorkspaceEntry[] {
  const entries: SearchableWorkspaceEntry[] = [];

  for (const link of workspaceMainLinks) {
    entries.push({
      id: `main:${link.href}`,
      href: link.href,
      label: link.label,
      description: link.description,
      groupLabel: "เมนูหลัก",
      accent: "primary",
      icon: link.icon,
      searchText: [link.label, link.description, ...(link.keywords ?? [])]
        .join(" ")
        .toLowerCase(),
    });
  }

  for (const group of registryGroups) {
    for (const link of group.links) {
      entries.push({
        id: `registry:${group.id}:${link.href}`,
        href: link.href,
        label: `${group.label} · ${link.label}`,
        description: link.description,
        groupLabel: `${group.thaiLabel}${group.code ? ` (${group.code})` : ""}`,
        code: group.code,
        accent: group.accent,
        icon: link.icon,
        searchText: [
          group.label,
          group.thaiLabel,
          group.code,
          group.category,
          ...(group.keywords ?? []),
          link.label,
          link.description,
          ...(link.keywords ?? []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase(),
      });
    }
  }

  for (const link of workspaceUtilityLinks) {
    entries.push({
      id: `utility:${link.href}`,
      href: link.href,
      label: link.label,
      description: link.description,
      groupLabel: "บัญชีและการตั้งค่า",
      accent: "secondary",
      icon: link.icon,
      searchText: [link.label, link.description, ...(link.keywords ?? [])]
        .join(" ")
        .toLowerCase(),
    });
  }

  return entries;
}

export function resolveWorkspaceRouteMeta(
  pathname: string,
): WorkspaceRouteMeta {
  for (const link of workspaceMainLinks) {
    if (pathname === link.href) {
      return {
        title: link.label,
        subtitle: "พื้นที่ทำงานบุคลากร",
        accent: "primary",
        icon: link.icon,
        breadcrumbs: [{ label: "พื้นที่ทำงาน" }, { label: link.label }],
      };
    }
  }

  if (isPathActive(pathname, "/admin/users")) {
    return {
      title: "จัดการผู้ใช้งาน",
      subtitle: "สิทธิ์ผู้ดูแลระบบ (Admin)",
      code: "Admin",
      accent: "primary",
      icon: ShieldCheck,
      breadcrumbs: [
        { label: "พื้นที่ทำงาน", href: "/workspace" },
        { label: "จัดการผู้ใช้งาน" },
      ],
    };
  }

  if (isPathActive(pathname, "/patient-emr/home-visit-sheet")) {
    return {
      title: "ใบสรุปส่งต่อเยี่ยมบ้าน",
      subtitle: "พิมพ์เอกสารส่งต่อ รพ.สต. (A4)",
      code: "Print",
      accent: "healthcare",
      icon: Printer,
      breadcrumbs: [
        { label: "พื้นที่ทำงาน", href: "/workspace" },
        { label: "เวชระเบียน (EMR)", href: "/patient-emr" },
        { label: "ใบสรุปส่งต่อเยี่ยมบ้าน" },
      ],
    };
  }

  if (isPathActive(pathname, "/admin/audit")) {
    return {
      title: "บันทึกการเข้าถึงข้อมูล",
      subtitle: "PDPA / HA Audit Log (Admin)",
      code: "Audit",
      accent: "primary",
      icon: ClipboardCheck,
      breadcrumbs: [
        { label: "พื้นที่ทำงาน", href: "/workspace" },
        { label: "บันทึกการเข้าถึงข้อมูล" },
      ],
    };
  }

  if (isPathActive(pathname, "/admin/database")) {
    return {
      title: "จัดการฐานข้อมูล",
      subtitle: "Master / Slave (HOSxP & RCM)",
      code: "DB",
      accent: "primary",
      icon: Database,
      breadcrumbs: [
        { label: "พื้นที่ทำงาน", href: "/workspace" },
        { label: "จัดการฐานข้อมูล" },
      ],
    };
  }

  for (const link of workspaceUtilityLinks) {
    if (isPathActive(pathname, link.href)) {
      return {
        title: link.label,
        subtitle: "บัญชีผู้ใช้งาน",
        accent: "secondary",
        icon: link.icon,
        breadcrumbs: [
          { label: "พื้นที่ทำงาน", href: "/workspace" },
          { label: link.label },
        ],
      };
    }
  }

  for (const group of registryGroups) {
    if (isRegistryGroupActive(pathname, group)) {
      const exactLink = group.links.find((link) => link.href === pathname);
      const longestSubLink =
        exactLink ??
        [...group.links]
          .sort((a, b) => b.href.length - a.href.length)
          .find((link) => isPathActive(pathname, link.href));

      const breadcrumbs: WorkspaceBreadcrumb[] = [
        { label: "พื้นที่ทำงาน", href: "/workspace" },
        longestSubLink && longestSubLink.href !== group.path
          ? { label: group.label, href: group.path }
          : { label: group.label },
      ];

      if (longestSubLink) {
        breadcrumbs.push({ label: longestSubLink.label });
      }

      return {
        title: longestSubLink?.label ?? group.label,
        subtitle: group.thaiLabel,
        code: group.code,
        accent: group.accent,
        icon: longestSubLink?.icon ?? group.icon,
        breadcrumbs,
        activeRegistry: group,
      };
    }
  }

  return {
    title: "พื้นที่ทำงาน",
    subtitle: "Smart Community Health",
    accent: "primary",
    icon: LayoutDashboard,
    breadcrumbs: [{ label: "พื้นที่ทำงาน", href: "/workspace" }],
  };
}
