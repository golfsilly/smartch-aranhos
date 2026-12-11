import { getSearchMonths } from "@/features/palliative/lib/search-dates";
import { RegistrySearchForm } from "@/features/registry/components/registry-search-form";
import { RegistrySearchSkeleton } from "@/features/registry/components/registry-search-skeleton";
import { getRegistryHealthCenters } from "@/features/registry/queries";
import { Flower2 } from "lucide-react";
import { io } from "next/cache";
import Image from "next/image";
import { loadDeceasedHomeVisits, searchDeceased } from "../actions";

export async function DeceasedSearch() {
  await io();
  const months = getSearchMonths();
  const healthCenters = await getRegistryHealthCenters("deceased").catch(
    () => [],
  );

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <header className="relative isolate overflow-hidden rounded-2xl border border-primary/10 bg-linear-to-br from-muted via-card to-card p-5 sm:min-h-40 sm:py-6 sm:ps-7 sm:pe-48">
        <span className="mb-3 grid size-9 place-items-center rounded-xl bg-secondary/12 text-secondary">
          <Flower2 aria-hidden="true" className="size-5" />
        </span>
        <h1 className="text-[1.6rem] leading-tight font-bold tracking-tight sm:text-3xl">
          ผู้ป่วยที่เสียชีวิต
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
          ทะเบียนผู้ป่วยที่เสียชีวิตในกลุ่มดูแลประคับประคอง (รหัส Z515 และสถานะเสียชีวิตใน HOSxP)
          แยกตามหน่วยบริการ รพ.สต. พร้อมข้อมูลรหัส Z718 และประวัติเยี่ยมบ้าน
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
        onSearch={searchDeceased}
        onLoadVisits={loadDeceasedHomeVisits}
        chartTitle="กราฟแท่งแสดงข้อมูลทะเบียนผู้ป่วยที่เสียชีวิตแยกตาม รพ.สต."
        chartEmptyMessage="ไม่พบข้อมูลผู้ป่วยที่เสียชีวิตสำหรับแสดงกราฟในช่วงเงื่อนไขที่เลือก"
        pdxBadgeClassName="border-secondary/25 bg-secondary/10 text-secondary"
        lockedStatus="deceased"
      />
    </section>
  );
}

export function DeceasedSearchSkeleton() {
  return (
    <RegistrySearchSkeleton
      loadingLabel="กำลังโหลดหน้าค้นหาผู้ป่วยที่เสียชีวิต"
      iconBgClassName="bg-secondary/15"
    />
  );
}
