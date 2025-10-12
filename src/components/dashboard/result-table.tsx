"use client";

import { format } from "date-fns";
import { th } from "date-fns/locale";
import type { TestResult } from "@/lib/types";
import { EvaluationBadge } from "@/components/ui/badge";
import { formatNumber, formatTestName } from "@/lib/utils";

function formatRecordedDate(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }
  try {
    return format(date, "d MMM yyyy", { locale: th });
  } catch {
    return "-";
  }
}

export function ResultTable({ rows }: { rows: TestResult[] }) {
  if (!rows.length) {
    return (
      <p className="text-sm text-muted">
        ยังไม่มีผลการทดสอบ โปรดบันทึกผลครั้งแรกของคุณ
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-border">
      <table className="min-w-full divide-y divide-border bg-surface-strong text-left text-sm">
        <thead className="bg-surface-strong">
          <tr className="text-xs uppercase tracking-wide text-muted">
            <th className="px-5 py-4">วันที่</th>
            <th className="px-5 py-4">รายการ</th>
            <th className="px-5 py-4">ค่าที่วัดได้</th>
            <th className="px-5 py-4">ค่าที่คำนวณ</th>
            <th className="px-5 py-4">ผลประเมิน</th>
            <th className="px-5 py-4">หมายเหตุ</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/80">
          {rows.map((row) => (
            <tr key={row.id} className="text-sm text-primary">
              <td className="px-5 py-4 align-top">
                {formatRecordedDate(row.recordedAt)}
              </td>
              <td className="px-5 py-4 align-top font-medium">
                {formatTestName(row.testType)}
              </td>
              <td className="px-5 py-4 align-top">
                {formatNumber(row.value, 2)}
              </td>
              <td className="px-5 py-4 align-top">
                {row.derivedValue ? formatNumber(row.derivedValue, 2) : "-"}
              </td>
              <td className="px-5 py-4 align-top">
                <EvaluationBadge value={row.evaluation} />
              </td>
              <td className="px-5 py-4 align-top">
                {row.notes ? row.notes : "-"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
