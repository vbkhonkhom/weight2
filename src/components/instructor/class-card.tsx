"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Users, Copy, Eye, Download, Upload } from 'lucide-react';
import type { ClassSummary, TestType } from '@/lib/types';

interface ClassCardProps {
  classData: ClassSummary;
  onViewDetails: (classId: string) => void;
  onExportData: (classId: string) => void;
  onImportStudents?: (classId: string) => void;
}

const testNames: Record<TestType, string> = {
  bmi: 'BMI',
  sit_and_reach: 'นั่งงอตัว',
  hand_grip: 'แรงบีบมือ',
  chair_stand: 'ลุกนั่งเก้าอี้',
  step_up: 'ขึ้นลงแท่น',
};

export function ClassCard({ classData, onViewDetails, onExportData, onImportStudents }: ClassCardProps) {
  const copyClassCode = async () => {
    try {
      await navigator.clipboard.writeText(classData.classCode);
      alert('คัดลอกรหัสชั้นเรียนแล้ว');
    } catch (copyError) {
      console.error('Unable to copy class code', copyError);
      alert('ไม่สามารถคัดลอกได้');
    }
  };

  const getAverageColor = (
    value: number | null | undefined,
    testType: TestType,
  ) => {
    if (value === undefined || value === null || Number.isNaN(value)) {
      return 'bg-gray-100 text-gray-600';
    }

    if (testType === 'bmi') {
      if (value >= 18.5 && value <= 24.9) return 'bg-green-100 text-green-700';
      if (value >= 25 && value <= 29.9) return 'bg-yellow-100 text-yellow-700';
      return 'bg-red-100 text-red-700';
    }

    return 'bg-blue-100 text-blue-700';
  };

  return (
    <Card className="hover:shadow-lg transition-shadow duration-200">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg font-semibold text-gray-900">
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
                className="h-6 w-6 p-0"
              >
                <Copy className="h-3 w-3" />
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-1 text-sm text-gray-600">
            <Users className="h-4 w-4" />
            <span>{classData.studentCount} คน</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Average Test Results */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700">ค่าเฉลี่ยการทดสอบล่าสุด</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {(Object.entries(testNames) as Array<[TestType, string]>).map(([key, name]) => {
              const value = classData.latestAverages[key];
              return (
                <div
                  key={key}
                  className={`p-2 rounded-lg text-xs text-center ${getAverageColor(value, key)}`}
                >
                  <div className="font-medium">{name}</div>
                  <div className="text-sm">
                    {value !== undefined && value !== null
                      ? value.toFixed(2)
                      : 'ยังไม่มีข้อมูล'}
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
