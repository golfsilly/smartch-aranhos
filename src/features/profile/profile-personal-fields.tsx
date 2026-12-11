import { BuddhistDatePicker } from "@/components/ui/buddhist-date-picker";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { profilePositionMaxLength, type ProfilePersonalDetails } from "./profile-data";

const fields = [
  { name: "position", label: "ตำแหน่ง", maxLength: profilePositionMaxLength, autoComplete: "organization-title" },
  { name: "positionLevel", label: "ระดับตำแหน่ง", maxLength: profilePositionMaxLength, autoComplete: "off" },
  { name: "nationalId", label: "เลขบัตรประชาชน 13 หลัก", maxLength: 19, inputMode: "numeric", autoComplete: "off" },
  { name: "phone", label: "เบอร์โทร", maxLength: 25, type: "tel", autoComplete: "tel" },
] as const;

export function ProfilePersonalFields({ value, today, disabled, onChange }: {
  value: ProfilePersonalDetails;
  today: string;
  disabled: boolean;
  onChange: (field: keyof ProfilePersonalDetails, value: string) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 border-b border-primary/10 pb-2 text-sm font-semibold">ข้อมูลส่วนตัวและการทำงาน</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(({ name, label, ...props }) => (
          <label key={name} className="grid min-w-0 gap-1.5 text-sm font-medium">
            {label}
            <input
              {...props}
              name={name}
              value={value[name]}
              onChange={(event) => onChange(name, event.target.value)}
              disabled={disabled}
              className="h-11 w-full min-w-0 rounded-xl border border-primary/20 bg-card px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-primary/45 sm:text-sm"
            />
          </label>
        ))}
        <div className="flex min-w-0 items-center gap-1 rounded-xl border border-primary/20 bg-card">
          <div className="min-w-0 flex-1">
            <BuddhistDatePicker
              label="วันเกิด (พ.ศ.)"
              name="birthDate"
              value={value.birthDate}
              max={today}
              today={today}
              disabled={disabled}
              onChange={(birthDate) => onChange("birthDate", birthDate)}
            />
          </div>
          {value.birthDate && (
            <Button type="button" variant="ghost" size="icon-sm" aria-label="ล้างวันเกิด" disabled={disabled} onClick={() => onChange("birthDate", "")} className="me-1 shrink-0 text-muted-foreground">
              <X aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
    </fieldset>
  );
}
