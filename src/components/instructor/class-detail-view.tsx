"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { StudentAccessGuide } from "./student-access-guide";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  Trophy,
  TrendingDown,
  Upload,
  Users,
} from "lucide-react";
import { useSession } from "@/providers/session-provider";
import { api } from "@/lib/api";
import type {
  ClassStudent,
  PerformanceLevel,
} from "@/lib/types";

interface ClassDetailViewProps {
  classId: string;
  className: string;
  classCode: string;
  onBack: () => void;
  onImportStudents?: (classId: string) => void;
}

type SortField =
  | "name"
  | "age"
  | "bmi"
  | "bodyFat"
  | "muscleMass"
  | "overallScore"
  | "lastTest";
type SortDirection = "asc" | "desc";
type FilterLevel = PerformanceLevel | "all";

type ClassStats = {
  averageBMI: number;
  averageBodyFat: number;
  averageMuscleMass: number;
  averageOverallScore: number;
  averageAge: number;
  totalTests: number;
  bestPerformer: ClassStudent | null;
  worstPerformer: ClassStudent | null;
};

const performanceMeta: Record<PerformanceLevel, { label: string; className: string }> = {
  excellent: { label: "ยอดเยี่ยม", className: "bg-green-100 text-green-800" },
  good: { label: "ดี", className: "bg-blue-100 text-blue-800" },
  average: { label: "ปานกลาง", className: "bg-yellow-100 text-yellow-800" },
  needs_improvement: { label: "ต้องพัฒนา", className: "bg-red-100 text-red-800" },
};

