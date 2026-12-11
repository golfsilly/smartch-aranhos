const dateFormat = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  calendar: "buddhist",
  timeZone: "UTC",
});

export function formatBuddhistDate(value: string | null) {
  if (!value) return "–";
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.valueOf()) ? dateFormat.format(date) : "–";
}

const bangkokDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Bangkok",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function getBangkokDate(now = new Date()) {
  const parts = bangkokDateFormat.formatToParts(now);
  return ["year", "month", "day"].map((part) => parts.find(({ type }) => type === part)?.value).join("-");
}
