import { buttonVariants } from "@/components/ui/button";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileHeart,
  Fingerprint,
  HeartHandshake,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const highlightStats = [
  {
    value: "9 ระบบ",
    label: "ทะเบียนโรคและรายงาน",
    detail: "Palliative, มะเร็ง, Stroke, หัวใจ, COPD, CKD, จิตเวช และ CT Scan",
    icon: HeartHandshake,
    tone: "bg-primary/10 text-primary",
  },
  {
    value: "EMR + A4",
    label: "เวชระเบียนและใบส่งต่อ",
    detail: "ดูประวัติ 10 VN, ยา, LAB, X-ray, แพ้ยา และพิมพ์ใบส่งต่อ รพ.สต.",
    icon: FileHeart,
    tone: "bg-accent/12 text-accent",
  },
  {
    value: "Action Queue",
    label: "ติดตามขาดเยี่ยม / ขาดนัด",
    detail:
      "แจ้งเตือน Pain ≥ 7, ขาดเยี่ยมบ้าน และผู้ป่วยขาดนัด oapp พร้อมโทรทันที",
    icon: BellRing,
    tone: "bg-secondary/12 text-secondary",
  },
  {
    value: "Read-Only",
    label: "ปลอดภัยระดับโรงพยาบาล",
    detail: "ล็อกสิทธิ์อ่านอย่างเดียว 3 ชั้นบน HOSxP/RCM พร้อม PDPA Audit Log",
    icon: ShieldCheck,
    tone: "bg-healthcare/12 text-healthcare",
  },
] as const;

const careWorkflowSteps = [
  {
    step: "01",
    title: "เชื่อมข้อมูลจาก HOSxP แบบ Real-Time (Read-Only)",
    description:
      "ดึงรายชื่อผู้ป่วยกลุ่มเป้าหมาย, ประวัติเยี่ยมบ้าน, ผล Lab, ยา และนัดหมาย (oapp) ผ่านระบบสลับ Slave/Master อัตโนมัติ โดยไม่กระทบการทำงานของระบบหลัก",
  },
  {
    step: "02",
    title: "คัดกรองเคสเร่งด่วนและพิมพ์ใบส่งต่อให้ รพ.สต.",
    description:
      "จัดลำดับผู้ป่วยขาดเยี่ยมบ้าน, Pain Score รุนแรง และผู้ป่วยขาดนัด พร้อมออกใบสรุปส่งต่อ A4 ที่รวมประวัติแพ้ยา ยาปัจจุบัน และผล Lab สำคัญในหน้าเดียว",
  },
  {
    step: "03",
    title: "ติดตามตัวชี้วัด KPI และวิเคราะห์เคสตกหล่น E-Claim",
    description:
      "เทียบข้อมูลบริการ Z515 กับยอดตอบกลับ rcmdb.repeclaim เพื่อลดเคสตกหล่นส่งเบิก พร้อมติดตามผลงาน KPI รายปีงบประมาณของทุก รพ.สต.",
  },
] as const;

const securityBadges = [
  {
    title: "MOPH Provider ID",
    description: "รองรับการยืนยันตัวตนบุคลากรสาธารณสุข กระทรวงสาธารณสุข (Health ID / Provider ID)",
    icon: Fingerprint,
  },
  {
    title: "3-Layer Read-Only HIS Guard",
    description:
      "บังคับโหมดอ่านอย่างเดียวทั้งระดับ SQL Guard และ MySQL Transaction",
    icon: Lock,
  },
  {
    title: "PDPA / HA Audit Trail",
    description:
      "บันทึกทุกการเปิดดูเวชระเบียน EMR, พิมพ์ใบส่งต่อ และส่งออกไฟล์ CSV",
    icon: ClipboardCheck,
  },
  {
    title: "Master / Slave Failover",
    description:
      "ตรวจสถานะ HOSxP และ RCM อัตโนมัติ พร้อมสลับโหนดได้อย่างปลอดภัย",
    icon: Database,
  },
] as const;

