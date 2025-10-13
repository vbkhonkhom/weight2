"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { AppShell } from "@/components/layout/app-shell";
import { InstructorDashboard } from "@/components/instructor/instructor-dashboard";
import { useSession } from "@/providers/session-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert } from "@/components/ui/alert";
import { ResultTable } from "@/components/dashboard/result-table";
import { EvaluationBadge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { formatNumber, formatTestName } from "@/lib/utils";
import type { SessionPayload, StudentDashboardPayload, TestResult, TestType } from "@/lib/types";
import { differenceInDays, format } from "date-fns";
import { th } from "date-fns/locale";

export default function DashboardPage() {
  const router = useRouter();
  const { session, isRestoring } = useSession();

  // allow mock mode for dev
  const useMockData = process.env.NEXT_PUBLIC_USE_MOCKS === "true";

  useEffect(() => {
    if (!isRestoring && !session?.user && !useMockData) {
      router.replace("/");
    }
  }, [isRestoring, session, useMockData, router]);

  if (isRestoring) {
    return (
      <AppShell title="กำลังโหลด...">
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">กำลังโหลด...</p>
          </div>
        </div>
      </AppShell>
    );
  }

  if (!session?.user && !useMockData) {
    return null;
  }

  const mockUser = {
    id: "mock-user-1",
    role: "student" as const,
    fullName: "Mock Student",
    email: "student@example.com",
    gender: "male" as const,
    birthdate: "2000-01-01",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const currentUser = session?.user || (useMockData ? mockUser : null);
  const dashboardTitle =
    currentUser?.role === "instructor" ? "Dashboard อาจารย์" : "Dashboard นักเรียน";

  return (
    <AppShell title={dashboardTitle}>
      {currentUser?.role === "instructor" ? (
        <InstructorDashboard />
      ) : (
        <StudentDashboard session={session} useMockData={useMockData} />
      )}
    </AppShell>
  );
}

/* ---------------------- Student Dashboard (client) ---------------------- */

const STUDENT_TEST_ORDER: TestType[] = ["bmi", "sit_and_reach", "hand_grip", "chair_stand", "step_up"];
const STUDENT_TEST_ROUTES: Record<TestType, string> = {
  bmi: "/tests/bmi",
  sit_and_reach: "/tests/flexibility",
  hand_grip: "/tests/strength",
  chair_stand: "/dashboard/tests",
  step_up: "/tests/endurance",
};

function toValidDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getValidTime(value?: string | null) {
  const date = toValidDate(value);
  return date ? date.getTime() : 0;
}

function safeFormatDate(value?: string | null, fmt = "d MMM yyyy", fallback = "ยังไม่มีข้อมูล") {
  const date = toValidDate(value);
  if (!date) return fallback;
  try {
    return format(date, fmt, { locale: th });
  } catch {
    return fallback;
  }
}

function StudentDashboard({
  session,
  useMockData,
}: {
  session: SessionPayload | null;
  useMockData: boolean;
}) {
  const router = useRouter();

  const token = session?.token ?? (useMockData ? "mock-token" : undefined);

  const { data, error, isLoading, mutate } = useSWR<StudentDashboardPayload>(
    token ? ["student-dashboard", token] : null,
    ([, currentToken]: [string, string]) => api.getStudentDashboard(currentToken),
    { revalidateOnFocus: true }
  );

  const latestByTest = useMemo(() => {
    const result: Partial<Record<TestType, TestResult>> = {};
    if (!data?.historyByTest) return result;
    (Object.keys(data.historyByTest) as TestType[]).forEach((test) => {
      const history = data.historyByTest[test];
      if (history?.length) {
        const sorted = [...history].sort(
          (a, b) => getValidTime(b.recordedAt) - getValidTime(a.recordedAt)
        );
        result[test] = sorted[0];
      }
    });
    return result;
  }, [data?.historyByTest]);

  const recentResults = useMemo(() => {
    if (!data?.results?.length) return [] as TestResult[];
    return [...data.results]
      .sort((a, b) => getValidTime(b.recordedAt) - getValidTime(a.recordedAt))
      .slice(0, 6);
  }, [data?.results]);

  const hasTestData = (data?.results?.length ?? 0) > 0;

  const testsNeedingUpdate = useMemo(() => {
    return STUDENT_TEST_ORDER.filter((test) => {
      const latest = latestByTest[test];
      if (!latest) return true;
      const recordedDate = toValidDate(latest.recordedAt);
      if (!recordedDate) return true;
      return differenceInDays(new Date(), recordedDate) >= 30;
    });
  }, [latestByTest]);

  const progressInsights = useMemo(() => {
    if (!data?.historyByTest) return [] as Array<{ test: TestType; change: number; latest: TestResult; previous: TestResult }>;
    const insights: Array<{ test: TestType; change: number; latest: TestResult; previous: TestResult }> = [];
    (Object.keys(data.historyByTest) as TestType[]).forEach((test) => {
      const history = data.historyByTest?.[test];
      if (!history || history.length < 2) return;
      const sorted = [...history].sort(
        (a, b) => getValidTime(b.recordedAt) - getValidTime(a.recordedAt)
      );
      const [latest, previous] = sorted;
      const latestValue = Number(latest.derivedValue ?? latest.value);
      const previousValue = Number(previous.derivedValue ?? previous.value);
      if (Number.isNaN(latestValue) || Number.isNaN(previousValue)) return;
      const change = latestValue - previousValue;
      if (change === 0) return;
      insights.push({ test, change, latest, previous });
    });
    return insights.sort((a, b) => Math.abs(b.change) - Math.abs(a.change)).slice(0, 3);
  }, [data?.historyByTest]);

  const focusAreas = useMemo(() => {
    const items: Array<{ test: TestType; latest?: TestResult; type: "missing" | "improve" }> = [];
    STUDENT_TEST_ORDER.forEach((test) => {
      const latest = latestByTest[test];
      if (!latest) {
        items.push({ test, type: "missing" });
        return;
      }
      const evaluation = String(latest.evaluation || "").toLowerCase();
      if (
        evaluation.includes("ควร") ||
        evaluation.includes("ปรับ") ||
        evaluation.includes("ต่ำ") ||
        evaluation.includes("ปรับปรุง")
      ) {
        items.push({ test, latest, type: "improve" });
      }
    });
    return items.slice(0, 3);
  }, [latestByTest]);

  const handleNavigateToTest = useCallback(
    (testType: TestType) => {
      router.push(STUDENT_TEST_ROUTES[testType] ?? "/dashboard/tests");
    },
    [router],
  );

  const handleNavigateToComparison = useCallback(() => {
    router.push("/comparison");
  }, [router]);

  const handleNavigateToStandards = useCallback(() => {
    router.push("/standards");
  }, [router]);

  const nextActions = useMemo(() => {
    const actions: Array<{
      title: string;
      description: string;
      cta: string;
      onClick: () => void;
    }> = [];

    testsNeedingUpdate.forEach((test) => {
      const latest = latestByTest[test];
      if (!latest) {
        actions.push({
          title: `ยังไม่เคยบันทึก ${formatTestName(test)}`,
          description: "เริ่มบันทึกผลครั้งแรกเพื่อให้ระบบติดตามความก้าวหน้า",
          cta: "บันทึกตอนนี้",
          onClick: () => handleNavigateToTest(test),
        });
      } else {
        const days = differenceInDays(new Date(), new Date(latest.recordedAt));
        actions.push({
          title: `${formatTestName(test)} ครั้งล่าสุดผ่านมา ${days} วัน`,
          description: "ลองกลับมาบันทึกผลอีกครั้งเพื่ออัปเดตข้อมูลให้ใหม่ล่าสุด",
          cta: "อัปเดตผล",
          onClick: () => handleNavigateToTest(test),
        });
      }
    });

    if (hasTestData) {
      actions.push({
        title: "ตรวจสอบแนวโน้มผลการทดสอบ",
        description: "ดูการเปลี่ยนแปลงแบบละเอียดในหน้าจอเปรียบเทียบผล",
        cta: "เปิดหน้าการเปรียบเทียบ",
        onClick: handleNavigateToComparison,
      });
    }

    actions.push({
      title: "ศึกษามาตรฐานกรมพลศึกษา",
      description: "ทำความเข้าใจเกณฑ์การประเมินเพื่อวางเป้าหมายที่เหมาะสม",
      cta: "เปิดหน้าดูเกณฑ์",
      onClick: handleNavigateToStandards,
    });

    return actions.slice(0, 4);
  }, [
    testsNeedingUpdate,
    hasTestData,
    latestByTest,
    handleNavigateToComparison,
    handleNavigateToStandards,
    handleNavigateToTest,
  ]);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handlePasswordChange = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordStatus(null);

    if (!session?.token) {
      setPasswordStatus({ type: "error", message: "ต้องเข้าสู่ระบบก่อนจึงจะเปลี่ยนรหัสผ่านได้" });
      return;
    }
    if (!currentPassword || !newPassword) {
      setPasswordStatus({ type: "error", message: "กรุณากรอกข้อมูลให้ครบถ้วน" });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordStatus({ type: "error", message: "รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร" });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: "error", message: "กรุณายืนยันรหัสผ่านใหม่ให้ตรงกัน" });
      return;
    }

    try {
      setChangingPassword(true);
      const response = await api.changePassword(session.token, {
        currentPassword,
        newPassword,
      });
      setPasswordStatus({
        type: "success",
        message: response.message ?? "เปลี่ยนรหัสผ่านเรียบร้อยแล้ว",
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      console.error(err);
      setPasswordStatus({
        type: "error",
        message: err instanceof Error ? err.message : "ไม่สามารถเปลี่ยนรหัสผ่านได้",
      });
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-accent/10 via-accent-light/10 to-accent/5 rounded-2xl p-6 border border-accent/20 shadow-soft">
        <h1 className="text-2xl font-bold text-primary mb-2">
          สวัสดี {session?.user?.fullName || session?.user?.email?.split("@")[0] || "นักเรียน"} 👋
        </h1>
        <p className="text-muted leading-relaxed">ติดตามและบันทึกผลการทดสอบสมรรถภาพกายของคุณ</p>
      </div>

      {error && (
        <Alert
          variant="error"
          message={error instanceof Error ? error.message : "ไม่สามารถโหลดข้อมูลแดชบอร์ดได้"}
        />
      )}

      <div className="flex flex-wrap justify-start sm:justify-end">
        <Button
          variant="ghost"
          size="sm"
          className="w-full sm:w-auto"
          onClick={() => mutate()}
          disabled={isLoading}
        >
          รีเฟรชข้อมูล
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card
          className="p-4 sm:p-6 hover:shadow-medium transition-all duration-200 cursor-pointer group border-2 hover:border-accent/20"
          onClick={() => handleNavigateToTest("bmi")}
        >
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-r from-accent/20 to-accent-light/20 rounded-xl flex items-center justify-center group-hover:from-accent/30 group-hover:to-accent-light/30 transition-all duration-200 shadow-sm">
              <span className="text-xl">⚖️</span>
            </div>
            <div>
              <h3 className="font-semibold text-primary">วัด BMI</h3>
              <p className="text-sm text-muted">ดัชนีมวลกาย</p>
            </div>
          </div>
          <Button variant="secondary" className="w-full" size="sm">
            เริ่มทดสอบ
          </Button>
        </Card>

        <Card
          className="p-4 sm:p-6 hover:shadow-medium transition-all duration-200 cursor-pointer group border-2 hover:border-success/20"
          onClick={() => handleNavigateToTest("sit_and_reach")}
        >
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-r from-success/20 to-emerald-400/20 rounded-xl flex items-center justify-center group-hover:from-success/30 group-hover:to-emerald-400/30 transition-all duration-200 shadow-sm">
              <span className="text-xl">🤸</span>
            </div>
            <div>
              <h3 className="font-semibold text-primary">ความยืดหยุ่น</h3>
              <p className="text-sm text-muted">Sit and Reach</p>
            </div>
          </div>
          <Button variant="secondary" className="w-full" size="sm">
            เริ่มทดสอบ
          </Button>
        </Card>

        <Card
          className="p-4 sm:p-6 hover:shadow-medium transition-all duration-200 cursor-pointer group border-2 hover:border-purple-500/20"
          onClick={() => router.push("/tests/body-measurements")}
        >
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-r from-purple-500/20 to-purple-600/20 rounded-xl flex items-center justify-center group-hover:from-purple-500/30 group-hover:to-purple-600/30 transition-all duration-200 shadow-sm">
              <span className="text-xl">📏</span>
            </div>
            <div>
              <h3 className="font-semibold text-primary">วัดสัดส่วนร่างกาย</h3>
              <p className="text-sm text-muted">บันทึก 19 จุดวัดก่อน-หลัง</p>
            </div>
          </div>
          <Button variant="secondary" className="w-full" size="sm">
            เปิดแบบฟอร์ม
          </Button>
        </Card>

        <Card
          className="p-4 sm:p-6 hover:shadow-medium transition-all duration-200 cursor-pointer group border-2 hover:border-error/20"
          onClick={() => handleNavigateToTest("hand_grip")}
        >
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-r from-error/20 to-red-500/20 rounded-xl flex items-center justify-center group-hover:from-error/30 group-hover:to-red-500/30 transition-all duration-200 shadow-sm">
              <span className="text-xl">💪</span>
            </div>
            <div>
              <h3 className="font-semibold text-primary">กำลังกล้ามเนื้อ</h3>
              <p className="text-sm text-muted">Hand Grip</p>
            </div>
          </div>
          <Button variant="secondary" className="w-full" size="sm">
            เริ่มทดสอบ
          </Button>
        </Card>

        <Card
          className="p-4 sm:p-6 hover:shadow-medium transition-all duration-200 cursor-pointer group border-2 hover:border-purple-500/20"
          onClick={() => handleNavigateToTest("chair_stand")}
        >
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-r from-purple-500/20 to-purple-600/20 rounded-xl flex items-center justify-center group-hover:from-purple-500/30 group-hover:to-purple-600/30 transition-all duration-200 shadow-sm">
              <span className="text-xl">🪑</span>
            </div>
            <div>
              <h3 className="font-semibold text-primary">ความทนทานกล้ามเนื้อ</h3>
              <p className="text-sm text-muted">Chair Stand</p>
            </div>
          </div>
          <Button variant="secondary" className="w-full" size="sm">
            เริ่มทดสอบ
          </Button>
        </Card>

        <Card
          className="p-4 sm:p-6 hover:shadow-medium transition-all duration-200 cursor-pointer group border-2 hover:border-warning/20"
          onClick={() => handleNavigateToTest("step_up")}
        >
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-r from-warning/20 to-orange-500/20 rounded-xl flex items-center justify-center group-hover:from-warning/30 group-hover:to-orange-500/30 transition-all duration-200 shadow-sm">
              <span className="text-xl">🏃</span>
            </div>
            <div>
              <h3 className="font-semibold text-primary">ความอดทนระบบไหลเวียน</h3>
              <p className="text-sm text-muted">Step Up</p>
            </div>
          </div>
          <Button variant="secondary" className="w-full" size="sm">
            เริ่มทดสอบ
          </Button>
        </Card>

        <Card className="p-4 sm:p-6 hover:shadow-medium transition-all duration-200 cursor-pointer group border-2 hover:border-info/20" onClick={handleNavigateToComparison}>
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-r from-info/20 to-cyan-500/20 rounded-xl flex items-center justify-center group-hover:from-info/30 group-hover:to-cyan-500/30 transition-all duration-200 shadow-sm">
              <span className="text-xl">📊</span>
            </div>
            <div>
              <h3 className="font-semibold text-primary">เปรียบเทียบสัดส่วน</h3>
              <p className="text-sm text-muted">ภาพรวมร่างกาย</p>
            </div>
          </div>
          <Button variant="secondary" className="w-full" size="sm" disabled={!hasTestData}>
            {hasTestData ? "ดูรายละเอียด" : "ยังไม่มีข้อมูล"}
          </Button>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">ผลลัพธ์ล่าสุดตามรายการทดสอบ</h2>
        {isLoading && !data ? (
          <Card className="p-8 text-center text-muted">กำลังโหลดข้อมูล...</Card>
        ) : !hasTestData ? (
          <div className="space-y-4">
            <EmptyState title="ยังไม่มีข้อมูลการทดสอบ" description="เมื่อคุณทำการทดสอบแล้ว ผลการทดสอบจะแสดงที่นี่" />
            <div className="text-center">
              <Button onClick={() => handleNavigateToTest("bmi")}>เริ่มทดสอบแรก</Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {STUDENT_TEST_ORDER.map((test) => {
              const latest = latestByTest[test];
              return (
                <Card key={test} className="p-6 flex flex-col gap-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-base font-semibold text-primary">{formatTestName(test)}</h3>
                      <p className="text-xs text-muted">{safeFormatDate(latest?.recordedAt)}</p>
                    </div>
                    <div className="flex items-center sm:justify-end">
                      {latest ? (
                        <EvaluationBadge value={latest.evaluation} />
                      ) : (
                        <span className="text-xs text-muted">-</span>
                      )}
                    </div>
                  </div>
                  {latest ? (
                    <div>
                      <p className="text-3xl font-semibold text-primary">
                        {formatNumber(latest.derivedValue ?? latest.value)}
                      </p>
                      <p className="text-xs text-muted">ค่าที่วัดได้ {formatNumber(latest.value)}</p>
                    </div>
                  ) : (
                    <p className="text-sm text-muted">บันทึกผลเพื่อเริ่มติดตามรายการนี้</p>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="self-stretch sm:self-start"
                    onClick={() => handleNavigateToTest(test)}
                  >
                    บันทึกผลรายการนี้
                  </Button>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">ประวัติการบันทึกล่าสุด</h2>
        {isLoading && !data ? (
          <Card className="p-8 text-center text-muted">กำลังโหลดข้อมูล...</Card>
        ) : !hasTestData ? (
          <Card className="p-8 text-center text-muted">ยังไม่มีข้อมูลในประวัติ เริ่มจากการบันทึกผลครั้งแรกก่อนนะครับ</Card>
        ) : (
          <Card className="p-6">
            <ResultTable rows={recentResults} />
          </Card>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">ไฮไลต์ความก้าวหน้า</h2>
        {isLoading && !data ? (
          <Card className="p-8 text-center text-muted">กำลังโหลดข้อมูล...</Card>
        ) : !hasTestData ? (
          <Card className="p-8 text-center text-muted">ระบบจะสรุปความก้าวหน้าเมื่อมีการบันทึกผลอย่างน้อย 1 รายการ</Card>
        ) : (
          <Card className="p-6">
            <ul className="space-y-4 text-sm text-primary">
              {recentResults.map((result) => (
                <li
                  key={result.id}
                  className="flex flex-col gap-3 border-b border-border/60 pb-3 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold">{formatTestName(result.testType)}</p>
                    <p className="text-xs text-muted">
                      {safeFormatDate(result.recordedAt, "d MMM yyyy HH:mm", "-")}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <EvaluationBadge value={result.evaluation} />
                    <p className="text-xs text-muted mt-1">
                      ค่า {formatNumber(result.value)}
                      {result.derivedValue ? ` · คำนวณ ${formatNumber(result.derivedValue)}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      {progressInsights.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">การเปลี่ยนแปลงจากครั้งก่อน</h2>
          <Card className="p-6">
            <ul className="space-y-4 text-sm text-primary">
              {progressInsights.map((insight) => {
                const changeText = `${insight.change > 0 ? "+" : ""}${formatNumber(Math.abs(insight.change))}`;
                const trendEmoji = insight.change > 0 ? "📈" : "📉";
                return (
                <li
                  key={`${insight.test}-${insight.latest.id}`}
                  className="flex flex-col gap-3 rounded-xl border border-border/40 bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-primary flex items-center gap-2">
                      <span>{trendEmoji}</span>
                      {formatTestName(insight.test)}
                    </p>
                    <p className="text-xs text-muted">
                      ล่าสุด {safeFormatDate(insight.latest.recordedAt, "d MMM yyyy HH:mm", "-")} · ครั้งก่อน{" "}
                      {safeFormatDate(insight.previous.recordedAt, "d MMM yyyy HH:mm", "-")}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className={`text-lg font-semibold ${insight.change >= 0 ? "text-emerald-600" : "text-rose-500"}`}>
                      {changeText}
                    </p>
                    <p className="text-xs text-muted">
                        จาก {formatNumber(insight.previous.derivedValue ?? insight.previous.value)} →{" "}
                        {formatNumber(insight.latest.derivedValue ?? insight.latest.value)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      )}

      {focusAreas.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">จุดที่ควรโฟกัสเพิ่มเติม</h2>
          <Card className="p-6">
            <ul className="space-y-3 text-sm text-primary">
              {focusAreas.map((item, index) => {
                const latest = item.latest;
                return (
                <li
                  key={`${item.test}-${index}`}
                  className="flex flex-col gap-3 rounded-xl border border-dashed border-border/60 bg-surface-strong/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-primary">{formatTestName(item.test)}</p>
                    {item.type === "missing" ? (
                      <p className="text-xs text-muted">
                        ยังไม่เคยบันทึกผล ลองเริ่มเก็บข้อมูลเพื่อให้ระบบช่วยวิเคราะห์ได้ละเอียดขึ้น
                      </p>
                    ) : (
                      <p className="text-xs text-muted">
                        ผลประเมินล่าสุด: {latest?.evaluation || "-"} · บันทึกล่าสุด{" "}
                        {safeFormatDate(latest?.recordedAt, "d MMM yyyy", "-")}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full sm:w-auto"
                    onClick={() => handleNavigateToTest(item.test)}
                  >
                    {item.type === "missing" ? "เริ่มบันทึก" : "ลองอีกครั้ง"}
                  </Button>
                </li>
                );
              })}
            </ul>
          </Card>
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">ขั้นตอนแนะนำถัดไป</h2>
        <Card className="p-6">
          <ul className="space-y-3 text-sm text-primary">
            {nextActions.map((item, index) => (
              <li
                key={`${item.title}-${index}`}
                className="flex flex-col gap-3 rounded-xl border border-border/60 bg-surface-elevated px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold text-primary">{item.title}</p>
                  <p className="text-xs text-muted">{item.description}</p>
                </div>
                <Button variant="secondary" size="sm" className="w-full sm:w-auto" onClick={item.onClick}>
                  {item.cta}
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">จัดการบัญชีผู้ใช้</h2>
        <Card className="p-6">
          <p className="text-sm text-muted mb-4">
            เปลี่ยนรหัสผ่านเพื่อความปลอดภัย แนะนำให้เลือกรหัสผ่านที่มีตัวอักษร ตัวเลข หรือสัญลักษณ์ผสมกัน
          </p>
          {passwordStatus && (
            <Alert variant={passwordStatus.type === "success" ? "info" : "error"} message={passwordStatus.message} className="mb-4" />
          )}
          <form onSubmit={handlePasswordChange} className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium text-primary">รหัสผ่านปัจจุบัน</label>
              <Input
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                placeholder="กรอกรหัสผ่านปัจจุบัน"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-primary">รหัสผ่านใหม่</label>
              <Input
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="อย่างน้อย 8 ตัวอักษร"
                required
                minLength={8}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-primary">ยืนยันรหัสผ่านใหม่</label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="พิมพ์รหัสผ่านใหม่อีกครั้ง"
                required
              />
            </div>
            <div className="md:col-span-2 flex items-center justify-end gap-3">
              <Button type="submit" loading={changingPassword} disabled={changingPassword}>
                บันทึกรหัสผ่านใหม่
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">ทรัพยากรเพิ่มเติม</h2>
        <Card className="p-6">
          <div className="flex flex-col gap-2 text-sm text-muted">
            <p>• ตรวจสอบเกณฑ์การประเมินจากกรมพลศึกษาได้ที่หน้าดูเกณฑ์มาตรฐาน</p>
            <p>• หากบันทึกค่าผิด สามารถกดบันทึกผลใหม่ ระบบจะอัปเดตผลล่าสุดให้โดยอัตโนมัติ</p>
            <div>
              <Button variant="ghost" onClick={handleNavigateToStandards}>
                เปิดหน้าดูเกณฑ์มาตรฐาน
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
