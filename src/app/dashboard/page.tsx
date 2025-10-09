"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR, { type KeyedMutator } from "swr";
import { AppShell } from "@/components/layout/app-shell";
import { MetricCard } from "@/components/dashboard/metric-card";
import { ResultTable } from "@/components/dashboard/result-table";
import { ClassRoster } from "@/components/dashboard/class-roster";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { api } from "@/lib/api";
import { TEST_LABELS } from "@/lib/constants";
import type {
  InstructorDashboardPayload,
  StudentDashboardPayload,
  TestResult,
  TestType,
} from "@/lib/types";
import { useSession } from "@/providers/session-provider";
import { formatNumber } from "@/lib/utils";

export default function DashboardPage() {
  const router = useRouter();
  const { session, isRestoring } = useSession();
  const [selectedClassId, setSelectedClassId] = useState<string>();

  useEffect(() => {
    if (!isRestoring && !session?.user) {
      router.replace("/");
    }
  }, [isRestoring, session, router]);

  const { data, error, isLoading, mutate } = useSWR<
    StudentDashboardPayload | InstructorDashboardPayload
  >(
    session?.user
      ? [
          "dashboard",
          session.user.role,
          selectedClassId ?? "default",
          session.token,
        ]
      : null,
    () =>
      session?.user?.role === "student"
        ? api.getStudentDashboard(session.token)
        : api.getInstructorDashboard(session!.token, selectedClassId),
    {
      revalidateOnFocus: false,
    },
  );

  useEffect(() => {
    if (
      session?.user?.role === "instructor" &&
      data &&
      "classes" in data &&
      data.classes.length &&
      !selectedClassId
    ) {
      setSelectedClassId(data.classes[0].id);
    }
  }, [data, session, selectedClassId]);

  if (!session?.user) {
    return null;
  }

  if (error) {
    return (
      <AppShell
        title="แดชบอร์ด"
        description="ไม่สามารถดึงข้อมูลได้ กรุณาลองใหม่"
        actions={
          <Button variant="secondary" onClick={() => mutate()}>
            🔄 ลองใหม่
          </Button>
        }
      >
        <div className="rounded-3xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
          <div className="text-4xl mb-4">⚠️</div>
          <h4 className="text-base font-semibold text-rose-600 mb-2">
            เกิดข้อผิดพลาดในการโหลดข้อมูล
          </h4>
          <p className="text-sm text-rose-600/80 mb-4">
            {error?.message || "ตรวจสอบการตั้งค่า Apps Script URL และ API Key อีกครั้ง"}
          </p>
          <div className="text-xs text-rose-600/60 bg-rose-500/5 rounded-lg p-3">
            <p>💡 ขั้นตอนการแก้ไข:</p>
            <ul className="text-left mt-2 space-y-1">
              <li>1. ตรวจสอบไฟล์ .env.local</li>
              <li>2. ยืนยันว่า Apps Script ได้ deploy แล้ว</li>
              <li>3. ตรวจสอบว่า API Key ถูกต้อง</li>
            </ul>
          </div>
        </div>
      </AppShell>
    );
  }

  if (isLoading || !data) {
    return (
      <AppShell
        title="แดชบอร์ด"
        description="🔄 กำลังดึงข้อมูลจาก Google Sheets..."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-3xl bg-surface-strong border border-border shadow-sm relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-surface/50 to-transparent animate-shimmer"></div>
            </div>
          ))}
        </div>
        <div className="text-center py-8">
          <div className="inline-flex items-center gap-2 text-sm text-muted">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent"></div>
            กำลังโหลดข้อมูลการทดสอบ...
          </div>
        </div>
      </AppShell>
    );
  }

  return session.user.role === "student"
    ? renderStudentDashboard(data as StudentDashboardPayload, mutate)
    : renderInstructorDashboard(
        data as InstructorDashboardPayload,
        selectedClassId,
        setSelectedClassId,
        mutate,
      );
}

