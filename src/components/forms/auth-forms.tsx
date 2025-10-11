"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";
import { api } from "@/lib/api";
import { useSession } from "@/providers/session-provider";
import {
  clearPendingRegistration,
  savePendingRegistration,
} from "@/lib/pending-registration";

const loginSchema = z.object({
  email: z.string().email("กรุณากรอกอีเมลให้ถูกต้อง"),
  password: z.string().min(6, "กรุณากรอกรหัสผ่านอย่างน้อย 6 ตัวอักษร"),
});

type LoginSchema = z.infer<typeof loginSchema>;

const registerSchema = z
  .object({
    role: z.enum(["student", "instructor"]),
    fullName: z.string().min(2, "กรุณากรอกชื่อ-สกุล"),
    email: z.string().email("กรุณากรอกอีเมลให้ถูกต้อง"),
    password: z.string().min(8, "รหัสผ่านต้องไม่น้อยกว่า 8 ตัวอักษร"),
    gender: z.enum(["male", "female"]),
    birthdate: z.string().min(1, "กรุณาเลือกวันเกิด"),
    age: z.number().min(10, "อายุต้องไม่น้อยกว่า 10 ปี").max(100, "อายุต้องไม่เกิน 100 ปี"),
    classCode: z.string().optional(),
  })
  .refine(
    (data) => data.role === "instructor" || Boolean(data.classCode),
    "นักเรียนต้องกรอกรหัสชั้นเรียน",
  );

type RegisterSchema = z.infer<typeof registerSchema>;

export function LoginForm() {
  const router = useRouter();
  const { setSession } = useSession();
  const [error, setError] = useState<string>();
  const form = useForm<LoginSchema>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginSchema) => {
    setError(undefined);
    try {
      const session = await api.login(values);
      setSession(session);
      router.push("/dashboard");
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : "ไม่สามารถเข้าสู่ระบบได้";
      setError(errorMessage);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-4"
      >
        {error && <Alert message={error} />}
        <div>
          <label className="mb-1 block text-sm font-medium">อีเมล</label>
          <Input
            type="email"
            autoComplete="email"
            {...form.register("email")}
          />
          {form.formState.errors.email && (
            <p className="mt-1 text-xs text-rose-500">
              {form.formState.errors.email.message}
            </p>
          )}
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">รหัสผ่าน</label>
          <Input
            type="password"
            autoComplete="current-password"
            {...form.register("password")}
          />
          {form.formState.errors.password && (
            <p className="mt-1 text-xs text-rose-500">
              {form.formState.errors.password.message}
            </p>
          )}
        </div>
        <Button
          type="submit"
          loading={form.formState.isSubmitting}
          className="w-full"
        >
          เข้าสู่ระบบ
        </Button>
      </form>

      <StudentQuickLogin />
    </div>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const { setSession } = useSession();
  const [error, setError] = useState<string>();

  const form = useForm<RegisterSchema>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: "student",
      fullName: "",
      email: "",
      password: "",
      gender: "female",
      birthdate: "",
      age: undefined,
      classCode: "",
    },
  });

  const watchedRole = form.watch("role");

  const onSubmit = async (values: RegisterSchema) => {
    setError(undefined);
    if (values.role === "student") {
      try {
        await api.sendOTP(values.email);
        savePendingRegistration(values);
        router.push(`/verify-otp?email=${encodeURIComponent(values.email)}`);
      } catch (err) {
        console.error(err);
        const errorMessage = err instanceof Error ? err.message : "ไม่สามารถส่งรหัส OTP ได้";
        setError(errorMessage);
      }
      return;
    }

    try {
      const session = await api.register({
        ...values,
        otpVerified: true,
      });
      clearPendingRegistration();
      setSession(session);
      router.push("/dashboard");
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : "ไม่สามารถลงทะเบียนได้";
      setError(errorMessage);
    }
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="grid grid-cols-1 gap-4 md:grid-cols-2"
    >
      {error && (
        <div className="md:col-span-2">
          <Alert message={error} />
        </div>
      )}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">บทบาท</label>
        <Select {...form.register("role")}>
          <option value="student">นักเรียน</option>
          <option value="instructor">ครูผู้สอน</option>
        </Select>
      </div>
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">ชื่อ-สกุล</label>
        <Input {...form.register("fullName")} />
        {form.formState.errors.fullName && (
          <p className="mt-1 text-xs text-rose-500">
            {form.formState.errors.fullName.message}
          </p>
        )}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">อีเมล</label>
        <Input type="email" autoComplete="email" {...form.register("email")} />
        {form.formState.errors.email && (
          <p className="mt-1 text-xs text-rose-500">
            {form.formState.errors.email.message}
          </p>
        )}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">รหัสผ่าน</label>
        <Input
          type="password"
          autoComplete="new-password"
          {...form.register("password")}
        />
        {form.formState.errors.password && (
          <p className="mt-1 text-xs text-rose-500">
            {form.formState.errors.password.message}
          </p>
        )}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">เพศ</label>
        <Select {...form.register("gender")}>
          <option value="female">หญิง</option>
          <option value="male">ชาย</option>
        </Select>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">วันเดือนปีเกิด</label>
        <Input type="date" {...form.register("birthdate")} />
        {form.formState.errors.birthdate && (
          <p className="mt-1 text-xs text-rose-500">
            {form.formState.errors.birthdate.message}
          </p>
        )}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">อายุ (ปี)</label>
        <Input 
          type="number" 
          placeholder="กรอกอายุ" 
          min="10"
          max="100"
          {...form.register("age", { valueAsNumber: true })} 
        />
        {form.formState.errors.age && (
          <p className="mt-1 text-xs text-rose-500">
            {form.formState.errors.age.message}
          </p>
        )}
      </div>
      {watchedRole === "student" && (
        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-medium">
            รหัสชั้นเรียน (Class Code)
          </label>
          <Input
            placeholder="เช่น ABC123"
            {...form.register("classCode")}
            autoComplete="off"
          />
          {form.formState.errors.classCode && (
            <p className="mt-1 text-xs text-rose-500">
              {form.formState.errors.classCode.message as string}
            </p>
          )}
        </div>
      )}
      <div className="md:col-span-2">
        <Button
          type="submit"
          loading={form.formState.isSubmitting}
          className="w-full"
        >
          ลงทะเบียน
        </Button>
      </div>
    </form>
  );
}

