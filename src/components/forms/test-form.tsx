"use client";

import { useMemo, useState } from "react";
import {
  useForm,
  type DefaultValues,
  type FieldError,
  type FieldPath,
  type Resolver,
  type UseFormReturn,
} from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import type { TestType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { api } from "@/lib/api";
import { useSession } from "@/providers/session-provider";
import { useGlobalLoading } from "@/providers/loading-provider";
import { formatNumber } from "@/lib/utils";

const sharedFields = z.object({
  notes: z
    .string()
    .max(240, "จำกัด 240 ตัวอักษร")
    .optional()
    .or(z.literal("")),
});

const bmiSchema = sharedFields.extend({
  weightKg: z.coerce
    .number({
      message: "กรุณากรอกน้ำหนักตัว",
    })
    .positive("น้ำหนักต้องมากกว่า 0")
    .max(250, "น้ำหนักต้องไม่เกิน 250 กิโลกรัม"),
  heightCm: z.coerce
    .number({
      message: "กรุณากรอกส่วนสูง",
    })
    .positive("ส่วนสูงต้องมากกว่า 0")
    .max(250, "ส่วนสูงต้องไม่เกิน 250 เซนติเมตร"),
});

const sitAndReachSchema = sharedFields.extend({
  value: z.coerce
    .number({
      message: "กรุณากรอกระยะทาง",
    })
    .min(-20, "ค่าต่ำสุด -20 เซนติเมตร")
    .max(60, "ค่าสูงสุด 60 เซนติเมตร"),
});

const handGripSchema = sharedFields.extend({
  value: z.coerce
    .number({
      message: "กรุณากรอกแรงบีบ",
    })
    .positive("แรงบีบต้องมากกว่า 0")
    .max(100, "แรงบีบต้องไม่เกิน 100 กิโลกรัม"),
  weightKg: z.coerce
    .number({
      message: "กรุณากรอกน้ำหนักตัว",
    })
    .positive()
    .max(250),
});

const chairStandSchema = sharedFields.extend({
  value: z.coerce
    .number({
      message: "กรุณากรอกจำนวนครั้ง",
    })
    .int()
    .min(0)
    .max(100, "ต้องไม่เกิน 100 ครั้ง"),
});

const stepUpSchema = sharedFields.extend({
  value: z.coerce
    .number({
      message: "กรุณากรอกจำนวนครั้ง",
    })
    .int()
    .min(0)
    .max(300, "ต้องไม่เกิน 300 ครั้ง"),
});

const schemaMap = {
  bmi: bmiSchema,
  sit_and_reach: sitAndReachSchema,
  hand_grip: handGripSchema,
  chair_stand: chairStandSchema,
  step_up: stepUpSchema,
} as const satisfies Record<TestType, z.ZodTypeAny>;

type SchemaMap = typeof schemaMap;

type FormValues<T extends TestType> = z.infer<SchemaMap[T]>;

type FormValuesMap = {
  [K in TestType]: FormValues<K>;
};

interface TestFormProps<T extends TestType> {
  testType: T;
  onRecorded?: () => void;
}

export function TestForm<T extends TestType>({
  testType,
  onRecorded,
}: TestFormProps<T>) {
  const { session } = useSession();
  const { showLoading, hideLoading } = useGlobalLoading();
  const [successMessage, setSuccessMessage] = useState<string>();
  const [errorMessage, setErrorMessage] = useState<string>();
  const schema = schemaMap[testType] as SchemaMap[T];

  const form = useForm<FormValues<T>>({
    resolver: zodResolver(schema) as unknown as Resolver<FormValues<T>>,
    defaultValues: {
      notes: "",
    } as DefaultValues<FormValues<T>>,
  });
  const errors = form.formState.errors as Record<
    string,
    FieldError | undefined
  >;

  const preview = useMemo(() => {
    const values = form.watch();
    if (testType === "bmi" && "weightKg" in values && "heightCm" in values) {
      const heightM = Number(values.heightCm) / 100;
      if (heightM > 0) {
        const bmi = Number(values.weightKg) / (heightM * heightM);
        return `ค่าดัชนีมวลกายประมาณ ${formatNumber(bmi)}`;
      }
    }
    if (
      testType === "hand_grip" &&
      "value" in values &&
      "weightKg" in values &&
      Number(values.weightKg) > 0
    ) {
      const ratio =
        Number(values.value) / Number(values.weightKg);
      return `ค่าแรงบีบต่อน้ำหนักตัวประมาณ ${formatNumber(ratio)}`;
    }
    return undefined;
  }, [form, testType]);

  const handleSubmit = async (values: FormValues<T>) => {
    if (!session?.token) {
      setErrorMessage("กรุณาเข้าสู่ระบบก่อนบันทึกข้อมูล");
      return;
    }
    setErrorMessage(undefined);
    setSuccessMessage(undefined);

    try {
      const payload = createPayload(testType, values);
      showLoading("กำลังบันทึกผลการทดสอบ...");
      await api.recordTest(session.token, payload);
      setSuccessMessage("บันทึกผลล่าสุดเรียบร้อยแล้ว");
      form.reset({ notes: "" } as FormValues<T>);
      onRecorded?.();
    } catch (error) {
      console.error(error);
      setErrorMessage("ไม่สามารถบันทึกผลการทดสอบได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      hideLoading();
    }
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleSubmit)}
      className="flex flex-col gap-4"
    >
      {successMessage && (
        <Alert variant="info" message={successMessage} className="text-sm" />
      )}
      {errorMessage && <Alert message={errorMessage} />}
      {renderFields(testType, form)}
      <div>
        <label className="mb-1 block text-sm font-medium">
          หมายเหตุ (ถ้ามี)
        </label>
        <Textarea
          rows={3}
          {...form.register("notes" as FieldPath<FormValues<T>>)}
        />
        {errors.notes && (
          <p className="mt-1 text-xs text-rose-500">
            {errors.notes?.message as string}
          </p>
        )}
      </div>
      {preview && <p className="text-xs text-muted">{preview}</p>}
      <Button
        type="submit"
        loading={form.formState.isSubmitting}
        className="self-start"
      >
        บันทึกผลรายการนี้
      </Button>
    </form>
  );
}

