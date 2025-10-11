"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { format } from "date-fns";
import { th } from "date-fns/locale";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { ComparisonCard } from "@/components/body-measurements/comparison-card";
import { api } from "@/lib/api";
import {
  BODY_MEASUREMENT_CATEGORIES,
  buildBodyMeasurementComparison,
  summarizeBodyMeasurementComparison,
  type BodyMeasurementCategory,
  type BodyMeasurementComparisonRow,
} from "@/lib/body-measurements";
import type { BodyMeasurementResponse } from "@/lib/types";
import { useSession } from "@/providers/session-provider";

type CategoryFilter = "all" | BodyMeasurementCategory;

export default function ComparisonPage() {
  const router = useRouter();
  const { session, isRestoring } = useSession();
  const useMockData = process.env.NEXT_PUBLIC_USE_MOCKS === "true";
  const token = session?.token ?? (useMockData ? "mock-token" : undefined);

  useEffect(() => {
    if (!isRestoring && !session?.user && !useMockData) {
      router.replace("/");
    }
  }, [isRestoring, session, useMockData, router]);

  const { data, error, isLoading } = useSWR<BodyMeasurementResponse>(
    token ? ["body-measurements", token] : null,
    ([, currentToken]: [string, string]) => api.getBodyMeasurements(currentToken),
    { revalidateOnFocus: false },
  );

  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>("all");

  const comparisonRows = useMemo(() => {
    if (!data) return [] as BodyMeasurementComparisonRow[];
    return buildBodyMeasurementComparison(data);
  }, [data]);

  const filteredRows = useMemo(() => {
    if (selectedCategory === "all") return comparisonRows;
    return comparisonRows.filter((row) => row.categoryKey === selectedCategory);
  }, [comparisonRows, selectedCategory]);

  const summary = useMemo(
    () => summarizeBodyMeasurementComparison(comparisonRows),
    [comparisonRows],
  );

  const categoryFilters: Array<{ value: CategoryFilter; label: string }> = useMemo(
    () => [
      { value: "all", label: "ทั้งหมด" },
      ...Object.entries(BODY_MEASUREMENT_CATEGORIES).map(([key, label]) => ({
        value: key as BodyMeasurementCategory,
        label,
      })),
    ],
    [],
  );

  const beforeRecordedAt = data?.before?.recordedAt;
  const afterRecordedAt = data?.after?.recordedAt;
  const hasData = comparisonRows.length > 0;

  return (
    <AppShell
      title="เปรียบเทียบสัดส่วนร่างกาย"
      description="ดูความเปลี่ยนแปลงของสัดส่วนร่างกาย 19 รายการก่อนและหลังการเรียน"
      actions={
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value as CategoryFilter)}
            className="px-3 py-2 rounded-lg border border-border text-sm"
            disabled={!hasData}
          >
            {categoryFilters.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Button
            variant="secondary"
            onClick={() => router.push("/tests/body-measurements")}
          >
            ไปที่หน้าบันทึกข้อมูล
          </Button>
          <Button variant="ghost" onClick={() => router.back()}>
            ย้อนกลับ
          </Button>
        </div>
      }
    >
      {error && (
        <Alert
          variant="error"
          message="ไม่สามารถโหลดข้อมูลเปรียบเทียบได้ กรุณาลองใหม่อีกครั้ง"
        />
      )}

      {!token && !useMockData && !isRestoring && (
        <Alert variant="info" message="กรุณาเข้าสู่ระบบเพื่อดูข้อมูลเปรียบเทียบ" />
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="p-4">
          <p className="text-sm text-muted">รายการที่เปรียบเทียบได้</p>
          <p className="mt-2 text-3xl font-semibold text-primary">{summary.total}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted">ค่าที่เพิ่มขึ้น</p>
          <p className="mt-2 text-3xl font-semibold text-emerald-600">
            {summary.increase}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted">ค่าที่ลดลง</p>
          <p className="mt-2 text-3xl font-semibold text-rose-600">{summary.decrease}</p>
          <p className="text-xs text-muted mt-1">คงที่ {summary.unchanged}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted">บันทึกล่าสุด</p>
          <div className="mt-2 text-sm text-gray-800 space-y-1">
            <p>
              ก่อนเรียน: {beforeRecordedAt
                ? format(new Date(beforeRecordedAt), "d MMM yyyy HH:mm", { locale: th })
                : "-"}
            </p>
            <p>
              หลังเรียน: {afterRecordedAt
                ? format(new Date(afterRecordedAt), "d MMM yyyy HH:mm", { locale: th })
                : "-"}
            </p>
          </div>
        </Card>
      </div>

      {isLoading && !hasData ? (
        <Card className="p-10 text-center text-muted">กำลังโหลดข้อมูล...</Card>
      ) : null}

      {!isLoading && !hasData ? (
        <>
          <EmptyState
            title="ยังไม่มีข้อมูลเปรียบเทียบ"
            description="กรุณาบันทึกข้อมูลก่อนเรียนหรือหลังเรียนเพื่อดูการเปลี่ยนแปลง"
          />
          <div className="mt-4 flex justify-center">
            <Button onClick={() => router.push("/tests/body-measurements")}>
              ไปหน้าบันทึกข้อมูล
            </Button>
          </div>
        </>
      ) : null}

      {hasData && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-primary">
            หมวดหมู่: {categoryFilters.find((cat) => cat.value === selectedCategory)?.label}
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {filteredRows.map((row) => (
              <ComparisonCard key={row.id} row={row} />
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