export function HomeScreen() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-14 px-4 pt-5 pb-16 sm:space-y-20 sm:px-8 sm:pt-8 sm:pb-24">
      {/* Hero Section */}
      <section className="relative isolate overflow-hidden rounded-[2rem] border border-primary/15 bg-linear-to-br from-muted via-muted/85 to-card shadow-sm lg:flex lg:min-h-[30rem] lg:items-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -start-24 -z-10 size-80 rounded-full bg-primary/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 start-1/3 -z-10 size-72 rounded-full bg-accent/12 blur-3xl"
        />

        <div className="relative z-10 max-w-2xl px-6 pt-9 pb-7 sm:px-10 sm:pt-12 lg:w-[56%] lg:px-12 lg:py-14 xl:px-14">
          <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-primary/15 bg-card/85 px-3 py-1 text-xs font-semibold text-primary shadow-2xs backdrop-blur-xs">
            <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
            <span>โรงพยาบาลอรัญประเทศ · Smart Community Health</span>
          </div>

          <h1 className="mt-5 text-[clamp(2.15rem,4.8vw,3.85rem)] leading-[1.15] font-extrabold tracking-tight text-balance text-foreground">
            เชื่อมการดูแลต่อเนื่อง
            <span className="block bg-linear-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
              ถึงทุกบ้านในชุมชน
            </span>
          </h1>

          <p className="mt-4 max-w-[44ch] text-sm leading-relaxed text-muted-foreground sm:text-base sm:leading-relaxed">
            แพลตฟอร์มสุขภาพชุมชนครบวงจรสำหรับบุคลากรโรงพยาบาลอรัญประเทศและเครือข่าย
            รพ.สต. รวมทะเบียนผู้ป่วย 9 กลุ่มโรค, เวชระเบียน EMR,
            คิวติดตามขาดเยี่ยม/ขาดนัด, ใบส่งต่อเยี่ยมบ้าน A4
            และวิเคราะห์เคสตกหล่น E-Claim ไว้ในที่เดียว
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/workspace"
              className={buttonVariants({
                size: "lg",
                className:
                  "h-12 gap-2.5 rounded-full px-6 text-sm font-semibold shadow-lg shadow-primary/20",
              })}
            >
              เข้าสู่พื้นที่ทำงาน{" "}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground">
            <li className="inline-flex items-center gap-1.5">
              <CheckCircle2
                className="size-3.5 text-healthcare"
                aria-hidden="true"
              />
              รองรับ MOPH Provider ID
            </li>
          </ul>
        </div>

        <div className="relative h-60 sm:h-76 lg:absolute lg:inset-0 lg:h-auto">
          <Image
            src="/images/branding/Community-Nursing-Home-Visit-1.png"
            alt="พยาบาลชุมชนออกเยี่ยมผู้สูงอายุและครอบครัวที่บ้าน"
            fill
            priority
            sizes="(min-width: 1280px) 1216px, (min-width: 640px) calc(100vw - 64px), calc(100vw - 32px)"
            className="object-cover object-right"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-linear-to-b from-muted to-transparent lg:inset-y-0 lg:right-auto lg:h-auto lg:w-[58%] lg:bg-linear-to-r lg:from-muted lg:via-muted/90 lg:to-transparent"
          />
        </div>
      </section>

      {/* Community Care Network Workflow */}
      <section className="overflow-hidden rounded-3xl border border-primary/15 bg-card shadow-xs">
        <div className="grid items-center lg:grid-cols-12">
          <div className="space-y-5 p-6 sm:p-8 lg:col-span-6 lg:p-10">
            <div className="space-y-2">
              <p className="text-xs font-bold tracking-wider text-accent uppercase">
                Seamless Continuity of Care
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                เชื่อมต่อการทำงานระหว่าง รพ.อรัญประเทศ และเครือข่าย รพ.สต.
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                ลดขั้นตอนการดึงไฟล์ Excel ซ้ำซ้อน
                ให้ทีมสหวิชาชีพและพยาบาลเยี่ยมบ้านเห็นข้อมูลชุดเดียวกันแบบเป็นปัจจุบัน
              </p>
            </div>

            <ol className="space-y-4">
              {careWorkflowSteps.map(({ step, title, description }) => (
                <li key={step} className="flex items-start gap-3.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-xs font-extrabold text-primary tabular-nums">
                    {step}
                  </span>
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-bold text-foreground">
                      {title}
                    </h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="relative min-h-72 self-stretch bg-muted/40 lg:col-span-6">
            <Image
              src="/images/branding/Community-Health-Network-in-Action-4.png"
              alt="เครือข่ายบริการสุขภาพชุมชน รพ.อรัญประเทศ และ รพ.สต."
              fill
              sizes="(min-width: 1024px) 600px, 100vw"
              className="object-cover object-center"
            />
          </div>
        </div>
      </section>

      {/* Security, Governance & Final CTA */}
      <section
        id="security"
        aria-labelledby="security-heading"
        className="space-y-6"
      >
        <div className="text-center">
          <p className="text-xs font-bold tracking-wider text-primary uppercase">
            Hospital Security &amp; Governance
          </p>
          <h2
            id="security-heading"
            className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            มาตรฐานความปลอดภัยข้อมูลสุขภาพ (PDPA &amp; HA)
          </h2>
          <p className="mx-auto mt-1.5 max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
            แยกฐานข้อมูลสิทธิ์ผู้ใช้งานออกจากระบบ HIS อย่างชัดเจน
            ปกป้องฐานข้อมูลโรงพยาบาลและตรวจสอบย้อนหลังได้ทุกเหตุการณ์
          </p>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {securityBadges.map(({ title, description, icon: Icon }) => (
            <article
              key={title}
              className="rounded-2xl border border-primary/12 bg-card p-5 shadow-xs"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3.5 text-sm font-bold text-foreground">
                {title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {description}
              </p>
            </article>
          ))}
        </div>

        {/* Bottom CTA Card */}
        <div className="relative isolate overflow-hidden rounded-3xl border border-primary/20 bg-linear-to-br from-primary via-primary to-secondary p-6 text-primary-foreground shadow-lg shadow-primary/15 sm:p-9">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 end-0 -z-10 hidden w-2/5 opacity-25 mask-[linear-gradient(to_right,transparent,black_70%)] md:block"
          >
            <Image
              src="/images/branding/Compassionate Community Healthcare Scene-5.png"
              alt=""
              fill
              sizes="480px"
              className="object-cover object-center"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 backdrop-blur-xs">
                  <Image
                    src="/images/aranhos/logo-aranhos.png"
                    alt="โลโก้โรงพยาบาลอรัญประเทศ"
                    width={20}
                    height={20}
                    className="size-5 rounded-full bg-white object-contain p-0.5"
                  />
                  <Image
                    src="/images/moph/moph-logo.png"
                    alt="โลโก้กระทรวงสาธารณสุข"
                    width={20}
                    height={20}
                    className="size-5 rounded-full bg-white object-contain p-0.5"
                  />
                  <span className="text-xs font-semibold text-white">
                    โรงพยาบาลอรัญประเทศ · สังกัดกระทรวงสาธารณสุข
                  </span>
                </div>
              </div>

              <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
                พร้อมเริ่มดูแลผู้ป่วยในชุมชนอย่างเป็นระบบแล้วหรือยัง?
              </h3>
              <p className="text-xs leading-relaxed text-white/85 sm:text-sm">
                เข้าสู่ระบบด้วยบัญชีบุคลากร หรือ MOPH Provider ID
                เพื่อเปิดใช้งานพื้นที่ทำงานและทะเบียนผู้ป่วยทั้งหมดได้ทันที
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3"></div>
          </div>
        </div>
      </section>
    </div>
  );
}
