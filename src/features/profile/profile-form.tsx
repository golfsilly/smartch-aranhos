"use client";

import { Button } from "@/components/ui/button";
import { Camera, CheckCircle2, CircleAlert, IdCard, RotateCcw, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { saveProfile, type ProfileSaveResult } from "./actions";
import { AvatarCropDialog } from "./avatar-crop-dialog";
import { ProfileAvatar } from "./profile-avatar";
import { personalFieldNames, profileNameMaxLength, roleLabels, type ProfileDetails } from "./profile-data";
import { ProfilePersonalFields } from "./profile-personal-fields";

const acceptedTypes = ["image/jpeg", "image/png", "image/webp"];
const maxInputMegabytes = 10;
const maxInputBytes = maxInputMegabytes * 1024 * 1024;

type PhotoChange = { kind: "replace"; blob: Blob; preview: string } | { kind: "remove" };

export function ProfileForm({ profile, today }: { profile: ProfileDetails; today: string }) {
  const router = useRouter();
  const [saved, setSaved] = useState({ name: profile.name, image: profile.image, personal: profile.personal });
  const [name, setName] = useState(profile.name);
  const [personal, setPersonal] = useState(profile.personal);
  const [photoChange, setPhotoChange] = useState<PhotoChange | null>(null);
  const [cropSource, setCropSource] = useState<{ image: HTMLImageElement; url: string } | null>(null);
  const [readingPhoto, setReadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);
  const preview = photoChange?.kind === "replace" ? photoChange.preview : null;
  const activePhoto = photoChange?.kind === "remove" ? null : preview ?? saved.image;
  const dirty = Boolean(photoChange) || name.trim() !== saved.name ||
    personalFieldNames.some((field) => personal[field].trim() !== saved.personal[field]);

  useEffect(() => {
    if (cropSource) return () => URL.revokeObjectURL(cropSource.url);
  }, [cropSource]);

  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const [result, submit, saving] = useActionState<ProfileSaveResult | null, FormData>(async (_previous, form) => {
    for (const field of personalFieldNames) {
      if (personal[field].trim() === saved.personal[field]) form.delete(field);
    }
    form.set("photoChange", photoChange?.kind ?? "keep");
    if (photoChange?.kind === "replace") form.set("avatar", photoChange.blob, "avatar");
    try {
      const updated = await saveProfile(form);
      if (updated.status === "success") {
        setSaved({ name: updated.name, image: updated.image, personal: updated.personal });
        setName(updated.name);
        setPersonal(updated.personal);
        setPhotoChange(null);
        toast.success("บันทึกข้อมูลโปรไฟล์เรียบร้อยแล้ว");
        router.refresh();
      } else {
        toast.error(updated.message);
      }
      return updated;
    } catch {
      const message = "บันทึกโปรไฟล์ไม่สำเร็จ กรุณาลองอีกครั้ง";
      toast.error(message);
      return { status: "error", message };
    }
  }, null);

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setPhotoError("");
    if (!acceptedTypes.includes(file.type) || file.size === 0 || file.size > maxInputBytes) {
      const msg = `กรุณาเลือกไฟล์ JPG, PNG หรือ WebP ขนาดไม่เกิน ${maxInputMegabytes} MB`;
      setPhotoError(msg);
      toast.error(msg);
      return;
    }

    setReadingPhoto(true);
    const url = URL.createObjectURL(file);
    try {
      const image = new window.Image();
      image.src = url;
      await image.decode();
      if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 50_000_000) {
        throw new Error("Unsupported source dimensions.");
      }
      setCropSource({ image, url });
    } catch {
      URL.revokeObjectURL(url);
      setPhotoError("เปิดรูปนี้ไม่ได้ กรุณาเลือกรูปอื่น");
    } finally {
      setReadingPhoto(false);
    }
  }

  return (
    <>
      <form action={submit} className="grid items-start gap-5 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.45fr)]" aria-busy={saving}>
        <section aria-labelledby="profile-photo-title" className="overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-sm">
          <h2 id="profile-photo-title" className="flex items-center gap-2 border-b border-primary/10 px-4 py-4 font-semibold sm:px-5">
            <Camera aria-hidden="true" className="size-4 text-primary" /> รูปโปรไฟล์
          </h2>
          <div className="grid justify-items-center gap-3 bg-linear-to-b from-muted/55 to-card px-4 pt-6 pb-5 text-center sm:px-5">
            <ProfileAvatar src={activePhoto} className="size-28 rounded-full ring-4 ring-card shadow-lg shadow-primary/15" />
            <input ref={fileInput} type="file" accept={acceptedTypes.join(",")} onChange={choosePhoto} hidden disabled={saving || readingPhoto} />
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <Button ref={chooseButton} type="button" variant="outline" onClick={() => fileInput.current?.click()} disabled={saving || readingPhoto} className="h-9 border-primary/20 text-primary">
                <Camera aria-hidden="true" /> {readingPhoto ? "กำลังเปิดรูป…" : activePhoto ? "เปลี่ยนรูป" : "เลือกรูป"}
              </Button>
              {activePhoto && <Button type="button" variant="ghost" disabled={saving} onClick={() => setPhotoChange(saved.image ? { kind: "remove" } : null)} className="h-9 text-destructive hover:text-destructive"><Trash2 aria-hidden="true" /> ลบรูป</Button>}
            </div>
            {photoChange && <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => setPhotoChange(null)}><RotateCcw aria-hidden="true" /> คืนรูปเดิม</Button>}
            <p className="text-xs leading-relaxed text-muted-foreground">JPG, PNG หรือ WebP ขนาดไม่เกิน {maxInputMegabytes} MB</p>
            {photoError && <p role="alert" className="text-sm text-destructive">{photoError}</p>}
          </div>
        </section>

        <section aria-labelledby="profile-account-title" className="overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-sm">
          <h2 id="profile-account-title" className="flex items-center gap-2 border-b border-primary/10 px-4 py-4 font-semibold sm:px-5">
            <IdCard aria-hidden="true" className="size-4 text-primary" /> ข้อมูลบัญชี
          </h2>
          <div className="space-y-5 p-4 sm:p-5">
            <label className="grid gap-1.5 text-sm font-medium">
              ชื่อที่แสดง
              <input name="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} maxLength={profileNameMaxLength} required disabled={saving} className="h-11 w-full rounded-xl border border-primary/20 bg-card px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-primary/45 sm:text-sm" />
            </label>
            <dl className="grid gap-4 rounded-xl border border-primary/10 bg-muted/30 p-4 sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">ชื่อผู้ใช้</dt>
                <dd className="mt-1 wrap-break-word text-sm font-medium">{profile.username || "–"}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">บทบาท</dt>
                <dd className="mt-1 inline-flex rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{roleLabels[profile.role]}</dd>
              </div>
              <div className="min-w-0 sm:col-span-2">
                <dt className="text-xs text-muted-foreground">อีเมล</dt>
                <dd className="mt-1 wrap-break-word text-sm font-medium">{profile.email}</dd>
              </div>
            </dl>
            <ProfilePersonalFields
              value={personal}
              today={today}
              disabled={saving}
              onChange={(field, value) => setPersonal((current) => ({ ...current, [field]: value }))}
            />
            {!saving && result?.status === "error" && (
              <p role="alert" className="flex items-start gap-2 rounded-xl bg-destructive/5 px-3 py-2.5 text-sm text-destructive"><CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> {result.message}</p>
            )}
            {!saving && !dirty && result?.status === "success" && (
              <p role="status" className="flex items-start gap-2 rounded-xl bg-healthcare/10 px-3 py-2.5 text-sm"><CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-healthcare" /> บันทึกโปรไฟล์แล้ว</p>
            )}
          </div>
          <div className="flex justify-end border-t border-primary/10 bg-muted/25 px-4 py-3 sm:px-5">
            <Button type="submit" disabled={saving || !dirty || readingPhoto} className="h-10 w-full gap-2 rounded-xl px-4 sm:w-auto">
              <Save aria-hidden="true" /> {saving ? "กำลังบันทึก…" : "บันทึกโปรไฟล์"}
            </Button>
          </div>
        </section>
      </form>
      {cropSource && (
        <AvatarCropDialog
          image={cropSource.image}
          returnFocus={chooseButton}
          onClose={() => setCropSource(null)}
          onAccept={(blob) => setPhotoChange({ kind: "replace", blob, preview: URL.createObjectURL(blob) })}
        />
      )}
    </>
  );
}
