"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, BookOpen, Settings, Plus, Ruler } from "lucide-react";
import { ClassCard } from "./class-card";
import { CreateClassDialog } from "./create-class-dialog";
import { ClassDetailView } from "./class-detail-view";
import { StandardsManagement } from "./standards-management";
import { ImportStudentsDialog, type ImportStudentsSummary } from "./import-students-dialog";
import { useSession } from "@/providers/session-provider";
import { api } from "@/lib/api";
import type { ClassSummary, InstructorDashboardPayload } from "@/lib/types";

interface ImportDialogState {
  id: string;
  className: string;
  classCode: string;
}

export function InstructorDashboard() {
  const { session, isRestoring } = useSession();
  const [dashboardData, setDashboardData] = useState<InstructorDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateClass, setShowCreateClass] = useState(false);
  const [selectedClass, setSelectedClass] = useState<{ id: string; name: string; code: string } | null>(null);
  const [showStandards, setShowStandards] = useState(false);
  const [showImportStudents, setShowImportStudents] = useState<ImportDialogState | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!session?.token) {
      setDashboardData(null);
      setError("กรุณาเข้าสู่ระบบเพื่อดูแดชบอร์ดของครู");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await api.getInstructorDashboard(session.token);
      setDashboardData(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "ไม่สามารถโหลดแดชบอร์ดได้";
      setError(message);
      setDashboardData(null);
    } finally {
      setLoading(false);
    }
  }, [session?.token]);

  useEffect(() => {
    if (!isRestoring) {
      void loadDashboard();
    }
  }, [isRestoring, loadDashboard]);

  const handleCreateClass = async (className: string) => {
    if (!session?.token) {
      alert("กรุณาเข้าสู่ระบบก่อนสร้างชั้นเรียน");
      return;
    }

    try {
      await api.createClass(session.token, className);
      setShowCreateClass(false);
      await loadDashboard();
    } catch (err) {
      const message = err instanceof Error ? err.message : "ไม่สามารถสร้างชั้นเรียนได้";
      alert(message);
    }
  };

  const handleViewDetails = (classId: string) => {
    const classInfo = dashboardData?.classes.find((klass) => klass.id === classId);
    if (classInfo) {
      setSelectedClass({ id: classId, name: classInfo.className, code: classInfo.classCode });
    }
  };

  const handleImportStudents = (classId: string) => {
    const classInfo = dashboardData?.classes.find((klass) => klass.id === classId);
    if (classInfo) {
      setShowImportStudents({
        id: classId,
        className: classInfo.className,
        classCode: classInfo.classCode,
      });
    }
  };

  const closeImportDialog = () => setShowImportStudents(null);

  if (isRestoring || loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600" />
          <p className="text-gray-600">
            {isRestoring ? "กำลังตรวจสอบสิทธิ์..." : "กำลังโหลดข้อมูล..."}
          </p>
        </div>
      </div>
    );
  }

  if (!session?.token) {
    return (
      <div className="space-y-4 rounded-xl border border-border bg-surface p-8 text-center">
        <h2 className="text-xl font-semibold text-primary">กรุณาเข้าสู่ระบบ</h2>
        <p className="text-sm text-muted">แดชบอร์ดสำหรับครูผู้สอนสามารถเข้าถึงได้หลังจากเข้าสู่ระบบเท่านั้น</p>
      </div>
    );
  }

  if (selectedClass) {
    return (
      <ClassDetailView
        classId={selectedClass.id}
        className={selectedClass.name}
        classCode={selectedClass.code}
        onBack={() => setSelectedClass(null)}
        onImportStudents={() => handleImportStudents(selectedClass.id)}
      />
    );
  }

  if (showStandards) {
    return <StandardsManagement onBack={() => setShowStandards(false)} />;
  }

  const classes: ClassSummary[] = dashboardData?.classes ?? [];

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">แดชบอร์ดครูผู้สอน</h1>
          <p className="text-sm text-muted">
            จัดการชั้นเรียน ตรวจสอบสถิติ และอัปเดตเกณฑ์มาตรฐานการทดสอบ
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowCreateClass(true)}>
            <Plus className="mr-2 h-4 w-4" />
            สร้างชั้นเรียน
          </Button>
          <Button variant="secondary" onClick={() => setShowStandards(true)}>
            <Ruler className="mr-2 h-4 w-4" />
            จัดการเกณฑ์มาตรฐาน
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      <Tabs defaultValue="classes" className="w-full">
        <TabsList>
          <TabsTrigger value="classes">
            <Users className="mr-2 h-4 w-4" /> ชั้นเรียนของฉัน
          </TabsTrigger>
          <TabsTrigger value="resources">
            <BookOpen className="mr-2 h-4 w-4" /> คู่มือการใช้งาน
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings className="mr-2 h-4 w-4" /> เครื่องมือเพิ่มเติม
          </TabsTrigger>
        </TabsList>

        <TabsContent value="classes" className="space-y-4">
          {classes.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-muted">
                ยังไม่มีชั้นเรียน เริ่มต้นด้วยการสร้างชั้นเรียนใหม่
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {classes.map((classData) => (
                <ClassCard
                  key={classData.id}
                  classData={classData}
                  onViewDetails={handleViewDetails}
                  onExportData={(classId) => alert(`ฟีเจอร์ส่งออกข้อมูลสำหรับ ${classId} อยู่ระหว่างพัฒนา`)}
                  onImportStudents={handleImportStudents}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="resources">
          <Card>
            <CardHeader>
              <CardTitle>แหล่งข้อมูลสำหรับครูผู้สอน</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted">
              <p>• ดาวน์โหลดแม่แบบ Google Sheet สำหรับนำเข้ารายชื่อ</p>
              <p>• คู่มือการประเมินสมรรถภาพทางกายของกรมพลศึกษา</p>
              <p>• วิธีการใช้งานระบบ WTH Fitness App สำหรับครู</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>เครื่องมือ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted">
              <p>• สร้างไฟล์นำเข้ารายชื่อนักเรียนอัตโนมัติ</p>
              <p>• ติดตามการส่งผลทดสอบของนักเรียนรายบุคคล</p>
              <Button
                variant="secondary"
                onClick={() => setShowStandards(true)}
                className="inline-flex items-center"
              >
                <Ruler className="mr-2 h-4 w-4" />
                จัดการเกณฑ์มาตรฐาน
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {showCreateClass && (
        <CreateClassDialog
          open={showCreateClass}
          onClose={() => setShowCreateClass(false)}
          onCreate={handleCreateClass}
        />
      )}

      {showImportStudents && session?.token && (
        <ImportStudentsDialog
          classData={showImportStudents}
          onClose={closeImportDialog}
          onImportComplete={async (_summary: ImportStudentsSummary) => {
            void _summary;
            await loadDashboard();
          }}
        />
      )}
    </div>
  );
}

