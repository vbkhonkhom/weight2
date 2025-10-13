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
  type BodyMeasurementCategory,
  type BodyMeasurementComparisonRow,
} from "@/lib/body-measurements";
import type {
  BodyMeasurementPhase,
  BodyMeasurementResponse,
  BodyMeasurementValueMap,
} from "@/lib/types";
import { Lightbulb, Ruler, ClipboardCheck, Shield, ChevronDown } from "lucide-react";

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

const CATEGORY_ORDER: BodyMeasurementCategory[] = ["fitness", "vital", "circumference"];

const GROUPED_FIELDS = CATEGORY_ORDER.map((category) => ({
  category,
  title: BODY_MEASUREMENT_CATEGORIES[category],
  fields: BODY_MEASUREMENT_FIELDS.filter((field) => field.category === category),
}));

const CATEGORY_DESCRIPTIONS: Record<BodyMeasurementCategory, string> = {
  fitness: "วัดสมรรถภาพทางกายหลัก เช่น แรง กล้ามเนื้อ ความยืดหยุ่น และระบบไหลเวียน",
  vital: "ข้อมูลพื้นฐานของร่างกายและสัญญาณชีพที่สะท้อนสุขภาพโดยรวม",
  circumference: "วัดรอบสัดส่วนสำคัญเพื่อติดตามการเปลี่ยนแปลงรูปร่างอย่างละเอียด",
};

function safeFormatDate(value?: string | null, formatString = "d MMM yyyy", fallback = "ยังไม่มีข้อมูล") {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  try {
    return format(date, formatString, { locale: th });
  } catch {
    return fallback;
  }
}

interface FormCardProps {
  phase: BodyMeasurementPhase;
  initialValues: BodyMeasurementFormValues;
  lastSaved?: string | null;
  disabled?: boolean;
  loading?: boolean;
  helperContent?: ReactNode;
  locked?: boolean;
  lockedReason?: string;
  onSubmit: (
    values: BodyMeasurementFormValues,
  ) => Promise<BodyMeasurementResponse | void>;
}

