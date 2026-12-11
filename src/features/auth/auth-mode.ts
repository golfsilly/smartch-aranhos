export const authModes = {
  login: {
    title: "เข้าสู่ระบบ",
    description: "ใช้บัญชีบุคลากรเพื่อเข้าสู่พื้นที่ทำงาน",
    submitLabel: "เข้าสู่ระบบ",
  },
  forgot: {
    title: "ลืมรหัสผ่าน",
    description: "กรอกอีเมลที่ผูกกับบัญชีเพื่อรับลิงก์ตั้งรหัสผ่านใหม่",
    submitLabel: "ส่งลิงก์ตั้งรหัสผ่าน",
  },
  reset: {
    title: "ตั้งรหัสผ่านใหม่",
    description: "กำหนดรหัสผ่านใหม่สำหรับบัญชีบุคลากรของคุณ",
    submitLabel: "ตั้งรหัสผ่านใหม่",
  },
} as const;

export type AuthMode = keyof typeof authModes;