export function ClassDetailView({
  classId,
  className,
  classCode,
  onBack,
  onImportStudents,
}: ClassDetailViewProps) {
  const { session } = useSession();
  const [students, setStudents] = useState<ClassStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [filterLevel, setFilterLevel] = useState<FilterLevel>("all");
  const [ageRange, setAgeRange] = useState<{ min: string; max: string }>({
    min: "",
    max: "",
  });
  const [showTopPerformers, setShowTopPerformers] = useState(false);

  const loadClassStudents = useCallback(async () => {
    if (!session?.token) {
      setStudents([]);
      setError("กรุณาเข้าสู่ระบบเพื่อดูข้อมูลนักเรียน");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await api.getClassStudents(session.token, classId);
      setStudents(response.students);
    } catch (err) {
      const message = err instanceof Error ? err.message : "ไม่สามารถโหลดข้อมูลนักเรียนได้";
      setError(message);
      setStudents([]);
    } finally {
      setLoading(false);
    }
  }, [session?.token, classId]);

  useEffect(() => {
    void loadClassStudents();
  }, [loadClassStudents]);

  const classStats = useMemo<ClassStats>(() => {
    if (students.length === 0) {
      return {
        averageBMI: 0,
        averageBodyFat: 0,
        averageMuscleMass: 0,
        averageOverallScore: 0,
        averageAge: 0,
        totalTests: 0,
        bestPerformer: null,
        worstPerformer: null,
      };
    }

    const studentsWithResults = students.filter((student) => student.testResults);
    if (studentsWithResults.length === 0) {
      return {
        averageBMI: 0,
        averageBodyFat: 0,
        averageMuscleMass: 0,
        averageOverallScore: 0,
        averageAge: Math.round(
          students.reduce((total, current) => total + current.age, 0) / students.length,
        ),
        totalTests: 0,
        bestPerformer: null,
        worstPerformer: null,
      };
    }

    const aggregate = studentsWithResults.reduce(
      (acc, student) => {
        const result = student.testResults!;
        acc.bmi += result.bmi;
        acc.bodyFat += result.bodyFat;
        acc.muscleMass += result.muscleMass;
        acc.overall += result.overallScore;
        acc.count += 1;
        return acc;
      },
      { bmi: 0, bodyFat: 0, muscleMass: 0, overall: 0, count: 0 },
    );

    const averageAge = Math.round(
      students.reduce((total, current) => total + current.age, 0) / students.length,
    );

    const bestPerformer = studentsWithResults.reduce<ClassStudent | null>((best, current) => {
      if (!best) return current;
      const currentScore = current.testResults?.overallScore ?? 0;
      const bestScore = best.testResults?.overallScore ?? 0;
      return currentScore > bestScore ? current : best;
    }, null);

    const worstPerformer = studentsWithResults.reduce<ClassStudent | null>((worst, current) => {
      if (!worst) return current;
      const currentScore = current.testResults?.overallScore ?? 0;
      const worstScore = worst.testResults?.overallScore ?? 0;
      return currentScore < worstScore ? current : worst;
    }, null);

    return {
      averageBMI: Math.round((aggregate.bmi / aggregate.count) * 10) / 10,
      averageBodyFat: Math.round((aggregate.bodyFat / aggregate.count) * 10) / 10,
      averageMuscleMass: Math.round((aggregate.muscleMass / aggregate.count) * 10) / 10,
      averageOverallScore: Math.round(aggregate.overall / aggregate.count),
      averageAge,
      totalTests: aggregate.count,
      bestPerformer,
      worstPerformer,
    };
  }, [students]);
  const studentEmails = useMemo(
    () => Array.from(new Set(students.map((student) => student.email).filter(Boolean))),
    [students],
  );


  const filteredAndSortedStudents = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    const matchesFilters = (student: ClassStudent) => {
      const matchesSearch =
        student.fullName.toLowerCase().includes(normalizedSearch) ||
        student.email.toLowerCase().includes(normalizedSearch);

      const matchesLevel = filterLevel === "all" || student.performanceLevel === filterLevel;

      const minAge = ageRange.min ? Number(ageRange.min) : undefined;
      const maxAge = ageRange.max ? Number(ageRange.max) : undefined;
      const matchesAge =
        (minAge === undefined || student.age >= minAge) &&
        (maxAge === undefined || student.age <= maxAge);

      return matchesSearch && matchesLevel && matchesAge;
    };

    const filtered = students.filter(matchesFilters).filter((student) => {
      if (!showTopPerformers) return true;
      const score = student.testResults?.overallScore ?? 0;
      return student.performanceLevel === "excellent" || score >= 80;
    });

    const sorted = [...filtered].sort((a, b) => {
      const getSortValue = (student: ClassStudent): number | string => {
        switch (sortField) {
          case "age":
            return student.age;
          case "bmi":
            return student.testResults?.bmi ?? 0;
          case "bodyFat":
            return student.testResults?.bodyFat ?? 0;
          case "muscleMass":
            return student.testResults?.muscleMass ?? 0;
          case "overallScore":
            return student.testResults?.overallScore ?? 0;
          case "lastTest":
            return student.testResults?.lastTestDate
              ? new Date(student.testResults.lastTestDate).getTime()
              : 0;
          case "name":
          default:
            return student.fullName.toLowerCase();
        }
      };

      const valueA = getSortValue(a);
      const valueB = getSortValue(b);

      if (typeof valueA === "string" && typeof valueB === "string") {
        const comparison = valueA.localeCompare(valueB);
        return sortDirection === "asc" ? comparison : -comparison;
      }

      const numericA = typeof valueA === "number" ? valueA : 0;
      const numericB = typeof valueB === "number" ? valueB : 0;
      const comparison = numericA - numericB;
      return sortDirection === "asc" ? comparison : -comparison;
    });

    return sorted;
  }, [
    students,
    searchTerm,
    filterLevel,
    ageRange.min,
    ageRange.max,
    showTopPerformers,
    sortField,
    sortDirection,
  ]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((direction) => (direction === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const getPerformanceBadge = (level: PerformanceLevel) => {
    const meta = performanceMeta[level];
    const Icon = level === "needs_improvement" ? TrendingDown : Trophy;
    return (
      <Badge className={`${meta.className} gap-1`}>
        <Icon className="h-3 w-3" />
        {meta.label}
      </Badge>
    );
  };

  const exportData = () => {
    const lines: string[][] = [];
    lines.push([`=== สรุปสถิติกลุ่มเรียน ${className} ===`]);
    lines.push([""]);
    lines.push(["ข้อมูลเฉลี่ย", "ค่า"]);
    lines.push(["BMI เฉลี่ย", classStats.averageBMI.toString()]);
    lines.push(["ไขมันเฉลี่ย", classStats.averageBodyFat.toString()]);
    lines.push(["กล้ามเนื้อเฉลี่ย", classStats.averageMuscleMass.toString()]);
    lines.push(["คะแนนรวมเฉลี่ย", classStats.averageOverallScore.toString()]);
    lines.push(["อายุเฉลี่ย", classStats.averageAge.toString()]);
    lines.push([""]);
    lines.push(["นักเรียนที่มีผลงานโดดเด่น", classStats.bestPerformer?.fullName ?? "-"]);
    lines.push(["นักเรียนที่ต้องดูแลเพิ่มเติม", classStats.worstPerformer?.fullName ?? "-"]);
    lines.push([""]);
    lines.push([
      "ชื่อ-สกุล",
      "อีเมล",
      "อายุ",
      "เพศ",
      "BMI",
      "ไขมัน(%)",
      "กล้ามเนื้อ(kg)",
      "คะแนนรวม",
      "ระดับผลงาน",
      "วันที่ทดสอบล่าสุด",
    ]);

    filteredAndSortedStudents.forEach((student) => {
      const result = student.testResults;
      const meta = performanceMeta[student.performanceLevel];
      lines.push([
        student.fullName,
        student.email,
        student.age.toString(),
        student.gender === "male" ? "ชาย" : "หญิง",
        result?.bmi ? result.bmi.toFixed(1) : "-",
        result?.bodyFat ? result.bodyFat.toFixed(1) : "-",
        result?.muscleMass ? result.muscleMass.toFixed(1) : "-",
        result?.overallScore ? result.overallScore.toString() : "-",
        meta.label,
        result?.lastTestDate ?? "-",
      ]);
    });

    const csvContent = lines.map((row) => row.join(",")).join("\n");
    const blob = new Blob(["\ufeff" + csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${className}_รายงานนักเรียน.csv`;
    link.click();
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center text-subtle">
          กำลังโหลดข้อมูลนักเรียน...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <Button variant="ghost" onClick={onBack} className="mb-2">
            ← กลับ
          </Button>
          <h1 className="text-3xl font-bold text-primary">{className}</h1>
          <p className="text-subtle">
            จำนวนนักเรียน: {students.length} คน
          </p>
        </div>
        <div className="flex gap-2">
          {onImportStudents && (
            <Button onClick={() => onImportStudents(classId)}>
              <Upload className="mr-2 h-4 w-4" />
              นำเข้ารายชื่อ
            </Button>
          )}
          <Button variant="secondary" onClick={exportData}>
            <Download className="mr-2 h-4 w-4" />
            ส่งออก CSV
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <StudentAccessGuide
        classDisplayName={className}
        classCode={classCode}
        studentEmails={studentEmails}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">ภาพรวมผลการทดสอบ</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-border bg-surface p-4">
              <p className="text-sm text-muted">BMI เฉลี่ย</p>
              <p className="text-2xl font-semibold text-primary">{classStats.averageBMI.toFixed(1)}</p>
            </div>
            <div className="rounded-lg border border-border bg-surface p-4">
              <p className="text-sm text-muted">คะแนนรวมเฉลี่ย</p>
              <p className="text-2xl font-semibold text-primary">{classStats.averageOverallScore}</p>
            </div>
            <div className="rounded-lg border border-border bg-surface p-4">
              <p className="text-sm text-muted">กล้ามเนื้อเฉลี่ย (kg)</p>
              <p className="text-2xl font-semibold text-primary">{classStats.averageMuscleMass.toFixed(1)}</p>
            </div>
            <div className="rounded-lg border border-border bg-surface p-4">
              <p className="text-sm text-muted">นักเรียนที่มีผลทดสอบ</p>
              <p className="text-2xl font-semibold text-primary">{classStats.totalTests} คน</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">ตัวกรองข้อมูล</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-4">
          <Input
            placeholder="ค้นหาชื่อนักเรียนหรืออีเมล"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
          <Select
            value={filterLevel}
            onChange={(event) => setFilterLevel(event.target.value as FilterLevel)}
          >
            <option value="all">ทุกระดับผลงาน</option>
            <option value="excellent">ยอดเยี่ยม</option>
            <option value="good">ดี</option>
            <option value="average">ปานกลาง</option>
            <option value="needs_improvement">ต้องพัฒนา</option>
          </Select>
          <div className="flex items-center gap-2">
            <Input
              placeholder="อายุต่ำสุด"
              type="number"
              value={ageRange.min}
              onChange={(event) => setAgeRange((prev) => ({ ...prev, min: event.target.value }))}
            />
            <Input
              placeholder="อายุสูงสุด"
              type="number"
              value={ageRange.max}
              onChange={(event) => setAgeRange((prev) => ({ ...prev, max: event.target.value }))}
            />
          </div>
          <Button
            variant={showTopPerformers ? "primary" : "secondary"}
            onClick={() => setShowTopPerformers((prev) => !prev)}
          >
            {showTopPerformers ? "แสดงทุกคน" : "เฉพาะผู้มีผลงานเด่น"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">รายชื่อนักเรียน</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {filteredAndSortedStudents.length === 0 ? (
            <div className="py-12 text-center text-muted">
              ยังไม่มีข้อมูลนักเรียนที่ตรงกับเงื่อนไข
            </div>
          ) : (
            <table className="min-w-full divide-y divide-border text-sm">
              <thead>
                <tr className="bg-surface">
                  <th className="px-4 py-3 text-left">
                    <button
                      type="button"
                      onClick={() => handleSort("name")}
                      className="flex items-center gap-1"
                    >
                      ชื่อ-สกุล {sortField === "name" ? (sortDirection === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />) : <ArrowUpDown className="h-4 w-4" />}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">อีเมล</th>
                  <th className="px-4 py-3 text-left">
                    <button
                      type="button"
                      onClick={() => handleSort("age")}
                      className="flex items-center gap-1"
                    >
                      อายุ {sortField === "age" ? (sortDirection === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />) : <ArrowUpDown className="h-4 w-4" />}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      type="button"
                      onClick={() => handleSort("bmi")}
                      className="flex items-center gap-1"
                    >
                      BMI {sortField === "bmi" ? (sortDirection === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />) : <ArrowUpDown className="h-4 w-4" />}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      type="button"
                      onClick={() => handleSort("bodyFat")}
                      className="flex items-center gap-1"
                    >
                      ไขมัน (%) {sortField === "bodyFat" ? (sortDirection === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />) : <ArrowUpDown className="h-4 w-4" />}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      type="button"
                      onClick={() => handleSort("muscleMass")}
                      className="flex items-center gap-1"
                    >
                      กล้ามเนื้อ (kg) {sortField === "muscleMass" ? (sortDirection === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />) : <ArrowUpDown className="h-4 w-4" />}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      type="button"
                      onClick={() => handleSort("overallScore")}
                      className="flex items-center gap-1"
                    >
                      คะแนนรวม {sortField === "overallScore" ? (sortDirection === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />) : <ArrowUpDown className="h-4 w-4" />}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      type="button"
                      onClick={() => handleSort("lastTest")}
                      className="flex items-center gap-1"
                    >
                      วันที่ทดสอบล่าสุด {sortField === "lastTest" ? (sortDirection === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />) : <ArrowUpDown className="h-4 w-4" />}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">ระดับผลงาน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredAndSortedStudents.map((student) => {
                  const results = student.testResults;
                  return (
                    <tr key={student.id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-muted" />
                          <span>{student.fullName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted">{student.email}</td>
                      <td className="px-4 py-3">{student.age}</td>
                      <td className="px-4 py-3">{results?.bmi ? results.bmi.toFixed(1) : "-"}</td>
                      <td className="px-4 py-3">{results?.bodyFat ? results.bodyFat.toFixed(1) : "-"}</td>
                      <td className="px-4 py-3">{results?.muscleMass ? results.muscleMass.toFixed(1) : "-"}</td>
                      <td className="px-4 py-3">{results?.overallScore ?? "-"}</td>
                      <td className="px-4 py-3">{results?.lastTestDate ?? "-"}</td>
                      <td className="px-4 py-3">{getPerformanceBadge(student.performanceLevel)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

