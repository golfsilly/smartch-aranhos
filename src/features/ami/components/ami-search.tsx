import { getSearchMonths } from "@/features/palliative/lib/search-dates";
import { RegistrySearchForm } from "@/features/registry/components/registry-search-form";
import { RegistrySearchSkeleton } from "@/features/registry/components/registry-search-skeleton";
import { getRegistryHealthCenters } from "@/features/registry/queries";
import { Activity } from "lucide-react";
import { io } from "next/cache";
import Image from "next/image";
import { loadAmiHomeVisits, searchAmi } from "../actions";

export async function AmiSearch() {
  await io();
  const months = getSearchMonths();
  const healthCenters = await getRegistryHealthCenters("ami").catch(() => []);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <header className="relative isolate overflow-hidden rounded-2xl border border-primary/10 bg-linear-to-br from-muted via-card to-card p-5 sm:min-h-40 sm:py-6 sm:ps-7 sm:pe-48">
        <span className="mb-3 grid size-9 place-items-center rounded-xl bg-healthcare/12 text-healthcare">
          <Activity aria-hidden="true" className="size-5" />
        </span>
        <h1 className="text-[1.6rem] leading-tight font-bold tracking-tight sm:text-3xl">
          ผู้ป่วยหัวใจขาดเลือดเฉียบพลัน
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
          ค้นหาผู้ป่วยที่มีรหัสวินิจฉัยหลัก I210–I212, I214 และ I252
          แยกตามหน่วยบริการ รพ.สต. และเปิดดูประวัติเยี่ยมบ้านจาก HOSxP
        </p>
        <Image
          src="/images/branding/Thai-Home-Visit-Healthcare-Scene-3.png"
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
        onSearch={searchAmi}
        onLoadVisits={loadAmiHomeVisits}
        chartTitle="กราฟแท่งแสดงข้อมูลทะเบียนผู้ป่วยหัวใจขาดเลือดเฉียบพลันแยกตาม รพ.สต."
        chartEmptyMessage="ไม่พบข้อมูลผู้ป่วยหัวใจขาดเลือดเฉียบพลันสำหรับแสดงกราฟในช่วงเงื่อนไขที่เลือก"
        pdxBadgeClassName="border-healthcare/25 bg-healthcare/10 text-healthcare"
      />
    </section>
  );
}

export function AmiSearchSkeleton() {
  return (
    <RegistrySearchSkeleton
      loadingLabel="กำลังโหลดหน้าค้นหาผู้ป่วยหัวใจขาดเลือดเฉียบพลัน"
      iconBgClassName="bg-healthcare/15"
    />
  );
}
