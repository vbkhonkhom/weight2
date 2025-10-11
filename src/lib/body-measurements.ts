import type {
  BodyMeasurementResponse,
  BodyMeasurementValueMap,
  BodyMeasurements,
} from "./types";

export type BodyMeasurementKey = keyof BodyMeasurementValueMap;
type NumericMeasurementKey = Exclude<BodyMeasurementKey, "notes">;

export type BodyMeasurementCategory =
  | "fitness"
  | "vital"
  | "circumference";

type PairKeys = {
  left: NumericMeasurementKey;
  right: NumericMeasurementKey;
};

export type BodyMeasurementFieldConfig =
  | {
      type: "single";
      key: NumericMeasurementKey;
      label: string;
      unit?: string;
      category: BodyMeasurementCategory;
      description?: string;
    }
  | {
      type: "pair";
      keys: PairKeys;
      label: string;
      unit?: string;
      category: BodyMeasurementCategory;
      description?: string;
      leftLabel?: string;
      rightLabel?: string;
    };

export const BODY_MEASUREMENT_FIELDS: BodyMeasurementFieldConfig[] = [
  {
    type: "single",
    key: "muscularStrength",
    label: "Muscular Strength",
    unit: "คะแนน",
    category: "fitness",
  },
  {
    type: "single",
    key: "muscularEndurance",
    label: "Muscular Endurance",
    unit: "ครั้ง",
    category: "fitness",
  },
  {
    type: "single",
    key: "flexibility",
    label: "Flexibility",
    unit: "เซนติเมตร",
    category: "fitness",
  },
  {
    type: "single",
    key: "bmi",
    label: "BMI",
    unit: "kg/m²",
    category: "fitness",
  },
  {
    type: "single",
    key: "cardioRespiratoryEndurance",
    label: "Cardio-Respiratory Endurance",
    unit: "คะแนน",
    category: "fitness",
  },
  {
    type: "single",
    key: "weight",
    label: "น้ำหนัก",
    unit: "กิโลกรัม",
    category: "vital",
  },
  {
    type: "single",
    key: "height",
    label: "ส่วนสูง",
    unit: "เซนติเมตร",
    category: "vital",
  },
  {
    type: "single",
    key: "pulse",
    label: "ชีพจร",
    unit: "ครั้ง/นาที",
    category: "vital",
  },
  {
    type: "single",
    key: "neck",
    label: "รอบคอ",
    unit: "เซนติเมตร",
    category: "circumference",
  },
  {
    type: "pair",
    label: "หัวไหล่",
    unit: "เซนติเมตร",
    category: "circumference",
    keys: { left: "shoulderLeft", right: "shoulderRight" },
    leftLabel: "ซ้าย",
    rightLabel: "ขวา",
  },
  {
    type: "pair",
    label: "แขนท่อนบน",
    unit: "เซนติเมตร",
    category: "circumference",
    keys: { left: "upperArmLeft", right: "upperArmRight" },
    leftLabel: "ซ้าย",
    rightLabel: "ขวา",
  },
  {
    type: "pair",
    label: "ข้อมือ",
    unit: "เซนติเมตร",
    category: "circumference",
    keys: { left: "wristLeft", right: "wristRight" },
    leftLabel: "ซ้าย",
    rightLabel: "ขวา",
  },
  {
    type: "single",
    key: "chest",
    label: "รอบอก",
    unit: "เซนติเมตร",
    category: "circumference",
  },
  {
    type: "single",
    key: "abdomen",
    label: "หน้าท้อง",
    unit: "มิลลิเมตร",
    category: "circumference",
  },
  {
    type: "single",
    key: "waist",
    label: "รอบเอว",
    unit: "เซนติเมตร",
    category: "circumference",
  },
  {
    type: "single",
    key: "hip",
    label: "รอบสะโพก",
    unit: "เซนติเมตร",
    category: "circumference",
  },
  {
    type: "pair",
    label: "ต้นขา",
    unit: "เซนติเมตร",
    category: "circumference",
    keys: { left: "thighLeft", right: "thighRight" },
    leftLabel: "ซ้าย",
    rightLabel: "ขวา",
  },
  {
    type: "pair",
    label: "น่อง",
    unit: "เซนติเมตร",
    category: "circumference",
    keys: { left: "calfLeft", right: "calfRight" },
    leftLabel: "ซ้าย",
    rightLabel: "ขวา",
  },
  {
    type: "pair",
    label: "ข้อเท้า",
    unit: "เซนติเมตร",
    category: "circumference",
    keys: { left: "ankleLeft", right: "ankleRight" },
    leftLabel: "ซ้าย",
    rightLabel: "ขวา",
  },
];

export const BODY_MEASUREMENT_CATEGORIES: Record<
  BodyMeasurementCategory,
  string
> = {
  fitness: "สมรรถภาพทางกาย",
  vital: "สัญญาณชีพ",
  circumference: "สัดส่วนร่างกาย",
};