function renderFields<T extends TestType>(
  testType: T,
  form: UseFormReturn<FormValues<T>>,
) {
  const errors = form.formState.errors as Record<
    string,
    FieldError | undefined
  >;
  switch (testType) {
    case "bmi":
      return (
        <>
          <div>
            <label className="mb-1 block text-sm font-medium">
              น้ำหนัก (กิโลกรัม)
            </label>
            <Input
              inputMode="decimal"
              step="0.1"
              {...form.register("weightKg" as FieldPath<FormValues<T>>)}
            />
            {errors.weightKg && (
              <p className="mt-1 text-xs text-rose-500">
                {errors.weightKg?.message as string}
              </p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              ส่วนสูง (เซนติเมตร)
            </label>
            <Input
              inputMode="decimal"
              step="0.1"
              {...form.register("heightCm" as FieldPath<FormValues<T>>)}
            />
            {errors.heightCm && (
              <p className="mt-1 text-xs text-rose-500">
                {errors.heightCm?.message as string}
              </p>
            )}
          </div>
        </>
      );
    case "sit_and_reach":
      return (
        <div>
          <label className="mb-1 block text-sm font-medium">
            ระยะทาง (เซนติเมตร)
          </label>
          <Input
            inputMode="decimal"
            step="0.1"
            {...form.register("value" as FieldPath<FormValues<T>>)}
          />
          {errors.value && (
            <p className="mt-1 text-xs text-rose-500">
              {errors.value?.message as string}
            </p>
          )}
        </div>
      );
    case "hand_grip":
      return (
        <>
          <div>
            <label className="mb-1 block text-sm font-medium">
              แรงบีบมือ (กิโลกรัม)
            </label>
            <Input
              inputMode="decimal"
              step="0.1"
              {...form.register("value" as FieldPath<FormValues<T>>)}
            />
            {errors.value && (
              <p className="mt-1 text-xs text-rose-500">
                {errors.value?.message as string}
              </p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              น้ำหนักตัว (กิโลกรัม)
            </label>
            <Input
              inputMode="decimal"
              step="0.1"
              {...form.register("weightKg" as FieldPath<FormValues<T>>)}
            />
            {errors.weightKg && (
              <p className="mt-1 text-xs text-rose-500">
                {errors.weightKg?.message as string}
              </p>
            )}
          </div>
        </>
      );
    case "chair_stand":
      return (
        <div>
          <label className="mb-1 block text-sm font-medium">
            จำนวนครั้งใน 60 วินาที
          </label>
          <Input
            inputMode="numeric"
            {...form.register("value" as FieldPath<FormValues<T>>)}
          />
          {errors.value && (
            <p className="mt-1 text-xs text-rose-500">
              {errors.value?.message as string}
            </p>
          )}
        </div>
      );
    case "step_up":
      return (
        <div>
          <label className="mb-1 block text-sm font-medium">
            จำนวนครั้งใน 3 นาที
          </label>
          <Input
            inputMode="numeric"
            {...form.register("value" as FieldPath<FormValues<T>>)}
          />
          {errors.value && (
            <p className="mt-1 text-xs text-rose-500">
              {errors.value?.message as string}
            </p>
          )}
        </div>
      );
    default:
      return null;
  }
}

function createPayload<T extends TestType>(
  testType: T,
  values: FormValues<T>,
) {
  switch (testType) {
    case "bmi": {
      const bmiValues = values as FormValuesMap["bmi"];
      const weightKg = Number(bmiValues.weightKg);
      const heightM = Number(bmiValues.heightCm) / 100;
      const bmi = weightKg / (heightM * heightM);
      return {
        testType,
        value: Number(bmi.toFixed(2)),
        weightKg,
        heightM,
        notes: bmiValues.notes,
      };
    }
    case "hand_grip": {
      const gripValues = values as FormValuesMap["hand_grip"];
      return {
        testType,
        value: Number(gripValues.value),
        weightKg: Number(gripValues.weightKg),
        notes: gripValues.notes,
      };
    }
    default: {
      const simpleValues = values as FormValuesMap["chair_stand"];
      return {
        testType,
        value: Number(simpleValues.value),
        notes: simpleValues.notes,
      };
    }
  }
}
