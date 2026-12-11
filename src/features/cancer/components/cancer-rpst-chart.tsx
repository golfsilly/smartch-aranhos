"use client";

import { RpstBarChart, type RpstCountDatum } from "@/components/rpst-bar-chart";

export function CancerRpstChart({
  data,
  startDate,
  endDate,
  title = "กราฟแท่งแสดงข้อมูลทะเบียนผู้ป่วยโรคมะเร็งแยกตาม รพ.สต.",
}: {
  data: RpstCountDatum[];
  startDate?: string;
  endDate?: string;
  title?: string;
}) {
  return (
    <RpstBarChart
      data={data}
      startDate={startDate}
      endDate={endDate}
      title={title}
      emptyMessage="ไม่พบข้อมูลผู้ป่วยโรคมะเร็งสำหรับแสดงกราฟในช่วงเงื่อนไขที่เลือก"
    />
  );
}