export function computeMeasurementDifference(
  before?: number | null,
  after?: number | null,
): { absolute: number; percent: number | null } | null {
  if (
    before === undefined ||
    before === null ||
    after === undefined ||
    after === null
  ) {
    return null;
  }

  const absolute = after - before;
  const percent = before === 0 ? null : (absolute / before) * 100;

  return {
    absolute,
    percent: percent === null ? null : Number(percent.toFixed(2)),
  };
}

export function getInitialMeasurementValues(
  measurement?: BodyMeasurements | null,
): BodyMeasurementValueMap {
  const values: Partial<BodyMeasurementValueMap> = {};

  BODY_MEASUREMENT_FIELDS.forEach((field) => {
    if (field.type === "single") {
      const key = field.key;
      values[key] = (measurement?.[key] ?? undefined) as BodyMeasurementValueMap[typeof key];
    } else {
      const leftKey = field.keys.left;
      const rightKey = field.keys.right;
      values[leftKey] = (measurement?.[leftKey] ?? undefined) as BodyMeasurementValueMap[typeof leftKey];
      values[rightKey] = (measurement?.[rightKey] ?? undefined) as BodyMeasurementValueMap[typeof rightKey];
    }
  });

  values.notes = measurement?.notes ?? undefined;

  return values as BodyMeasurementValueMap;
}

export type BodyMeasurementComparisonRow =
  | {
      id: string;
      type: "single";
      label: string;
      unit?: string;
      category: string;
      categoryKey: BodyMeasurementCategory;
      before: number | null | undefined;
      after: number | null | undefined;
      difference: ReturnType<typeof computeMeasurementDifference>;
    }
  | {
      id: string;
      type: "pair";
      label: string;
      unit?: string;
      category: string;
      categoryKey: BodyMeasurementCategory;
      sides: Array<{
        id: string;
        label: string;
        before: number | null | undefined;
        after: number | null | undefined;
        difference: ReturnType<typeof computeMeasurementDifference>;
      }>;
    };

export interface BodyMeasurementComparisonSummary {
  total: number;
  increase: number;
  decrease: number;
  unchanged: number;
}

export function buildBodyMeasurementComparison(
  response: BodyMeasurementResponse,
): BodyMeasurementComparisonRow[] {
  const rows: BodyMeasurementComparisonRow[] = [];

  BODY_MEASUREMENT_FIELDS.forEach((field) => {
    if (field.type === "single") {
      const before = response.before?.[field.key];
      const after = response.after?.[field.key];
      rows.push({
        id: field.key,
        type: "single",
        label: field.label,
        unit: field.unit,
        category: BODY_MEASUREMENT_CATEGORIES[field.category],
        categoryKey: field.category,
        before,
        after,
        difference: computeMeasurementDifference(before ?? null, after ?? null),
      });
    } else {
      const sides = [
        {
          id: `${field.keys.left}`,
          label: field.leftLabel ?? "ซ้าย",
          before: response.before?.[field.keys.left],
          after: response.after?.[field.keys.left],
          difference: computeMeasurementDifference(
            response.before?.[field.keys.left] ?? null,
            response.after?.[field.keys.left] ?? null,
          ),
        },
        {
          id: `${field.keys.right}`,
          label: field.rightLabel ?? "ขวา",
          before: response.before?.[field.keys.right],
          after: response.after?.[field.keys.right],
          difference: computeMeasurementDifference(
            response.before?.[field.keys.right] ?? null,
            response.after?.[field.keys.right] ?? null,
          ),
        },
      ];
      rows.push({
        id: field.label,
        type: "pair",
        label: field.label,
        unit: field.unit,
        category: BODY_MEASUREMENT_CATEGORIES[field.category],
        categoryKey: field.category,
        sides,
      });
    }
  });

  return rows;
}

export function summarizeBodyMeasurementComparison(
  rows: BodyMeasurementComparisonRow[],
): BodyMeasurementComparisonSummary {
  return rows.reduce<BodyMeasurementComparisonSummary>(
    (acc, row) => {
      if (row.type === "single") {
        if (row.before != null && row.after != null) {
          acc.total += 1;
          const diff = row.difference?.absolute ?? 0;
          if (Math.abs(diff) < 0.01) {
            acc.unchanged += 1;
          } else if (diff > 0) {
            acc.increase += 1;
          } else {
            acc.decrease += 1;
          }
        }
      } else {
        row.sides.forEach((side) => {
          if (side.before != null && side.after != null) {
            acc.total += 1;
            const diff = side.difference?.absolute ?? 0;
            if (Math.abs(diff) < 0.01) {
              acc.unchanged += 1;
            } else if (diff > 0) {
              acc.increase += 1;
            } else {
              acc.decrease += 1;
            }
          }
        });
      }
      return acc;
    },
    { total: 0, increase: 0, decrease: 0, unchanged: 0 },
  );
}
