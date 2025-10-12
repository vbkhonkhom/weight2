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
      <>
        <ClassDetailView
          classId={selectedClass.id}
          className={selectedClass.name}
          classCode={selectedClass.code}
          onBack={() => setSelectedClass(null)}
          onImportStudents={() => handleImportStudents(selectedClass.id)}
        />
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
      </>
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

        <TabsContent value="resources" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>คู่มือเริ่มต้นสำหรับภาคเรียนใหม่</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted">
              <ol className="list-decimal space-y-3 pl-5">
                <li>
                  <span className="text-primary font-medium">สร้างหรืออัปเดตรายวิชา</span> ผ่านปุ่ม
                  <span className="mx-1 font-medium text-primary">“สร้างชั้นเรียน”</span> แล้วแบ่งปันรหัสชั้นเรียนให้นักเรียน
                  ใช้ลงทะเบียนในแอป
                </li>
                <li>
                  <span className="text-primary font-medium">นำเข้าหรือลงชื่อรายบุคคล</span> โดยใช้ไฟล์ Google Sheet แม่แบบ
                  หรือเพิ่มชื่อเฉพาะกิจ หากมีนักเรียนใหม่เพิ่มภายหลังสามารถนำเข้าไฟล์ซ้ำได้ ระบบจะไม่สร้างรายการซ้ำ
                </li>
                <li>
                  <span className="text-primary font-medium">ให้นักเรียนบันทึกผลด้วยตนเอง</span> นักเรียนจะใช้เมนู
                  <span className="mx-1 font-medium text-primary">“บันทึกผล”</span> บนมือถือเพื่อกรอกค่าการทดสอบและสัดส่วนร่างกาย
                  ครูไม่จำเป็นต้องกรอกข้อมูลซ้ำ
                </li>
                <li>
                  <span className="text-primary font-medium">ตรวจสอบความพร้อมก่อนเริ่มสอบ</span> ยืนยันว่าชื่อทุกคนอยู่ในชั้นเรียน
                  และแจ้งให้นักเรียนเตรียมอุปกรณ์ตามแบบทดสอบของกรมพลศึกษา
                </li>
              </ol>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>การติดตามผลและให้ข้อเสนอแนะ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted">
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  ใช้ปุ่ม <span className="font-medium text-primary">“ดูรายละเอียด”</span> เพื่อเปิดมุมมองรายชั้น ตรวจสอบค่าเฉลี่ย
                  และลำดับผลงานล่าสุดได้ทันที
                </li>
                <li>
                  กรองรายชื่อนักเรียนตามช่วงอายุ ระดับสมรรถภาพ หรือค้นหาตามชื่อเพื่อดูผลรายบุคคลและวันที่บันทึกล่าสุด
                </li>
                <li>
                  โหลดข้อมูลที่นักเรียนนำเข้าหรือบัญชีผู้ใช้จากการนำเข้าล่าสุดได้ในส่วน
                  <span className="mx-1 font-medium text-primary">“แจ้งนักเรียนเพื่อเข้าใช้งานระบบ”</span> เพื่อส่งต่อหรือพิมพ์แจก
                </li>
                <li>
                  หากพบค่าที่ผิดปกติ ให้ประสานกับนักเรียนให้กลับไปแก้ไขที่หน้า “บันทึกผล” ระบบจะบันทึกค่าล่าสุดให้อัตโนมัติ
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>การจัดการเกณฑ์มาตรฐานและความปลอดภัยข้อมูล</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted">
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  ปรับปรุงค่ามาตรฐานได้จากเมนู <span className="font-medium text-primary">“จัดการเกณฑ์มาตรฐาน”</span> 
                  เพื่อให้ผลประเมินของนักเรียนสอดคล้องกับแนวทางของโครงการ
                </li>
                <li>
                  ตรวจสอบสิทธิ์การเข้าใช้ของบัญชีผู้สอนร่วม หากไม่ต้องการให้เข้าถึงข้อมูลให้ลบออกจากระบบบริหารสิทธิ์กลาง
                </li>
                <li>
                  ดาวน์โหลดไฟล์สรุปผลเป็น CSV เพื่อส่งต่อให้ผู้บริหารหรือเก็บเป็นหลักฐาน และเก็บรักษาข้อมูลส่วนบุคคลของนักเรียนตามนโยบาย
                </li>
                <li>
                  หากระบบทำงานผิดปกติให้รวบรวมรายละเอียดและแจ้งทีมพัฒนา พร้อมแนบรหัสชั้นเรียนที่ได้รับผลกระทบเพื่อช่วยตรวจสอบได้เร็วขึ้น
                </li>
              </ul>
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

