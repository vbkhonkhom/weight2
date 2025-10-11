"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { z } from "zod";
import {
  useForm,
  type FieldValues,
  type Resolver,
  type UseFormReturn,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { th } from "date-fns/locale";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { ComparisonCard } from "@/components/body-measurements/comparison-card";
import { api } from "@/lib/api";
import { useSession } from "@/providers/session-provider";
import {
  BODY_MEASUREMENT_CATEGORIES,
  BODY_MEASUREMENT_FIELDS,
  buildBodyMeasurementComparison,
  getInitialMeasurementValues,
  summarizeBodyMeasurementComparison,
  type BodyMeasurementComparisonRow,
} from "@/lib/body-measurements";
import type {
  BodyMeasurementPhase,
  BodyMeasurementResponse,
  BodyMeasurementValueMap,
} from "@/lib/types";

type BodyMeasurementFormValues = BodyMeasurementValueMap & FieldValues;

const numberField = (max = 400) =>
  z.preprocess(
    (value) => {
      if (value === "" || value === null || value === undefined) {
        return undefined;
      }
      if (typeof value === "string") {
        const normalized = value.replace(/,/g, ".");
        const parsed = Number(normalized);
        return Number.isFinite(parsed) ? parsed : value;
      }
      return value;
    },
    z
      .number({ message: "กรุณากรอกตัวเลข" })
      .min(-200, "ค่าต้องไม่ต่ำกว่า -200")
      .max(max, `ค่าต้องไม่เกิน ${max}`)
      .optional(),
  );

const measurementSchemaShape: Record<string, z.ZodTypeAny> = {};

BODY_MEASUREMENT_FIELDS.forEach((field) => {
  if (field.type === "single") {
    measurementSchemaShape[field.key] = numberField();
  } else {
    measurementSchemaShape[field.keys.left] = numberField();
    measurementSchemaShape[field.keys.right] = numberField();
  }
});

measurementSchemaShape.notes = z
  .string()
  .max(500, "จำกัด 500 ตัวอักษร")
  .optional()
  .or(z.literal(""));

const bodyMeasurementFormSchema = z.object(measurementSchemaShape);

interface FormCardProps {
  phase: BodyMeasurementPhase;
  initialValues: BodyMeasurementFormValues;
  lastSaved?: string | null;
  disabled?: boolean;
  loading?: boolean;
  onSubmit: (
    values: BodyMeasurementFormValues,
  ) => Promise<BodyMeasurementResponse | void>;
}

export default function BodyMeasurementsPage() {
  const router = useRouter();
  const { session, isRestoring } = useSession();
  const useMockData = process.env.NEXT_PUBLIC_USE_MOCKS === "true";
  const token = session?.token ?? (useMockData ? "mock-token" : undefined);

  useEffect(() => {
    if (!isRestoring && !session?.user && !useMockData) {
      router.replace("/");
    }
  }, [isRestoring, session, useMockData, router]);

  type BodyMeasurementKey = readonly ["body-measurements", string];
  const key: BodyMeasurementKey | null = token
    ? (["body-measurements", token] as BodyMeasurementKey)
    : null;

  const { data, error, isLoading, mutate } = useSWR<
    BodyMeasurementResponse,
    Error,
    BodyMeasurementKey | null
  >(
    key,
    ([, currentToken]: BodyMeasurementKey) => api.getBodyMeasurements(currentToken),
    { revalidateOnFocus: false },
  );

  const handleSubmit = async (
    phase: BodyMeasurementPhase,
    values: BodyMeasurementFormValues,
  ) => {
    if (!token) {
      throw new Error("กรุณาเข้าสู่ระบบก่อนบันทึกข้อมูล");
    }
    const payload = await api.recordBodyMeasurements(token, phase, values);
    mutate(payload, false);
    return payload;
  };

  const hasAnyData = Boolean(data?.before || data?.after);

  const comparisonRows = useMemo(() => {
    if (!data) return [] as BodyMeasurementComparisonRow[];
    return buildBodyMeasurementComparison(data);
  }, [data]);

  const summary = useMemo(
    () => summarizeBodyMeasurementComparison(comparisonRows),
    [comparisonRows],
  );

  return (
    <AppShell
      title="บันทึกสัดส่วนร่างกาย 19 รายการ"
      description="กรอกค่าก่อนเรียนและหลังเรียนเพื่อเปรียบเทียบพัฒนาการของร่างกาย"
      actions={
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => router.back()}>
            กลับ
          </Button>
          <Button onClick={() => router.push("/comparison")}>ดูหน้าสรุปเปรียบเทียบ</Button>
        </div>
      }
    >
      {error && (
        <Alert
          variant="error"
          message="ไม่สามารถโหลดข้อมูลการวัดได้ กรุณาลองใหม่อีกครั้ง"
        />
      )}

      {!token && !useMockData && !isRestoring && (
        <Alert variant="warning" message="กรุณาเข้าสู่ระบบเพื่อบันทึกข้อมูล" />
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <BodyMeasurementFormCard
          phase="before"
          initialValues={getInitialMeasurementValues(data?.before)}
          lastSaved={data?.before?.recordedAt}
          disabled={!token}
          loading={isLoading}
          onSubmit={(values) => handleSubmit("before", values)}
        />
        <BodyMeasurementFormCard
          phase="after"
          initialValues={getInitialMeasurementValues(data?.after)}
          lastSaved={data?.after?.recordedAt}
          disabled={!token}
          loading={isLoading}
          onSubmit={(values) => handleSubmit("after", values)}
        />
      </div>

      <section className="mt-10 space-y-4">
        <h2 className="text-xl font-semibold text-primary">
          สรุปการเปลี่ยนแปลงก่อนและหลังการเรียน
        </h2>
        {!hasAnyData ? (
          <EmptyState
            title="ยังไม่มีข้อมูลการวัด"
            description="กรุณาบันทึกข้อมูลอย่างน้อยหนึ่งช่วงเวลาเพื่อดูการเปรียบเทียบ"
            action={{
              label: "เริ่มบันทึกก่อนเรียน",
              onClick: () => window.scrollTo({ top: 0, behavior: "smooth" }),
            }}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="p-4">
                <p className="text-sm text-muted">รายการที่สามารถเปรียบเทียบได้</p>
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
                <p className="mt-2 text-3xl font-semibold text-rose-600">
                  {summary.decrease}
                </p>
                <p className="text-xs text-muted mt-1">คงที่ {summary.unchanged}</p>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {comparisonRows.map((row) => (
                <ComparisonCard key={row.id} row={row} />
              ))}
            </div>
          </>
        )}
      </section>
    </AppShell>
  );
}

function BodyMeasurementFormCard({
  phase,
  initialValues,
  lastSaved,
  onSubmit,
  disabled,
  loading,
}: FormCardProps) {
  const phaseLabel = phase === "before" ? "ก่อนเรียน" : "หลังเรียน";
  const form = useForm<BodyMeasurementFormValues>({
    resolver: zodResolver(bodyMeasurementFormSchema) as unknown as Resolver<
      BodyMeasurementFormValues
    >,
    defaultValues: initialValues,
  });
  const [success, setSuccess] = useState<string>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    form.reset(initialValues);
  }, [initialValues, form]);

  const handleSubmit = async (values: BodyMeasurementFormValues) => {
    setError(undefined);
    setSuccess(undefined);
    try {
      await onSubmit(values);
      setSuccess("บันทึกข้อมูลเรียบร้อยแล้ว");
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการบันทึกข้อมูล",
      );
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold text-primary">{`บันทึก${phaseLabel}`}</h2>
          <p className="text-sm text-muted">
            กรอกค่าการวัด 19 รายการตามแบบฟอร์มมาตรฐานกรมพลศึกษา
          </p>
        </div>
        {lastSaved && (
          <p className="text-xs text-muted">
            อัปเดตล่าสุด {format(new Date(lastSaved), "d MMM yyyy HH:mm", { locale: th })}
          </p>
        )}
      </div>

      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className="mt-6 space-y-6"
      >
        {success && <Alert variant="info" message={success} />}
        {error && <Alert variant="error" message={error} />}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {renderMeasurementFields(form, disabled || loading)}
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">หมายเหตุเพิ่มเติม</label>
          <Textarea
            rows={3}
            disabled={disabled || form.formState.isSubmitting || loading}
            {...form.register("notes")}
          />
          {form.formState.errors.notes && (
            <p className="mt-1 text-xs text-rose-600">
              {form.formState.errors.notes.message}
            </p>
          )}
        </div>
        <Button
          type="submit"
          className="self-start"
          loading={form.formState.isSubmitting}
          disabled={disabled || loading}
        >
          บันทึกข้อมูลช่วง{phaseLabel}
        </Button>
      </form>
    </Card>
  );
}

