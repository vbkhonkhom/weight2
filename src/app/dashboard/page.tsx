"use client";

import { useEffect, useMemo } from "react";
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
import { api } from "@/lib/api";
import { formatNumber, formatTestName } from "@/lib/utils";
import type {
  StudentDashboardPayload,
  TestResult,
  TestType,
} from "@/lib/types";
import { format } from "date-fns";
import { th } from "date-fns/locale";

export default function DashboardPage() {
  const router = useRouter();
  const { session, isRestoring } = useSession();

  useEffect(() => {
    // Allow mock mode for development
    const useMockData = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';
    if (!isRestoring && !session?.user && !useMockData) {
      router.replace("/");
    }
  }, [isRestoring, session, router]);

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

  // Use mock data for development
  const useMockData = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';
  
  if (!session?.user && !useMockData) {
    return null;
  }

  // Mock user for development
  const mockUser = {
    id: 'mock-user-1',
    role: 'student' as const,
    fullName: 'Mock Student',
    email: 'student@example.com',
    gender: 'male' as const,
    birthdate: '2000-01-01',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const currentUser = session?.user || (useMockData ? mockUser : null);
  const dashboardTitle = currentUser?.role === "instructor" ? "Dashboard อาจารย์" : "Dashboard นักเรียน";

  return (
    <AppShell title={dashboardTitle}>
      {currentUser?.role === "instructor" ? <InstructorDashboard /> : <StudentDashboard />}
    </AppShell>
  );
}

// Enhanced Student Dashboard Component
const STUDENT_TEST_ORDER: TestType[] = [
  "bmi",
  "sit_and_reach",
  "hand_grip",
  "chair_stand",
  "step_up",
];

function StudentDashboard() {
  const router = useRouter();
  const { session } = useSession();
  const useMockData = process.env.NEXT_PUBLIC_USE_MOCKS === "true";
  const token = session?.token ?? (useMockData ? "mock-token" : undefined);

  const { data, error, isLoading, mutate } = useSWR<StudentDashboardPayload>(
    token ? ["student-dashboard", token] : null,
    ([, currentToken]: [string, string]) => api.getStudentDashboard(currentToken),
    {
      revalidateOnFocus: true,
    },
  );

  const latestByTest = useMemo(() => {
    const result: Partial<Record<TestType, TestResult>> = {};
    if (!data?.historyByTest) {
      return result;
    }
    (Object.keys(data.historyByTest) as TestType[]).forEach((test) => {
      const history = data.historyByTest[test];
      if (history?.length) {
        const sorted = [...history].sort(
          (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime(),
        );
        result[test] = sorted[0];
      }
    });
    return result;
  }, [data?.historyByTest]);

  const recentResults = useMemo(() => {
    if (!data?.results?.length) {
      return [] as TestResult[];
    }
    return [...data.results]
      .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())
      .slice(0, 6);
  }, [data?.results]);

  const hasTestData = (data?.results?.length ?? 0) > 0;

  const testRouteMap: Record<TestType, string> = {
    bmi: "/tests/bmi",
    sit_and_reach: "/tests/flexibility",
    hand_grip: "/tests/strength",
    chair_stand: "/dashboard/tests",
    step_up: "/tests/endurance",
  };

  const handleNavigateToTest = (testType: TestType) => {
    router.push(testRouteMap[testType] ?? "/dashboard/tests");
  };

  const handleNavigateToComparison = () => {
    router.push("/comparison");
  };

  const handleNavigateToStandards = () => {
    router.push("/standards");
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          สวัสดี {session?.user?.fullName || session?.user?.email?.split("@")[0] || "นักเรียน"} 👋
        </h1>
        <p className="text-gray-600">
          ติดตามและบันทึกผลการทดสอบสมรรถภาพกายของคุณ
        </p>
      </div>

      {error && (
        <Alert
          variant="error"
          message={
            error instanceof Error
              ? error.message
              : "ไม่สามารถโหลดข้อมูลแดชบอร์ดได้"
          }
        />
      )}

      <div className="flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => mutate()}
          disabled={isLoading}
        >
          รีเฟรชข้อมูล
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card
          className="p-6 hover:shadow-lg transition-shadow cursor-pointer group"
          onClick={() => handleNavigateToTest("bmi")}
        >
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center group-hover:bg-blue-200 transition-colors">
              <span className="text-xl">⚖️</span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">วัด BMI</h3>
              <p className="text-sm text-gray-600">ดัชนีมวลกาย</p>
            </div>
          </div>
          <Button variant="secondary" className="w-full">
            เริ่มทดสอบ
          </Button>
        </Card>

        <Card
          className="p-6 hover:shadow-lg transition-shadow cursor-pointer group"
          onClick={() => handleNavigateToTest("sit_and_reach")}
        >
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center group-hover:bg-green-200 transition-colors">
              <span className="text-xl">🤸</span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">ความยืดหยุ่น</h3>
              <p className="text-sm text-gray-600">Sit and Reach</p>
            </div>
          </div>
          <Button variant="secondary" className="w-full">
            เริ่มทดสอบ
          </Button>
        </Card>

        <Card
          className="p-6 hover:shadow-lg transition-shadow cursor-pointer group"
          onClick={() => router.push("/tests/body-measurements")}
        >
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center group-hover:bg-purple-200 transition-colors">
              <span className="text-xl">📏</span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">วัดสัดส่วนร่างกาย</h3>
              <p className="text-sm text-gray-600">บันทึก 19 จุดวัดก่อน-หลัง</p>
            </div>
          </div>
          <Button variant="secondary" className="w-full">
            เปิดแบบฟอร์ม
          </Button>
        </Card>

        <Card
          className="p-6 hover:shadow-lg transition-shadow cursor-pointer group"
          onClick={() => handleNavigateToTest("hand_grip")}
        >
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center group-hover:bg-red-200 transition-colors">
              <span className="text-xl">💪</span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">กำลังกล้ามเนื้อ</h3>
              <p className="text-sm text-gray-600">Hand Grip</p>
            </div>
          </div>
          <Button variant="secondary" className="w-full">
            เริ่มทดสอบ
          </Button>
        </Card>

        <Card
          className="p-6 hover:shadow-lg transition-shadow cursor-pointer group"
          onClick={() => handleNavigateToTest("chair_stand")}
        >
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center group-hover:bg-purple-200 transition-colors">
              <span className="text-xl">🪑</span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">ความทนทานกล้ามเนื้อ</h3>
              <p className="text-sm text-gray-600">Chair Stand</p>
            </div>
          </div>
          <Button variant="secondary" className="w-full">
            เริ่มทดสอบ
          </Button>
        </Card>

        <Card
          className="p-6 hover:shadow-lg transition-shadow cursor-pointer group"
          onClick={() => handleNavigateToTest("step_up")}
        >
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center group-hover:bg-orange-200 transition-colors">
              <span className="text-xl">🏃</span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">ความอดทนระบบไหลเวียน</h3>
              <p className="text-sm text-gray-600">Step Up</p>
            </div>
          </div>
          <Button variant="secondary" className="w-full">
            เริ่มทดสอบ
          </Button>
        </Card>

        <Card
          className="p-6 hover:shadow-lg transition-shadow cursor-pointer group"
          onClick={handleNavigateToComparison}
        >
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center group-hover:bg-teal-200 transition-colors">
              <span className="text-xl">📊</span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">เปรียบเทียบสัดส่วน</h3>
              <p className="text-sm text-gray-600">ภาพรวมร่างกาย</p>
            </div>
          </div>
          <Button variant="secondary" className="w-full" disabled={!hasTestData}>
            {hasTestData ? "ดูรายละเอียด" : "ยังไม่มีข้อมูล"}
          </Button>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">ผลลัพธ์ล่าสุดตามรายการทดสอบ</h2>
        {isLoading && !data ? (
          <Card className="p-8 text-center text-muted">
            กำลังโหลดข้อมูล...
          </Card>
        ) : !hasTestData ? (
          <div className="space-y-4">
            <EmptyState
              title="ยังไม่มีข้อมูลการทดสอบ"
              description="เมื่อคุณทำการทดสอบแล้ว ผลการทดสอบจะแสดงที่นี่"
            />
            <div className="text-center">
              <Button onClick={() => handleNavigateToTest("bmi")}>
                เริ่มทดสอบแรก
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {STUDENT_TEST_ORDER.map((test) => {
              const latest = latestByTest[test];
              return (
                <Card key={test} className="p-6 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-primary">
                        {formatTestName(test)}
                      </h3>
                      <p className="text-xs text-muted">
                        {latest
                          ? format(new Date(latest.recordedAt), "d MMM yyyy", {
                              locale: th,
                            })
                          : "ยังไม่มีข้อมูล"}
                      </p>
                    </div>
                    {latest ? (
                      <EvaluationBadge value={latest.evaluation} />
                    ) : (
                      <span className="text-xs text-muted">-</span>
                    )}
                  </div>
                  {latest ? (
                    <div>
                      <p className="text-3xl font-semibold text-primary">
                        {formatNumber(latest.derivedValue ?? latest.value)}
                      </p>
                      <p className="text-xs text-muted">
                        ค่าที่วัดได้ {formatNumber(latest.value)}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-muted">
                      บันทึกผลเพื่อเริ่มติดตามรายการนี้
                    </p>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="self-start"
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
          <Card className="p-8 text-center text-muted">
            กำลังโหลดข้อมูล...
          </Card>
        ) : !hasTestData ? (
          <Card className="p-8 text-center text-muted">
            ยังไม่มีข้อมูลในประวัติ เริ่มจากการบันทึกผลครั้งแรกก่อนนะครับ
          </Card>
        ) : (
          <Card className="p-6">
            <ResultTable rows={recentResults} />
          </Card>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">ไฮไลต์ความก้าวหน้า</h2>
        {isLoading && !data ? (
          <Card className="p-8 text-center text-muted">
            กำลังโหลดข้อมูล...
          </Card>
        ) : !hasTestData ? (
          <Card className="p-8 text-center text-muted">
            ระบบจะสรุปความก้าวหน้าเมื่อมีการบันทึกผลอย่างน้อย 1 รายการ
          </Card>
        ) : (
          <Card className="p-6">
            <ul className="space-y-4 text-sm text-primary">
              {recentResults.map((result) => (
                <li
                  key={result.id}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3 last:border-b-0 last:pb-0"
                >
                  <div>
                    <p className="font-semibold">
                      {formatTestName(result.testType)}
                    </p>
                    <p className="text-xs text-muted">
                      {format(new Date(result.recordedAt), "d MMM yyyy HH:mm", {
                        locale: th,
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <EvaluationBadge value={result.evaluation} />
                    <p className="text-xs text-muted mt-1">
                      ค่า {formatNumber(result.value)}
                      {result.derivedValue
                        ? ` · คำนวณ ${formatNumber(result.derivedValue)}`
                        : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">ทรัพยากรเพิ่มเติม</h2>
        <Card className="p-6">
          <div className="flex flex-col gap-2 text-sm text-muted">
            <p>
              • ตรวจสอบเกณฑ์การประเมินจากกรมพลศึกษาได้ที่หน้าดูเกณฑ์มาตรฐาน
            </p>
            <p>
              • หากบันทึกค่าผิด สามารถกดบันทึกผลใหม่ ระบบจะอัปเดตผลล่าสุดให้โดยอัตโนมัติ
            </p>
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
