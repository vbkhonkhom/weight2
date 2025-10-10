"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoginForm, RegisterForm } from "@/components/forms/auth-forms";
import { Button } from "@/components/ui/button";
import { useSession } from "@/providers/session-provider";
import { cn } from "@/lib/utils";

const HIGHLIGHTS = [
  "รองรับการทดสอบสมรรถภาพทางกาย 5 รายการตามกรมพลศึกษา",
  "ประมวลผลเปรียบเทียบเกณฑ์มาตรฐานแบบอัตโนมัติ",
  "เชื่อมต่อ Google Sheets ผ่าน Google Apps Script อย่างปลอดภัย",
];

export default function Home() {
  const router = useRouter();
  const { session, isRestoring } = useSession();
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");

  // Remove auto-redirect to allow users to see the landing page
  // Users will be redirected only after successful login via the LoginForm
  
  // Optional: Add a "Go to Dashboard" button for existing logged-in users
  const canAccessDashboard = session?.user && session?.token;

  return (
    <div className="grid min-h-screen grid-cols-1 bg-gradient-to-br from-surface to-surface-strong lg:grid-cols-[1.1fr_1fr]">
      <section className="flex flex-col justify-between px-8 py-12 text-primary sm:px-12 lg:px-16">
        <div>
          <span className="inline-flex items-center rounded-full bg-accent/15 px-4 py-1 text-xs font-semibold text-accent">
            🏃‍♀️ WTH Fitness App
          </span>
          <h1 className="mt-6 text-3xl font-semibold leading-tight sm:text-4xl">
            ระบบประเมินสมรรถภาพทางกาย
            <br />
            <span className="text-accent">สำหรับครูผู้สอนและนักเรียน</span>
          </h1>
          <p className="mt-4 max-w-xl text-base text-muted">
            บันทึกผลการทดสอบ เปรียบเทียบกับเกณฑ์มาตรฐานของกรมพลศึกษา
            และดูความก้าวหน้าของนักเรียนแต่ละคนผ่านแดชบอร์ดเดียว
          </p>
          <ul className="mt-8 space-y-3 text-sm text-primary">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-accent/20 text-accent text-xs">
                  ✓
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-12 rounded-3xl border border-border bg-surface-strong p-6 shadow-xl sm:p-8">
          <h2 className="text-lg font-semibold text-primary">
            🗂️ โครงสร้างข้อมูลที่ใช้
          </h2>
          <p className="mt-2 text-sm text-muted">
            โปรแกรมเชื่อมต่อกับ Google Sheets ผ่าน Apps Script 
            อ้างอิงชีต <code className="bg-accent/10 px-2 py-1 rounded text-accent">Users</code>, 
            <code className="bg-accent/10 px-2 py-1 rounded text-accent">Classes</code>, 
            <code className="bg-accent/10 px-2 py-1 rounded text-accent">TestResults</code>
            และ <code className="bg-accent/10 px-2 py-1 rounded text-accent">Standards</code>
            เพื่อประเมินผลตามช่วงอายุและเพศของนักเรียน
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center bg-surface-strong px-6 py-12 sm:px-10">
        <div className="w-full max-w-md rounded-3xl border border-border bg-white/80 p-8 shadow-2xl backdrop-blur">
          {canAccessDashboard && !isRestoring ? (
            /* Already logged in - show dashboard access */
            <div className="text-center">
              <div className="mb-4 rounded-full bg-green-100 p-3 mx-auto w-fit">
                <div className="text-green-600 text-2xl">✓</div>
              </div>
              <h3 className="text-lg font-semibold text-primary mb-2">
                ยินดีต้อนรับกลับ!
              </h3>
              <p className="text-sm text-muted mb-6">
                คุณได้เข้าสู่ระบบแล้ว สามารถเข้าใช้งานแดชบอร์ดได้เลย
              </p>
              <div className="space-y-3">
                <Button
                  onClick={() => router.push("/dashboard")}
                  className="w-full"
                >
                  เข้าสู่แดชบอร์ด
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    // Clear session data
                    localStorage.removeItem('wthFitness.session');
                    window.location.reload();
                  }}
                  className="w-full text-sm"
                >
                  ออกจากระบบ
                </Button>
              </div>
            </div>
          ) : (
            /* Not logged in - show login/register forms */
            <>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-semibold transition",
                    activeTab === "login"
                      ? "bg-accent text-white"
                      : "text-muted hover:bg-accent/10",
                  )}
                  onClick={() => setActiveTab("login")}
                >
                  เข้าสู่ระบบ
                </button>
                <button
                  type="button"
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-semibold transition",
                    activeTab === "register"
                      ? "bg-accent text-white"
                      : "text-muted hover:bg-accent/10",
                  )}
                  onClick={() => setActiveTab("register")}
                >
                  ลงทะเบียน
                </button>
              </div>
              <div className="mt-6">
                {activeTab === "login" ? <LoginForm /> : <RegisterForm />}
              </div>
            </>
          )}
          <div className="mt-8 rounded-2xl bg-surface px-4 py-3 text-xs text-muted">
            <p>
              ใช้งานครั้งแรก? ตรวจสอบคู่มือการตั้งค่า Google Apps Script และ
              Sheet ภายในเอกสารของโปรเจ็กต์
            </p>
          </div>
          <div className="mt-6 flex items-center justify-between text-xs text-muted">
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                window.open(
                  "https://docs.google.com/spreadsheets/d/1AZ3_0g6bGya0sa2Ij1zKJZXNl3uS5P1etYL3csKt-HY/edit?usp=sharing",
                  "_blank",
                )
              }
            >
              เปิด Google Sheet ตัวอย่าง
            </Button>
            <span>รองรับการดีพลอยบน Vercel</span>
          </div>
        </div>
      </section>
    </div>
  );
}
