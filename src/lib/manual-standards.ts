import type { StandardRow, TestResult, TestType } from "@/lib/types";
import { MANUAL_STANDARDS_19_59 } from "./manual-standards-19-59";

// Generate stable IDs for standards at module load
const MANUAL_STANDARD_ROWS: StandardRow[] = MANUAL_STANDARDS_19_59.map(
  (row, idx) => ({ id: `manual_19_59_${idx + 1}`, ...row }),
);

interface ManualEvaluationOptions {
  testType: TestType;
  gender: "male" | "female";
  age: number;
  value: number | null | undefined;
}

export function lookupManualEvaluation({
  testType,
  gender,
  age,
  value,
}: ManualEvaluationOptions): string | null {
  if (value == null || Number.isNaN(value)) {
    return null;
  }

  const rows = MANUAL_STANDARD_ROWS.filter(
    (row) =>
      row.testType === testType &&
      row.gender === gender &&
      age >= row.ageMin &&
      age <= row.ageMax,
  );

  for (const row of rows) {
    const minOk = row.minValue == null || value >= row.minValue;
    const maxOk = row.maxValue == null || value <= row.maxValue;
    if (minOk && maxOk) {
      return row.category;
    }
  }

  return null;
}

export function enhanceTestResultWithManualStandard(
  result: TestResult,
  options: { gender?: "male" | "female"; age?: number },
): TestResult {
  const { gender, age } = options;

  if (!gender || typeof age !== "number") {
    return result;
  }

  const numericValue =
    result.testType === "hand_grip"
      ? Number(result.derivedValue ?? result.value)
      : Number(result.value ?? result.derivedValue);

  if (!Number.isFinite(numericValue)) {
    return result;
  }

  const manualEvaluation = lookupManualEvaluation({
    testType: result.testType,
    gender,
    age,
    value: numericValue,
  });

  if (
    manualEvaluation &&
    (!result.evaluation || result.evaluation.includes("ไม่มีเกณฑ์"))
  ) {
    return { ...result, evaluation: manualEvaluation };
  }

  return result;
}