export default function BodyMeasurementsPage() {
  const router = useRouter();
  const { session, isRestoring } = useSession();
  const useMockData = process.env.NEXT_PUBLIC_USE_MOCKS === "true";
  const isInstructor = session?.user?.role === "instructor";
  const shouldBlockAccess = !useMockData && isInstructor;
  const token = session?.token ?? (useMockData ? "mock-token" : undefined);

  useEffect(() => {
    if (!isRestoring && !session?.user && !useMockData) {
      router.replace("/");
    }
  }, [isRestoring, session, useMockData, router]);

  useEffect(() => {
    if (!isRestoring && shouldBlockAccess) {
      router.replace("/dashboard");
    }
  }, [isRestoring, shouldBlockAccess, router]);

  type BodyMeasurementKey = readonly ["body-measurements", string];
  const key: BodyMeasurementKey | null = token && !shouldBlockAccess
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

  const beforeMeasurements = data?.before;
  const isBeforeComplete = useMemo(() => {
    if (!beforeMeasurements) return false;
    return BODY_MEASUREMENT_FIELDS.every((field) => {
      if (field.type === "single") {
        const value = beforeMeasurements[field.key];
        return typeof value === "number" && !Number.isNaN(value);
      }
      const left = beforeMeasurements[field.keys.left];
      const right = beforeMeasurements[field.keys.right];
      return (
        typeof left === "number" &&
        !Number.isNaN(left) &&
        typeof right === "number" &&
        !Number.isNaN(right)
      );
    });
  }, [beforeMeasurements]);

  if (shouldBlockAccess) {
    return null;
  }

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

      <section className="grid gap-4 lg:grid-cols-4">
        <Card className="flex items-start gap-3 rounded-2xl border border-border-strong/80 bg-surface-elevated p-4 shadow-sm lg:col-span-2">
          <span className="rounded-full bg-accent/10 p-2 text-accent">
            <Lightbulb className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-primary">เตรียมอุปกรณ์ให้พร้อม</h2>
            <p className="mt-1 text-sm text-muted">
              ตรวจเช็กสายวัด น้ำหนัก และแบบฟอร์มก่อนเริ่ม เพื่อเก็บข้อมูลได้ครบถ้วนและเปรียบเทียบผลได้ชัดเจน
            </p>
          </div>
        </Card>
        <Card className="flex items-start gap-3 rounded-2xl border border-border-strong/80 bg-surface-elevated p-4 shadow-sm">
          <span className="rounded-full bg-success/20 p-2 text-success">
            <ClipboardCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-primary">วัดก่อนเรียนให้ครบทุกหัวข้อ</h2>
            <p className="mt-1 text-sm text-muted">
              เมื่อข้อมูลก่อนเรียนครบ 19 รายการ ระบบจะปลดล็อกฟอร์มหลังเรียนให้โดยอัตโนมัติ
            </p>
          </div>
        </Card>
        <Card className="flex items-start gap-3 rounded-2xl border border-border-strong/80 bg-surface-elevated p-4 shadow-sm">
          <span className="rounded-full bg-accent/20 p-2 text-accent">
            <Ruler className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-primary">ใช้จุดอ้างอิงเดียวกันทุกครั้ง</h2>
            <p className="mt-1 text-sm text-muted">
              วัดรอบเอว แขน และขาในตำแหน่งเดิม เพื่อให้ความเปลี่ยนแปลงสะท้อนผลการฝึกได้จริง
            </p>
          </div>
        </Card>
        <Card className="flex items-start gap-3 rounded-2xl border border-border-strong/80 bg-surface-elevated p-4 shadow-sm">
          <span className="rounded-full bg-error/20 p-2 text-error">
            <Shield className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-primary">ทบทวนผลหลังบันทึก</h2>
            <p className="mt-1 text-sm text-muted">
              กดบันทึกแล้วตรวจสอบผลอีกครั้ง หากมีจุดผิดสามารถบันทึกทับใหม่ ระบบจะเก็บค่าล่าสุดเสมอ
            </p>
          </div>
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <BodyMeasurementFormCard
          phase="before"
          initialValues={getInitialMeasurementValues(data?.before)}
          lastSaved={data?.before?.recordedAt}
          disabled={!token}
          loading={isLoading}
          onSubmit={(values) => handleSubmit("before", values)}
          helperContent={
            <ul className="mt-3 space-y-2 rounded-xl bg-surface-strong/60 p-3 text-xs text-muted">
              <li>• วัดในช่วงเวลาเดียวกันทุกครั้งเพื่อเทียบผลได้ง่าย</li>
              <li>• ให้เพื่อนช่วยอ่านค่าและจดบันทึก ลดความคลาดเคลื่อน</li>
              <li>• หากค่าผิดสามารถแก้ไขและบันทึกซ้ำได้ทันที</li>
            </ul>
          }
        />
        <BodyMeasurementFormCard
          phase="after"
          initialValues={getInitialMeasurementValues(data?.after)}
          lastSaved={data?.after?.recordedAt}
          disabled={!token}
          loading={isLoading}
          locked={!token ? false : !isBeforeComplete}
          lockedReason={
            !token || isLoading
              ? undefined
              : !isBeforeComplete
                ? "กรุณาบันทึกข้อมูล 'ก่อนเรียน' ให้ครบทั้ง 19 รายการก่อน จึงจะบันทึกผลหลังเรียนได้"
                : undefined
          }
          helperContent={
            <ul className="mt-3 space-y-2 rounded-xl bg-surface-strong/60 p-3 text-xs text-muted">
              <li>• พักหัวใจให้เต้นสม่ำเสมอก่อนวัดหลังเรียน 3-5 นาที</li>
              <li>• ใช้อุปกรณ์ชุดเดิมกับช่วงก่อนเรียนเพื่อความแม่นยำ</li>
              <li>• เปรียบเทียบกับค่าก่อนเรียนทันทีเพื่อวางแผนปรับปรุง</li>
            </ul>
          }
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
  helperContent,
  locked,
  lockedReason,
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
  const [openSections, setOpenSections] = useState<Record<BodyMeasurementCategory, boolean>>({
    fitness: true,
    vital: false,
    circumference: false,
  });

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

  const isLocked = Boolean(locked && lockedReason);
  const isSubmitting = form.formState.isSubmitting;
  const isDisabled = disabled || loading || isLocked || isSubmitting;
  const cardClassName = locked
    ? "p-6 border border-amber-300/70 bg-amber-50/40"
    : "p-6";

  const toggleSection = (category: BodyMeasurementCategory) => {
    setOpenSections((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  return (
    <Card className={cardClassName}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-primary">{`บันทึก${phaseLabel}`}</h2>
          <p className="text-sm text-muted">
            กรอกค่าการวัด 19 รายการตามแบบฟอร์มมาตรฐานกรมพลศึกษา
          </p>
          {helperContent}
        </div>
        {lastSaved && (
          <p className="whitespace-nowrap text-xs text-muted">
            {safeFormatDate(lastSaved, "d MMM yyyy HH:mm")}
          </p>
        )}
      </div>

      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className="mt-6 space-y-6"
      >
        {isLocked && lockedReason && (
          <Alert variant="warning" message={lockedReason} />
        )}
        {success && <Alert variant="info" message={success} />}
        {error && <Alert variant="error" message={error} />}

        <div className="space-y-4">
          {GROUPED_FIELDS.map(({ category, title, fields }) => {
            const isOpen = openSections[category];
            return (
              <div
                key={category}
                className="rounded-2xl border border-border/50 bg-surface px-4 py-3 shadow-sm"
              >
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 text-left"
                  onClick={() => toggleSection(category)}
                >
                  <div>
                    <p className="text-sm font-semibold text-primary">{title}</p>
                    <p className="text-xs text-muted">
                      {CATEGORY_DESCRIPTIONS[category]}
                    </p>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180 text-primary" : "text-muted"}`}
                  />
                </button>

                {isOpen && (
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {fields.map((field) => {
                      if (field.type === "single") {
                        return (
                          <div key={field.key}>
                            <label className="mb-1 block text-sm font-medium">
                              {field.label}
                              {field.unit ? (
                                <span className="text-muted text-xs"> ({field.unit})</span>
                              ) : null}
                            </label>
                            <Input
                              inputMode="decimal"
                              step="0.1"
                              disabled={isDisabled}
                              {...form.register(field.key as keyof BodyMeasurementFormValues)}
                            />
                            {renderError(form, field.key as keyof BodyMeasurementFormValues)}
                          </div>
                        );
                      }
                      return (
                        <div
                          key={field.label}
                          className="rounded-2xl border border-border-strong/80 bg-surface-elevated p-4"
                        >
                          <p className="text-sm font-medium text-primary">
                            {field.label}
                            {field.unit ? (
                              <span className="text-muted text-xs"> ({field.unit})</span>
                            ) : null}
                          </p>
                          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-xs text-muted">
                                {field.leftLabel ?? "ซ้าย"}
                              </label>
                              <Input
                                inputMode="decimal"
                                step="0.1"
                                disabled={isDisabled}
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
                                disabled={isDisabled}
                                {...form.register(field.keys.right as keyof BodyMeasurementFormValues)}
                              />
                              {renderError(form, field.keys.right as keyof BodyMeasurementFormValues)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">หมายเหตุเพิ่มเติม</label>
          <Textarea
            rows={3}
            disabled={isDisabled}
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
          loading={isSubmitting}
          disabled={isDisabled}
        >
          {`บันทึกข้อมูลช่วง${phaseLabel}`}
        </Button>
      </form>
    </Card>
  );
}

function renderError(
  form: UseFormReturn<BodyMeasurementFormValues>,
  key: keyof BodyMeasurementFormValues,
) {
  const error = form.formState.errors[key];
  if (!error) return null;
  return <p className="mt-1 text-xs text-rose-600">{error.message as string}</p>;
}
