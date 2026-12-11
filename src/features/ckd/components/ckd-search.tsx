import { getSearchMonths } from "@/features/palliative/lib/search-dates";
import { RegistrySearchForm } from "@/features/registry/components/registry-search-form";
import { RegistrySearchSkeleton } from "@/features/registry/components/registry-search-skeleton";
import { getRegistryHealthCenters } from "@/features/registry/queries";
import { Droplets } from "lucide-react";
import { io } from "next/cache";
import Image from "next/image";
import { loadCkdHomeVisits, searchCkd } from "../actions";

export async function CkdSearch() {
  await io();
  const months = getSearchMonths();
  const healthCenters = await getRegistryHealthCenters("ckd").catch(() => []);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <header className="relative isolate overflow-hidden rounded-2xl border border-primary/10 bg-linear-to-br from-muted via-card to-card p-5 sm:min-h-40 sm:py-6 sm:ps-7 sm:pe-48">
        <span className="mb-3 grid size-9 place-items-center rounded-xl bg-primary/10 text-primary">
          <Droplets aria-hidden="true" className="size-5" />
        </span>
        <h1 className="text-[1.6rem] leading-tight font-bold tracking-tight sm:text-3xl">
          ผู้ป่วยโรคไตเรื้อรังระยะสุดท้าย
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
          ค้นหาผู้ป่วยที่มีรหัสวินิจฉัยหลักโรคไตเรื้อรังระยะสุดท้าย (N185)
          แยกตามหน่วยบริการ รพ.สต. และเปิดดูประวัติเยี่ยมบ้านจาก HOSxP
        </p>
        <Image
          src="/images/branding/Community-Health-Network-in-Action-4.png"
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
        onSearch={searchCkd}
        onLoadVisits={loadCkdHomeVisits}
        chartTitle="กราฟแท่งแสดงข้อมูลทะเบียนผู้ป่วยโรคไตเรื้อรังระยะสุดท้ายแยกตาม รพ.สต."
        chartEmptyMessage="ไม่พบข้อมูลผู้ป่วยโรคไตเรื้อรังระยะสุดท้ายสำหรับแสดงกราฟในช่วงเงื่อนไขที่เลือก"
        pdxBadgeClassName="border-primary/25 bg-primary/10 text-primary"
      />
    </section>
  );
}

export function CkdSearchSkeleton() {
  return (
    <RegistrySearchSkeleton
      loadingLabel="กำลังโหลดหน้าค้นหาผู้ป่วยโรคไตเรื้อรังระยะสุดท้าย"
      iconBgClassName="bg-primary/15"
    />
  );
}