function renderMeasurementFields(
  form: UseFormReturn<BodyMeasurementFormValues>,
  disabled?: boolean,
): ReactNode[] {
  const fields: ReactNode[] = [];
  let lastCategory: string | null = null;

  BODY_MEASUREMENT_FIELDS.forEach((field) => {
    if (field.category !== lastCategory) {
      fields.push(
        <div
          key={`heading-${field.category}`}
          className="md:col-span-2 pt-2 text-sm font-semibold text-primary/80"
        >
          {BODY_MEASUREMENT_CATEGORIES[field.category]}
        </div>,
      );
      lastCategory = field.category;
    }

    if (field.type === "single") {
      fields.push(
        <div key={field.key}>
          <label className="mb-1 block text-sm font-medium">
            {field.label}
            {field.unit ? <span className="text-muted text-xs"> ({field.unit})</span> : null}
          </label>
          <Input
            inputMode="decimal"
            step="0.1"
            disabled={disabled || form.formState.isSubmitting}
            {...form.register(field.key as keyof BodyMeasurementFormValues)}
          />
          {renderError(form, field.key as keyof BodyMeasurementFormValues)}
        </div>,
      );
    } else {
      fields.push(
        <div key={field.label} className="rounded-2xl border border-border/50 p-3">
          <p className="text-sm font-medium mb-2">
            {field.label}
            {field.unit ? <span className="text-muted text-xs"> ({field.unit})</span> : null}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-muted">
                {field.leftLabel ?? "ซ้าย"}
              </label>
              <Input
                inputMode="decimal"
                step="0.1"
                disabled={disabled || form.formState.isSubmitting}
                {...form.register(field.keys.left as keyof BodyMeasurementFormValues)}
              />
              {renderError(form, field.keys.left as keyof BodyMeasurementFormValues)}
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">
                {field.rightLabel ?? "ขวา"}
              </label>
              <Input
                inputMode="decimal"
                step="0.1"
                disabled={disabled || form.formState.isSubmitting}
                {...form.register(field.keys.right as keyof BodyMeasurementFormValues)}
              />
              {renderError(form, field.keys.right as keyof BodyMeasurementFormValues)}
            </div>
          </div>
        </div>,
      );
    }
  });

  return fields;
}

function renderError(
  form: UseFormReturn<BodyMeasurementFormValues>,
  key: keyof BodyMeasurementFormValues,
) {
  const error = form.formState.errors[key];
  if (!error) return null;
  return <p className="mt-1 text-xs text-rose-600">{error.message as string}</p>;
}
