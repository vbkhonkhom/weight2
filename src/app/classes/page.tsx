"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { api } from "@/lib/api";
import type { InstructorDashboardPayload } from "@/lib/types";
import { useSession } from "@/providers/session-provider";

export default function ClassesPage() {
  const router = useRouter();
  const { session, isRestoring } = useSession();
  const [error, setError] = useState<string>();
  const [className, setClassName] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (!isRestoring && session?.user?.role !== "instructor") {
      router.replace("/");
    }
  }, [session, isRestoring, router]);

  const { data, mutate, isLoading } = useSWR<InstructorDashboardPayload>(
    session?.user?.role === "instructor" ? ["classes", session.token] : null,
    () => api.getInstructorDashboard(session!.token),
    {
      revalidateOnFocus: false,
    },
  );

  if (session?.user?.role !== "instructor") {
    return null;
  }

  const handleCreateClass = async () => {
    if (!className.trim()) {
      setError("กรุณากรอกชื่อชั้นเรียน");
      return;
    }

    try {
      setError(undefined);
      setIsCreating(true);
      await api.createClass(session.token, className.trim());
      setClassName("");
      await mutate();
    } catch (err) {
      console.error(err);
      setError("ไม่สามารถสร้างชั้นเรียนใหม่ได้");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <AppShell
      title="จัดการชั้นเรียน"
      description="สร้างและแชร์รหัสชั้นเรียนให้กับนักเรียนเพื่อเริ่มบันทึกผล"
      actions={
        <Button
          variant="secondary"
          onClick={() =>
            window.open(
              "https://docs.google.com/spreadsheets/d/1AZ3_0g6bGya0sa2Ij1zKJZXNl3uS5P1etYL3csKt-HY/edit?usp=sharing",
              "_blank",
            )
          }
        >
          เปิด Google Sheet
        </Button>
      }
    >
      <Card>
        <CardHeader
          title="สร้างชั้นเรียนใหม่"
          description="ระบบจะสร้างรหัสชั้นเรียน 6 หลักโดยอัตโนมัติและบันทึกลงชีต `Classes`"
          action={
            <Button onClick={handleCreateClass} loading={isCreating}>
              สร้างชั้นเรียน
            </Button>
          }
        />
        {error && <Alert message={error} className="mb-4" />}
        <Input
          placeholder="ชื่อชั้นเรียน เช่น PE รุ่น 1/2568"
          value={className}
          onChange={(event) => setClassName(event.target.value)}
        />
      </Card>

      <div>
        <h2 className="text-lg font-semibold text-primary mt-8">
          ชั้นเรียนทั้งหมด
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted">
          แชร์ Class Code ให้นักเรียนใช้ลงทะเบียนในระบบ
        </p>

        {isLoading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, index) => (
              <div
                key={index}
                className="h-32 animate-pulse rounded-3xl bg-surface-strong"
              />
            ))}
          </div>
        )}

        {!isLoading && data && data.classes.length === 0 && (
          <EmptyState
            title="ยังไม่มีชั้นเรียน"
            description="สร้างชั้นเรียนแรกของคุณเพื่อเริ่มต้นใช้งานระบบ"
          />
        )}

        {!isLoading && data && data.classes.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {data.classes.map((klass) => (
              <div
                key={klass.id}
                className="rounded-3xl border border-border bg-surface-strong p-6 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-primary">
                      {klass.className}
                    </h3>
                    <p className="text-xs uppercase tracking-wider text-muted">
                      Class Code: {klass.classCode}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      navigator.clipboard?.writeText(klass.classCode)
                    }
                  >
                    คัดลอกรหัส
                  </Button>
                </div>
                <dl className="mt-4 space-y-2 text-sm text-muted">
                  <div className="flex justify-between">
                    <dt>จำนวนนักเรียน</dt>
                    <dd>{klass.studentCount ?? 0} คน</dd>
                  </div>
                  {klass.latestAverages.bmi && (
                    <div className="flex justify-between">
                      <dt>BMI เฉลี่ยล่าสุด</dt>
                      <dd>{klass.latestAverages.bmi.toFixed(1)}</dd>
                    </div>
                  )}
                </dl>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