function renderStudentDashboard(
  data: StudentDashboardPayload,
  mutate: KeyedMutator<StudentDashboardPayload | InstructorDashboardPayload>,
) {
  const latestByTest = computeLatestByTest(data.results);

  return (
    <AppShell
      title="ผลการทดสอบของฉัน"
      description="ตรวจสอบความก้าวหน้าของคุณเทียบกับเกณฑ์มาตรฐานล่าสุด"
      actions={
        <Button variant="secondary" onClick={() => mutate()}>
          รีเฟรชข้อมูล
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Object.entries(TEST_LABELS).map(([test, label]) => {
          const latest = latestByTest[test as TestType];
          const trendValue = latest
            ? calculateTrend(data.historyByTest[test as TestType] ?? [])
            : undefined;
          return (
            <MetricCard
              key={test}
              label={label}
              value={
                latest
                  ? formatNumber(latest.derivedValue ?? latest.value)
                  : "—"
              }
              suffix={latest ? "" : undefined}
              className="h-full"
              trend={
                latest && trendValue !== undefined
                  ? {
                      value: trendValue,
                      label: latest.evaluation,
                    }
                  : undefined
              }
            />
          );
        })}
      </div>

      <div>
        <h2 className="text-lg font-semibold text-primary">
          ประวัติการทดสอบล่าสุด
        </h2>
        <p className="mb-4 mt-1 text-sm text-muted">
          ระบบจะเลือกใช้ค่าที่ดีที่สุดและอัปเดตการประเมินอัตโนมัติ
        </p>
        <ResultTable rows={data.results} />
      </div>
    </AppShell>
  );
}

function renderInstructorDashboard(
  data: InstructorDashboardPayload,
  selectedClassId: string | undefined,
  setSelectedClassId: (id: string) => void,
  mutate: KeyedMutator<StudentDashboardPayload | InstructorDashboardPayload>,
) {
  const selectedClass = data.classes.find((item) => item.id === selectedClassId);

  return (
    <AppShell
      title="ภาพรวมชั้นเรียน"
      description="ติดตามผลการทดสอบของนักเรียนในชั้นเรียนที่คุณดูแล"
      actions={
        <div className="flex items-center gap-3">
          <Select
            value={selectedClassId}
            onChange={(event) => setSelectedClassId(event.target.value)}
          >
            {data.classes.map((klass) => (
              <option key={klass.id} value={klass.id}>
                {klass.className} · {klass.classCode}
              </option>
            ))}
          </Select>
          <Button variant="secondary" onClick={() => mutate()}>
            รีเฟรชข้อมูล
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.classes.map((klass) => (
          <MetricCard
            key={klass.id}
            label={klass.className}
            value={klass.studentCount}
            suffix="คน"
            trend={
              klass.latestAverages.bmi
                ? {
                    value: klass.latestAverages.bmi,
                    label: "ค่า BMI เฉลี่ย",
                  }
                : undefined
            }
            className={
              klass.id === selectedClassId ? "border-accent/60 shadow-md" : ""
            }
          />
        ))}
      </div>

      <div>
        <h2 className="text-lg font-semibold text-primary">
          รายละเอียดผลการทดสอบรายบุคคล
        </h2>
        <p className="mb-4 mt-1 text-sm text-muted">
          เลือกชั้นเรียนเพื่อดูผลล่าสุดของนักเรียนแต่ละคนในทุกการทดสอบ
        </p>
        {selectedClass && data.roster ? (
          <ClassRoster roster={data.roster} />
        ) : (
          <EmptyState
            title="ยังไม่มีข้อมูลนักเรียน"
            description="เมื่อมีนักเรียนลงทะเบียนหรือบันทึกผล ระบบจะแสดงข้อมูลที่นี่"
          />
        )}
      </div>
    </AppShell>
  );
}

function calculateTrend(results: TestResult[]) {
  if (results.length < 2) return undefined;
  const [latest, previous] = results;
  if (!latest || !previous) return undefined;
  const diff =
    (latest.derivedValue ?? latest.value) -
    (previous.derivedValue ?? previous.value);
  const base = previous.derivedValue ?? previous.value;
  if (base === 0) return diff;
  return (diff / base) * 100;
}

function computeLatestByTest(results: TestResult[]) {
  const map: Record<TestType, TestResult | undefined> = {
    bmi: undefined,
    sit_and_reach: undefined,
    hand_grip: undefined,
    chair_stand: undefined,
    step_up: undefined,
  };

  results.forEach((result) => {
    const current = map[result.testType];
    if (
      !current ||
      new Date(result.recordedAt).getTime() >
        new Date(current.recordedAt).getTime()
    ) {
      map[result.testType] = result;
    }
  });

  return map;
}
