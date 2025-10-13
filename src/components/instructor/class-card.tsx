"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, Copy, Eye, Download, Upload } from "lucide-react";
import type { ClassSummary, TestType } from "@/lib/types";

interface ClassCardProps {
  classData: ClassSummary;
  onViewDetails: (classId: string) => void;
  onExportData: (classId: string) => void;
  onImportStudents?: (classId: string) => void;
}

const testNames: Record<TestType, string> = {
  bmi: "BMI",
  sit_and_reach: "นั่งงอตัว",
  hand_grip: "แรงบีบมือ",
  chair_stand: "ลุกนั่งเก้าอี้",
  step_up: "ขึ้นลงแท่น",
};

export function ClassCard({ classData, onViewDetails, onExportData, onImportStudents }: ClassCardProps) {
  const copyClassCode = async () => {
    try {
      await navigator.clipboard.writeText(classData.classCode);
      alert("คัดลอกรหัสชั้นเรียนแล้ว");
    } catch (copyError) {
      console.error("Unable to copy class code", copyError);
      alert("ไม่สามารถคัดลอกได้");
    }
  };

  const getAverageColor = (
    value: number | null | undefined,
    testType: TestType,
  ) => {
    if (value === undefined || value === null || Number.isNaN(value)) {
      return "bg-surface-muted text-subtle border border-border/60";
    }

    if (testType === "bmi") {
      if (value >= 18.5 && value <= 24.9) {
        return "bg-success/15 text-primary border border-success/30";
      }
      if (value >= 25 && value <= 29.9) {
        return "bg-warning/15 text-primary border border-warning/30";
      }
      return "bg-error/15 text-primary border border-error/30";
    }

    return "bg-accent/10 text-primary border border-accent/20";
  };

  return (
    <Card className="bg-surface-elevated transition-shadow duration-200 hover:shadow-medium">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg font-semibold text-primary">
              {classData.className}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-sm">
                {classData.classCode}
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={copyClassCode}
                className="h-6 w-6 p-0 text-subtle hover:text-accent"
              >
                <Copy className="h-3 w-3" />
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-1 text-sm text-subtle">
            <Users className="h-4 w-4 text-muted" />
            <span>{classData.studentCount} คน</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Average Test Results */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-primary/80">ค่าเฉลี่ยการทดสอบล่าสุด</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {(Object.entries(testNames) as Array<[TestType, string]>).map(([key, name]) => {
              const value = classData.latestAverages[key];
              return (
                <div
                  key={key}
                  className={`rounded-lg px-3 py-2 text-xs text-center font-medium ${getAverageColor(value, key)}`}
                >
                  <div className="font-medium">{name}</div>
                  <div className="text-sm text-primary">
                    {value !== undefined && value !== null
                      ? value.toFixed(2)
                      : "ยังไม่มีข้อมูล"}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => onViewDetails(classData.id)}
            className="flex-1"
          >
            <Eye className="h-4 w-4 mr-2" />
            ดูรายละเอียด
          </Button>
          {onImportStudents && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onImportStudents(classData.id)}
              title="นำเข้ารายชื่อนักเรียน"
            >
              <Upload className="h-4 w-4" />
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onExportData(classData.id)}
            title="ส่งออกข้อมูล"
          >
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
