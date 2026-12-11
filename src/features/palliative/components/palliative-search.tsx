import { HeartPulse } from "lucide-react";
import { io } from "next/cache";
import Image from "next/image";
import { getSearchMonths } from "../lib/search-dates";
import { getPalliativeHealthCenters } from "../queries";
import { SearchForm } from "./search-form";

export async function PalliativeSearch() {
  await io();
  const months = getSearchMonths();
  const healthCenters = await getPalliativeHealthCenters().catch(() => []);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <header className="relative isolate overflow-hidden rounded-2xl border border-primary/10 bg-linear-to-br from-muted via-card to-card p-5 sm:min-h-40 sm:py-6 sm:ps-7 sm:pe-48">
        <span className="mb-3 grid size-9 place-items-center rounded-xl bg-primary/10 text-primary">
          <HeartPulse aria-hidden="true" className="size-5" />
        </span>
        <h1 className="text-[1.6rem] leading-tight font-bold tracking-tight sm:text-3xl">
          ผู้ป่วยประคับประคอง
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
          ค้นหาผู้ป่วยที่มีรหัสวินิจฉัย Z515 แยกตามหน่วยบริการ รพ.สต.
          และเปิดดูประวัติเยี่ยมบ้านจาก HOSxP
        </p>
        <Image
          src="/images/branding/Community-Nurse-Care-Illustration-6.png"
          alt=""
          width={184}
          height={184}
          loading="eager"
          className="pointer-events-none absolute end-2 bottom-[-1.25rem] -z-10 hidden size-44 object-contain sm:block lg:end-5 lg:size-48"
        />
      </header>
      <SearchForm months={months} healthCenters={healthCenters} />
    </section>
  );
}
