"use client";

import { useState } from "react";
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
  );
}

export function RegisterForm() {
  const router = useRouter();
  const { setSession } = useSession();
  const [error, setError] = useState<string>();
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState<string>();
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  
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
  const watchedEmail = form.watch("email");

  const sendOTP = async () => {
    if (!watchedEmail || !watchedEmail.includes("@")) {
      setOtpError("กรุณากรอกอีเมลให้ถูกต้องก่อน");
      return;
    }
    
    setSendingOtp(true);
    setOtpError(undefined);
    try {
      await api.sendOTP(watchedEmail);
      setOtpSent(true);
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : "ไม่สามารถส่ง OTP ได้";
      setOtpError(errorMessage);
    } finally {
      setSendingOtp(false);
    }
  };

  const verifyOTP = async () => {
    if (!otp || otp.length !== 6) {
      setOtpError("กรุณากรอกรหัส OTP 6 หลัก");
      return;
    }
    
    setVerifyingOtp(true);
    setOtpError(undefined);
    try {
      await api.verifyOTP(watchedEmail, otp);
      setOtpVerified(true);
      setOtpError(undefined);
      
      // เมื่อยืนยัน OTP สำเร็จแล้ว ให้ทำการสมัครสมาชิกและเข้าสู่ระบบทันที
      const formData = form.getValues();
      const { token, user } = await api.register(formData);
      setSession({ token, user });
      router.push("/dashboard");
      
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : "ไม่สามารถยืนยัน OTP ได้";
      setOtpError(errorMessage);
    } finally {
      setVerifyingOtp(false);
    }
  };

  const onSubmit = async (values: RegisterSchema) => {
    setError(undefined);
    
    // เช็คการยืนยัน OTP สำหรับนักเรียน (ถ้ายังไม่ได้ยืนยัน)
    if (values.role === "student" && !otpVerified) {
      setError("กรุณายืนยัน OTP ก่อนลงทะเบียน");
      return;
    }
    
    // สำหรับนักเรียนที่ยืนยัน OTP แล้ว จะได้เข้าสู่ระบบไปแล้วตอนยืนยัน OTP
    // ส่วนนี้จะใช้สำหรับครูผู้สอนเท่านั้น
    if (values.role === "instructor") {
      try {
        const session = await api.register({
          ...values,
          otpVerified: true,
        });
        setSession(session);
        router.push("/dashboard");
      } catch (err) {
        console.error(err);
        const errorMessage = err instanceof Error ? err.message : "ไม่สามารถลงทะเบียนได้";
        setError(errorMessage);
      }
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
        <div className="flex gap-2">
          <Input type="email" autoComplete="email" {...form.register("email")} />
          {watchedRole === "student" && !otpVerified && (
            <Button
              type="button"
              onClick={sendOTP}
              loading={sendingOtp}
              disabled={!watchedEmail || otpSent}
              variant="secondary"
              size="sm"
            >
              {otpSent ? "ส่งแล้ว" : "ส่ง OTP"}
            </Button>
          )}
        </div>
        {form.formState.errors.email && (
          <p className="mt-1 text-xs text-rose-500">
            {form.formState.errors.email.message}
          </p>
        )}
        {watchedRole === "student" && otpSent && !otpVerified && (
          <div className="mt-2 space-y-2">
            <div className="flex gap-2">
              <Input
                type="text"
                placeholder="กรอกรหัส OTP 6 หลัก"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength={6}
                className="flex-1"
              />
              <Button
                type="button"
                onClick={verifyOTP}
                loading={verifyingOtp}
                size="sm"
              >
                ยืนยัน
              </Button>
            </div>
            {otpError && (
              <p className="text-xs text-rose-500">{otpError}</p>
            )}
          </div>
        )}
        {watchedRole === "student" && otpVerified && (
          <p className="mt-1 text-xs text-green-600">✓ ยืนยันอีเมลสำเร็จ</p>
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
      {/* แสดงปุ่มลงทะเบียนเฉพาะครูผู้สอน หรือนักเรียนที่ยังไม่ได้ยืนยัน OTP */}
      {(watchedRole === "instructor" || (watchedRole === "student" && !otpVerified)) && (
        <div className="md:col-span-2">
          <Button
            type="submit"
            loading={form.formState.isSubmitting}
            className="w-full"
            disabled={watchedRole === "student" && !otpVerified}
          >
            ลงทะเบียน
          </Button>
        </div>
      )}
      
      {/* แสดงข้อความสำหรับนักเรียนที่ยืนยัน OTP สำเร็จแล้ว */}
      {watchedRole === "student" && otpVerified && (
        <div className="md:col-span-2 text-center">
          <p className="text-green-600 font-medium">
            ✓ ลงทะเบียนสำเร็จแล้ว กำลังเปลี่ยนหน้า...
          </p>
        </div>
      )}
    </form>
  );
}
