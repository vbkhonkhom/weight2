"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, BookOpen, Settings, Plus, Ruler, Upload } from 'lucide-react';
import { ClassCard } from './class-card';
import { CreateClassDialog } from './create-class-dialog';
import { ClassDetailView } from './class-detail-view';
import { StandardsManagement } from './standards-management';
import { ImportStudentsDialog } from './import-students-dialog';
import { useSession } from '@/providers/session-provider';
import { api } from '@/lib/api';

export function InstructorDashboard() {
  const { session, isRestoring } = useSession();
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateClass, setShowCreateClass] = useState(false);
  const [selectedClass, setSelectedClass] = useState<{ id: string; name: string } | null>(null);
  const [showStandards, setShowStandards] = useState(false);
  const [showImportStudents, setShowImportStudents] = useState<{ id: string; className: string; classCode: string } | null>(null);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      
      // Debug logging
      console.log('loadDashboard called with:', {
        useMocks: process.env.NEXT_PUBLIC_USE_MOCKS,
        hasSession: !!session,
        hasToken: !!(session?.token),
        sessionData: session ? { user: session.user, hasToken: !!session.token } : null
      });
      
      // Check if we should use mock data
      const useMockData = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';
      
      if (useMockData) {
        // Use mock data for development/testing
        console.log('Using mock data (NEXT_PUBLIC_USE_MOCKS=true)');
        const mockData = {
          classes: [
            {
              id: 'class-1',
              className: 'PE101 - ออกกำลังกายเบื้องต้น (Mock)',
              classCode: 'PE101',
              studentCount: 25,
              latestAverages: { bmi: 22.5 }
            },
            {
              id: 'class-2', 
              className: 'PE201 - ฟิตเนสและสุขภาพ (Mock)',
              classCode: 'PE201',
              studentCount: 30,
              latestAverages: { bmi: 23.1 }
            }
          ]
        };
        setDashboardData(mockData);
      } else if (session?.token) {
        console.log('Loading real dashboard data with token:', session.token.substring(0, 10) + '...');
        const data = await api.getInstructorDashboard(session.token);
        setDashboardData(data);
      } else {
        console.warn('No session token available, using fallback mock data');
        // Use fallback mock data when no session
        const mockData = {
          classes: [
            {
              id: 'class-1',
              className: 'PE101 - ออกกำลังกายเบื้องต้น (No Session)',
              classCode: 'PE101',
              studentCount: 25,
              latestAverages: { bmi: 22.5 }
            }
          ]
        };
        setDashboardData(mockData);
      }
    } catch (error: any) {
      console.error('Error loading dashboard:', error);
      
      // Fallback to mock data on error
      const mockData = {
        classes: [
          {
            id: 'class-1',
            className: 'PE101 - ออกกำลังกายเบื้องต้น (Fallback)',
            classCode: 'PE101',
            studentCount: 25,
            latestAverages: { bmi: 22.5 }
          }
        ]
      };
      setDashboardData(mockData);
      
      if (error.message?.includes('Missing token')) {
        console.warn('Session expired or missing, using fallback data');
      } else {
        console.warn('Using mock data due to API error:', error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClass = async (className: string) => {
    try {
      const useMockData = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';
      
      if (useMockData) {
        // Mock success for development
        console.log('Mock: Creating class:', className);
        alert('สร้างชั้นเรียนสำเร็จ (Mock)');
        setShowCreateClass(false);
        loadDashboard();
      } else if (session?.token) {
        await api.createClass(session.token, className);
        alert('สร้างชั้นเรียนสำเร็จ');
        setShowCreateClass(false);
        loadDashboard();
      } else {
        alert('กรุณาเข้าสู่ระบบก่อนใช้งาน');
      }
    } catch (error: any) {
      console.error('Error creating class:', error);
      alert(error.message || 'เกิดข้อผิดพลาดในการสร้างชั้นเรียน');
    }
  };

  const handleViewDetails = (classId: string) => {
    const classData = dashboardData?.classes?.find((c: any) => c.id === classId);
    if (classData) {
      setSelectedClass({ id: classId, name: classData.className });
    }
  };

  const handleExportData = (classId: string) => {
    alert(`ส่งออกข้อมูลชั้นเรียน: ${classId}`);
    // TODO: Export class data
  };

  const handleImportStudents = (classId: string) => {
    const classData = dashboardData?.classes?.find((c: any) => c.id === classId);
    if (classData) {
      setShowImportStudents({
        id: classId,
        className: classData.className,
        classCode: classData.classCode
      });
    }
  };

  useEffect(() => {
    // Wait for session to be restored before loading dashboard
    if (!isRestoring) {
      loadDashboard();
    }
  }, [isRestoring]);

  if (isRestoring || loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">
            {isRestoring ? 'กำลังตรวจสอบสิทธิ์...' : 'กำลังโหลดข้อมูล...'}
          </p>
        </div>
      </div>
    );
  }

  // Show class detail view if a class is selected
  if (selectedClass) {
    return (
      <ClassDetailView
        classId={selectedClass.id}
        className={selectedClass.name}
        onBack={() => setSelectedClass(null)}
        onImportStudents={() => handleImportStudents(selectedClass.id)}
      />
    );
  }

  // Show standards management if selected
  if (showStandards) {
    return (
      <StandardsManagement
        onBack={() => setShowStandards(false)}
      />
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard อาจารย์</h1>
          <p className="text-gray-600">สวัสดี {session?.user?.fullName}</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowCreateClass(true)}>
            <Plus className="h-4 w-4 mr-2" />
            สร้างชั้นเรียน
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BookOpen className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">ชั้นเรียนทั้งหมด</p>
                <p className="text-3xl font-bold text-gray-900">
                  {dashboardData?.classes?.length || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <Users className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">นักเรียนทั้งหมด</p>
                <p className="text-3xl font-bold text-gray-900">
                  {dashboardData?.classes?.reduce((sum: number, c: any) => sum + c.studentCount, 0) || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Settings className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">คลาสที่ใช้งาน</p>
                <p className="text-3xl font-bold text-gray-900">
                  {dashboardData?.classes?.filter((c: any) => c.studentCount > 0).length || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="classes" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="classes" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            <span>ชั้นเรียน</span>
          </TabsTrigger>
          <TabsTrigger value="standards" className="flex items-center gap-2">
            <Ruler className="h-4 w-4" />
            <span>จัดการเกณฑ์</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="classes" className="space-y-6">
          {dashboardData?.classes?.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <BookOpen className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  ยังไม่มีชั้นเรียน
                </h3>
                <p className="text-gray-600 mb-4">
                  เริ่มต้นโดยการสร้างชั้นเรียนแรกของคุณ
                </p>
                <Button onClick={() => setShowCreateClass(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  สร้างชั้นเรียน
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {dashboardData?.classes?.map((classData: any) => (
                <ClassCard
                  key={classData.id}
                  classData={classData}
                  onViewDetails={handleViewDetails}
                  onExportData={handleExportData}
                  onImportStudents={handleImportStudents}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="standards" className="space-y-6">
          <Card>
            <CardContent className="p-8 text-center">
              <Ruler className="h-16 w-16 mx-auto mb-4 text-blue-600" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                จัดการเกณฑ์สมรรถภาพ
              </h3>
              <p className="text-gray-600 mb-6">
                กำหนดและแก้ไขเกณฑ์การประเมินสมรรถภาพทางกายสำหรับนักเรียน<br/>
                รองรับการตั้งค่าตามอายุ เพศ และประเภทการทดสอบต่างๆ
              </p>
              <Button onClick={() => setShowStandards(true)}>
                <Settings className="h-5 w-5 mr-2" />
                เข้าสู่หน้าจัดการเกณฑ์
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Class Dialog */}
      {showCreateClass && (
        <CreateClassDialog
          onClose={() => setShowCreateClass(false)}
          onSubmit={handleCreateClass}
        />
      )}

      {/* Import Students Dialog */}
      {showImportStudents && (
        <ImportStudentsDialog
          classData={showImportStudents}
          onClose={() => setShowImportStudents(null)}
          onImportComplete={() => {
            loadDashboard();
            setShowImportStudents(null);
          }}
        />
      )}
    </div>
  );
}