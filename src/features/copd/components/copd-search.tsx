import { getSearchMonths } from "@/features/palliative/lib/search-dates";
import { RegistrySearchForm } from "@/features/registry/components/registry-search-form";
import { RegistrySearchSkeleton } from "@/features/registry/components/registry-search-skeleton";
import { getRegistryHealthCenters } from "@/features/registry/queries";
import { Wind } from "lucide-react";
import { io } from "next/cache";
import Image from "next/image";
import { loadCopdHomeVisits, searchCopd } from "../actions";

export async function CopdSearch() {
  await io();
  const months = getSearchMonths();
  const healthCenters = await getRegistryHealthCenters("copd").catch(() => []);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <header className="relative isolate overflow-hidden rounded-2xl border border-primary/10 bg-linear-to-br from-muted via-card to-card p-5 sm:min-h-40 sm:py-6 sm:ps-7 sm:pe-48">
        <span className="mb-3 grid size-9 place-items-center rounded-xl bg-accent/12 text-accent">
          <Wind aria-hidden="true" className="size-5" />
        </span>
        <h1 className="text-[1.6rem] leading-tight font-bold tracking-tight sm:text-3xl">
          ผู้ป่วยโรคหลอดลมอุดกั้นเรื้อรัง
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
          ค้นหาผู้ป่วยที่มีรหัสวินิจฉัยหลักกลุ่มโรคหลอดลมอุดกั้นเรื้อรัง (J44)
          แยกตามหน่วยบริการ รพ.สต. และเปิดดูประวัติเยี่ยมบ้านจาก HOSxP
        </p>
        <Image
          src="/images/branding/Compassionate Community Healthcare Scene-5.png"
          alt=""
          width={184}
          height={184}
          loading="eager"
          className="pointer-events-none absolute end-2 bottom-[-1.25rem] -z-10 hidden size-44 object-contain sm:block lg:end-5 lg:size-48"
        />
      </header>
      <RegistrySearchForm
        months={months}
        healthCenters={healthCenters}
        onSearch={searchCopd}
        onLoadVisits={loadCopdHomeVisits}
        chartTitle="กราฟแท่งแสดงข้อมูลทะเบียนผู้ป่วยโรคหลอดลมอุดกั้นเรื้อรังแยกตาม รพ.สต."
        chartEmptyMessage="ไม่พบข้อมูลผู้ป่วยโรคหลอดลมอุดกั้นเรื้อรังสำหรับแสดงกราฟในช่วงเงื่อนไขที่เลือก"
        pdxBadgeClassName="border-accent/25 bg-accent/10 text-accent"
      />
    </section>
  );
}

export function CopdSearchSkeleton() {
  return (
    <RegistrySearchSkeleton
      loadingLabel="กำลังโหลดหน้าค้นหาผู้ป่วยโรคหลอดลมอุดกั้นเรื้อรัง"
      iconBgClassName="bg-accent/15"
    />
  );
}