const DEFAULT_STUDENT_EMAIL_DOMAIN =
  process.env.NEXT_PUBLIC_STUDENT_EMAIL_DOMAIN || "student.wth.ac.th";

function StudentQuickLogin() {
  const router = useRouter();
  const { setSession } = useSession();
  const [studentId, setStudentId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [info, setInfo] = useState<string>();
  const [loading, setLoading] = useState(false);

  const computedEmail = useMemo(() => {
    const trimmedId = studentId.trim();
    if (!trimmedId) {
      return `studentId@${DEFAULT_STUDENT_EMAIL_DOMAIN}`;
    }
    return `${trimmedId}@${DEFAULT_STUDENT_EMAIL_DOMAIN}`;
  }, [studentId]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(undefined);
    const trimmedId = studentId.trim();
    if (!trimmedId) {
      setError("กรุณากรอกรหัสนักศึกษา");
      return;
    }

    const passwordToUse = (password || studentId).trim();
    const email = `${trimmedId}@${DEFAULT_STUDENT_EMAIL_DOMAIN}`;

    try {
      setLoading(true);
      const session = await api.login({
        email,
        password: passwordToUse,
      });
      setSession(session);
      setInfo(
        `เข้าสู่ระบบสำเร็จด้วยบัญชี ${email}. กรุณาเปลี่ยนรหัสผ่านภายหลังเพื่อความปลอดภัย`,
      );
      router.push("/dashboard");
    } catch (err) {
      console.error(err);
      const errorMessage =
        err instanceof Error
          ? err.message
          : "ไม่สามารถเข้าสู่ระบบด้วยรหัสนักศึกษาได้";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-dashed border-border/70 bg-surface px-4 py-5 text-sm text-muted">
      <h3 className="text-base font-semibold text-primary">
        หรือลองเข้าสู่ระบบด้วยรหัสนักศึกษา
      </h3>
      <p className="mt-1 text-xs text-muted">
        สำหรับนักเรียนที่ถูกนำเข้าด้วยไฟล์ CSV หากครูไม่ได้ระบุอีเมล ระบบจะสร้างให้อัตโนมัติในรูปแบบ
        <code className="mx-1 rounded bg-accent/10 px-2 py-0.5 text-[0.75rem] text-accent">
          {computedEmail}
        </code>
        และรหัสผ่านเริ่มต้นคือรหัสนักศึกษา
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        {error && <Alert message={error} />}
        {info && <Alert variant="info" message={info} />}
        <div>
          <label className="mb-1 block text-xs font-medium text-primary">
            รหัสนักศึกษา
          </label>
          <Input
            value={studentId}
            onChange={(event) => setStudentId(event.target.value)}
            placeholder="เช่น 65012345"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-primary">
            รหัสผ่าน (เว้นว่างหากใช้รหัสนักศึกษา)
          </label>
          <Input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="ใส่รหัสผ่านหากครูตั้งค่าไว้"
          />
        </div>
        <Button type="submit" loading={loading} className="w-full">
          เข้าสู่ระบบด้วยรหัสนักศึกษา
        </Button>
      </form>

      <p className="mt-4 text-xs text-muted">
        หากเข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบกับครูผู้สอนว่าอีเมลที่ใช้สมัครคืออะไร หรือทำการลงทะเบียนด้วยตนเองอีกครั้ง
      </p>
    </div>
  );
}
