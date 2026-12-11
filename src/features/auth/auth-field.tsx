import { Button } from "@/components/ui/button";
import { Eye, EyeOff, type LucideIcon } from "lucide-react";
import { useId, useState, type ComponentProps } from "react";

type AuthFieldProps = ComponentProps<"input"> & { label: string; icon: LucideIcon };

export function AuthField({ label, icon: Icon, type = "text", id: suppliedId, ...props }: AuthFieldProps) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  const VisibilityIcon = visible ? EyeOff : Eye;

  return (
    <div className="grid min-w-0 gap-1.5">
      <label htmlFor={id} className="text-sm leading-5 font-semibold">{label}</label>
      <div className="relative">
        <Icon aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          {...props}
          id={id}
          type={isPassword && visible ? "text" : type}
          required
          className="h-11 w-full min-w-0 rounded-xl border bg-card ps-10 pe-3 text-base outline-none transition-colors placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 sm:text-sm has-[+button]:pe-12"
        />
        {isPassword && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={visible ? `ซ่อน${label}` : `แสดง${label}`}
            aria-controls={id}
            className="absolute end-1.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            onClick={() => setVisible(!visible)}
          >
            <VisibilityIcon aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  );
}
