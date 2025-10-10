"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  Search,
  Filter,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Medal,
  Trophy,
  Star,
  Users,
  TrendingUp,
  TrendingDown,
  Download,
  Eye,
  Upload
} from 'lucide-react';
import { useSession } from '@/providers/session-provider';
import { api } from '@/lib/api';

interface Student {
  id: string;
  fullName: string;
  email: string;
  age: number;
  gender: 'male' | 'female';
  latestBMI?: number;
  latestBodyComposition?: any;
  testResults?: {
    bmi: number;
    bodyFat: number;
    muscleMass: number;
    overallScore: number;
    lastTestDate: string;
  };
  performanceLevel: 'excellent' | 'good' | 'average' | 'needs_improvement';
}

interface ClassDetailViewProps {
  classId: string;
  className: string;
  onBack: () => void;
  onImportStudents?: (classId: string) => void;
}

type SortField = 'name' | 'age' | 'bmi' | 'bodyFat' | 'muscleMass' | 'overallScore' | 'lastTest';
type SortDirection = 'asc' | 'desc';
type FilterLevel = 'all' | 'excellent' | 'good' | 'average' | 'needs_improvement';

export function ClassDetailView({ classId, className, onBack, onImportStudents }: ClassDetailViewProps) {
  const { session } = useSession();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [filterLevel, setFilterLevel] = useState<FilterLevel>('all');
  const [ageRange, setAgeRange] = useState({ min: '', max: '' });
  const [showTopPerformers, setShowTopPerformers] = useState(false);

  const loadClassStudents = async () => {
    try {
      setLoading(true);
      
      // Check if we should use mock data
      const useMockData = process.env.NEXT_PUBLIC_USE_MOCKS === 'true' || !session?.token;
      
      if (useMockData) {
        // Mock data for testing
        const mockStudents: Student[] = [
          {
            id: 'student-1',
            fullName: 'สมชาย ใจดี',
            email: 'somchai@example.com',
            age: 20,
            gender: 'male',
            latestBMI: 22.5,
            testResults: {
              bmi: 22.5,
              bodyFat: 15.2,
              muscleMass: 45.8,
              overallScore: 85,
              lastTestDate: '2024-12-01'
            },
            performanceLevel: 'excellent'
          },
          {
            id: 'student-2',
            fullName: 'สมหญิง สวยดี',
            email: 'somying@example.com',
            age: 19,
            gender: 'female',
            latestBMI: 21.8,
            testResults: {
              bmi: 21.8,
              bodyFat: 22.1,
              muscleMass: 35.5,
              overallScore: 78,
              lastTestDate: '2024-11-28'
            },
            performanceLevel: 'good'
          },
          {
            id: 'student-3',
            fullName: 'วิทยา เก่งมาก',
            email: 'witaya@example.com',
            age: 21,
            gender: 'male',
            latestBMI: 24.2,
            testResults: {
              bmi: 24.2,
              bodyFat: 18.5,
              muscleMass: 42.3,
              overallScore: 72,
              lastTestDate: '2024-11-25'
            },
            performanceLevel: 'average'
          },
          {
            id: 'student-4',
            fullName: 'สุภา ขยันมาก',
            email: 'supha@example.com',
            age: 22,
            gender: 'female',
            latestBMI: 25.8,
            testResults: {
              bmi: 25.8,
              bodyFat: 28.3,
              muscleMass: 32.1,
              overallScore: 65,
              lastTestDate: '2024-11-20'
            },
            performanceLevel: 'needs_improvement'
          },
          {
            id: 'student-5',
            fullName: 'กิตติ แข็งแกร่ง',
            email: 'kitti@example.com',
            age: 20,
            gender: 'male',
            latestBMI: 23.1,
            testResults: {
              bmi: 23.1,
              bodyFat: 12.8,
              muscleMass: 48.2,
              overallScore: 92,
              lastTestDate: '2024-12-03'
            },
            performanceLevel: 'excellent'
          }
        ];
        setStudents(mockStudents);
      } else if (session?.token) {
        const data = await api.getClassStudents(session.token, classId);
        setStudents(data.students || []);
      }
    } catch (error) {
      console.error('Error loading class students:', error);
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  // Calculate class averages and statistics
  const classStats = useMemo(() => {
    const studentsWithResults = students.filter(s => s.testResults);
    
    if (studentsWithResults.length === 0) {
      return {
        averageBMI: 0,
        averageBodyFat: 0,
        averageMuscleMass: 0,
        averageOverallScore: 0,
        totalTests: 0,
        bestPerformer: null,
        worstPerformer: null,
        averageAge: 0
      };
    }

    const totalBMI = studentsWithResults.reduce((sum, s) => sum + (s.testResults?.bmi || 0), 0);
    const totalBodyFat = studentsWithResults.reduce((sum, s) => sum + (s.testResults?.bodyFat || 0), 0);
    const totalMuscleMass = studentsWithResults.reduce((sum, s) => sum + (s.testResults?.muscleMass || 0), 0);
    const totalOverallScore = studentsWithResults.reduce((sum, s) => sum + (s.testResults?.overallScore || 0), 0);
    const totalAge = students.reduce((sum, s) => sum + s.age, 0);

    const bestPerformer = studentsWithResults.reduce((best, current) => 
      (current.testResults?.overallScore || 0) > (best.testResults?.overallScore || 0) ? current : best
    );

    const worstPerformer = studentsWithResults.reduce((worst, current) => 
      (current.testResults?.overallScore || 0) < (worst.testResults?.overallScore || 0) ? current : worst
    );

    return {
      averageBMI: Math.round((totalBMI / studentsWithResults.length) * 10) / 10,
      averageBodyFat: Math.round((totalBodyFat / studentsWithResults.length) * 10) / 10,
      averageMuscleMass: Math.round((totalMuscleMass / studentsWithResults.length) * 10) / 10,
      averageOverallScore: Math.round(totalOverallScore / studentsWithResults.length),
      totalTests: studentsWithResults.length,
      bestPerformer,
      worstPerformer,
      averageAge: Math.round(totalAge / students.length)
    };
  }, [students]);

  // Filtered and sorted students
  const filteredAndSortedStudents = useMemo(() => {
    let filtered = students.filter(student => {
      // Search filter
      const matchesSearch = student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          student.email.toLowerCase().includes(searchTerm.toLowerCase());
      
      // Performance level filter
      const matchesLevel = filterLevel === 'all' || student.performanceLevel === filterLevel;
      
      // Age range filter
      const matchesAge = (!ageRange.min || student.age >= parseInt(ageRange.min)) &&
                        (!ageRange.max || student.age <= parseInt(ageRange.max));
      
      return matchesSearch && matchesLevel && matchesAge;
    });

    // Top performers filter
    if (showTopPerformers) {
      filtered = filtered.filter(student => 
        student.performanceLevel === 'excellent' || 
        (student.testResults?.overallScore || 0) >= 80
      );
    }

    // Sort
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortField) {
        case 'name':
          aValue = a.fullName;
          bValue = b.fullName;
          break;
        case 'age':
          aValue = a.age;
          bValue = b.age;
          break;
        case 'bmi':
          aValue = a.testResults?.bmi || 0;
          bValue = b.testResults?.bmi || 0;
          break;
        case 'bodyFat':
          aValue = a.testResults?.bodyFat || 0;
          bValue = b.testResults?.bodyFat || 0;
          break;
        case 'muscleMass':
          aValue = a.testResults?.muscleMass || 0;
          bValue = b.testResults?.muscleMass || 0;
          break;
        case 'overallScore':
          aValue = a.testResults?.overallScore || 0;
          bValue = b.testResults?.overallScore || 0;
          break;
        case 'lastTest':
          aValue = new Date(a.testResults?.lastTestDate || 0);
          bValue = new Date(b.testResults?.lastTestDate || 0);
          break;
        default:
          aValue = a.fullName;
          bValue = b.fullName;
      }

      if (typeof aValue === 'string') {
        const comparison = aValue.localeCompare(bValue);
        return sortDirection === 'asc' ? comparison : -comparison;
      } else {
        const comparison = aValue - bValue;
        return sortDirection === 'asc' ? comparison : -comparison;
      }
    });

    return filtered;
  }, [students, searchTerm, sortField, sortDirection, filterLevel, ageRange, showTopPerformers]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const getPerformanceBadge = (level: string) => {
    const badges = {
      excellent: { label: 'ยอดเยี่ยม', className: 'bg-green-100 text-green-800', icon: Trophy },
      good: { label: 'ดี', className: 'bg-blue-100 text-blue-800', icon: Medal },
      average: { label: 'ปานกลาง', className: 'bg-yellow-100 text-yellow-800', icon: Star },
      needs_improvement: { label: 'ต้องพัฒนา', className: 'bg-red-100 text-red-800', icon: TrendingDown }
    };
    
    const badge = badges[level as keyof typeof badges] || badges.average;
    const Icon = badge.icon;
    
    return (
      <Badge className={badge.className}>
        <Icon className="h-3 w-3 mr-1" />
        {badge.label}
      </Badge>
    );
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="h-4 w-4" />;
    return sortDirection === 'asc' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />;
  };

  const exportData = () => {
    const csvContent = [
      // Header for summary statistics
      ['=== สรุปสถิติกลุ่มเรียน ' + className + ' ==='],
      [''],
      ['ข้อมูลเฉลี่ย', 'ค่า', 'หน่วย'],
      ['BMI เฉลี่ย', classStats.averageBMI.toString(), ''],
      ['คะแนนรวมเฉลี่ย', classStats.averageOverallScore.toString(), 'คะแนน'],
      ['ไขมันเฉลี่ย', classStats.averageBodyFat.toString(), '%'],
      ['กล้ามเนื้อเฉลี่ย', classStats.averageMuscleMass.toString(), 'kg'],
      ['อายุเฉลี่ย', classStats.averageAge.toString(), 'ปี'],
      [''],
      ['สถิติระดับผลงาน', 'จำนวน', 'คน'],
      ['ยอดเยี่ยม', students.filter(s => s.performanceLevel === 'excellent').length.toString(), 'คน'],
      ['ดี', students.filter(s => s.performanceLevel === 'good').length.toString(), 'คน'], 
      ['ปานกลาง', students.filter(s => s.performanceLevel === 'average').length.toString(), 'คน'],
      ['ต้องพัฒนา', students.filter(s => s.performanceLevel === 'needs_improvement').length.toString(), 'คน'],
      [''],
      ['นักเรียนที่โดดเด่น'],
      ['นักเรียนที่มีผลงานดีที่สุด', classStats.bestPerformer?.fullName || '-', 'คะแนน: ' + (classStats.bestPerformer?.testResults?.overallScore || '-')],
      ['นักเรียนที่ต้องช่วยเหลือ', classStats.worstPerformer?.fullName || '-', 'คะแนน: ' + (classStats.worstPerformer?.testResults?.overallScore || '-')],
      [''],
      ['=== รายชื่อนักเรียนทั้งหมด ==='],
      [''],
      // Header for student data
      ['ชื่อ-สกุล', 'อีเมล', 'อายุ', 'เพศ', 'BMI', 'ไขมัน(%)', 'กล้ามเนื้อ(kg)', 'คะแนนรวม', 'ระดับผลงาน', 'วันที่ทดสอบล่าสุด'],
      // Student data
      ...filteredAndSortedStudents.map(student => [
        student.fullName,
        student.email,
        student.age.toString(),
        student.gender === 'male' ? 'ชาย' : 'หญิง',
        student.testResults?.bmi?.toFixed(1) || '-',
        student.testResults?.bodyFat?.toFixed(1) || '-',
        student.testResults?.muscleMass?.toFixed(1) || '-',
        student.testResults?.overallScore?.toString() || '-',
        getPerformanceBadge(student.performanceLevel).props.children[1],
        student.testResults?.lastTestDate || '-'
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${className}_รายงานสถิติและรายชื่อนักเรียน.csv`;
    link.click();
  };

  useEffect(() => {
    loadClassStudents();
  }, [classId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">กำลังโหลดข้อมูลนักเรียน...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Button variant="ghost" onClick={onBack} className="mb-2">
            ← กลับ
          </Button>
          <h1 className="text-3xl font-bold text-gray-900">{className}</h1>
          <p className="text-gray-600">จำนวนนักเรียน: {students.length} คน</p>
        </div>
        <div className="flex gap-2">
          {onImportStudents && (
            <Button onClick={() => onImportStudents(classId)}>
              <Upload className="h-4 w-4 mr-2" />
              นำเข้านักเรียน
            </Button>
          )}
          <Button onClick={exportData} variant="secondary">
            <Download className="h-4 w-4 mr-2" />
            ส่งออกข้อมูล
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Trophy className="h-8 w-8 text-green-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">ยอดเยี่ยม</p>
                <p className="text-2xl font-bold text-green-600">
                  {students.filter(s => s.performanceLevel === 'excellent').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Medal className="h-8 w-8 text-blue-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">ดี</p>
                <p className="text-2xl font-bold text-blue-600">
                  {students.filter(s => s.performanceLevel === 'good').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Star className="h-8 w-8 text-yellow-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">ปานกลาง</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {students.filter(s => s.performanceLevel === 'average').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <TrendingDown className="h-8 w-8 text-red-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">ต้องพัฒนา</p>
                <p className="text-2xl font-bold text-red-600">
                  {students.filter(s => s.performanceLevel === 'needs_improvement').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Class Averages and Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-600" />
              ค่าเฉลี่ยของกลุ่มเรียน
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-gray-600">BMI เฉลี่ย</p>
                <p className="text-2xl font-bold text-blue-600">{classStats.averageBMI}</p>
                <p className="text-xs text-gray-500">
                  {classStats.averageBMI < 18.5 ? 'ผอมเกินไป' :
                   classStats.averageBMI <= 24.9 ? 'ปกติ' :
                   classStats.averageBMI <= 29.9 ? 'เกินหน่วย' : 'อ้วน'}
                </p>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <p className="text-sm text-gray-600">คะแนนรวมเฉลี่ย</p>
                <p className="text-2xl font-bold text-green-600">{classStats.averageOverallScore}</p>
                <p className="text-xs text-gray-500">
                  {classStats.averageOverallScore >= 90 ? 'ยอดเยี่ยม' :
                   classStats.averageOverallScore >= 80 ? 'ดี' :
                   classStats.averageOverallScore >= 70 ? 'ปานกลาง' : 'ต้องพัฒนา'}
                </p>
              </div>
              <div className="text-center p-3 bg-yellow-50 rounded-lg">
                <p className="text-sm text-gray-600">ไขมันเฉลี่ย</p>
                <p className="text-2xl font-bold text-yellow-600">{classStats.averageBodyFat}%</p>
                <p className="text-xs text-gray-500">องค์ประกอบร่างกาย</p>
              </div>
              <div className="text-center p-3 bg-purple-50 rounded-lg">
                <p className="text-sm text-gray-600">กล้ามเนื้อเฉลี่ย</p>
                <p className="text-2xl font-bold text-purple-600">{classStats.averageMuscleMass} kg</p>
                <p className="text-xs text-gray-500">มวลกล้ามเนื้อ</p>
              </div>
            </div>
            <div className="pt-2 border-t">
              <div className="flex justify-between text-sm text-gray-600">
                <span>จำนวนนักเรียนที่ทดสอบแล้ว: <strong>{classStats.totalTests}</strong> คน</span>
                <span>อายุเฉลี่ย: <strong>{classStats.averageAge}</strong> ปี</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Medal className="h-5 w-5 text-amber-600" />
              นักเรียนที่โดดเด่น
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {classStats.bestPerformer && (
              <div className="p-3 bg-green-50 rounded-lg border-l-4 border-green-500">
                <div className="flex items-center gap-2 mb-2">
                  <Trophy className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium text-green-800">นักเรียนที่มีผลงานดีที่สุด</span>
                </div>
                <p className="font-bold text-green-900">{classStats.bestPerformer.fullName}</p>
                <p className="text-sm text-green-700">
                  คะแนน: {classStats.bestPerformer.testResults?.overallScore} | 
                  BMI: {classStats.bestPerformer.testResults?.bmi}
                </p>
              </div>
            )}
            
            {classStats.worstPerformer && classStats.bestPerformer?.id !== classStats.worstPerformer.id && (
              <div className="p-3 bg-red-50 rounded-lg border-l-4 border-red-500">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingDown className="h-4 w-4 text-red-600" />
                  <span className="text-sm font-medium text-red-800">นักเรียนที่ต้องช่วยเหลือ</span>
                </div>
                <p className="font-bold text-red-900">{classStats.worstPerformer.fullName}</p>
                <p className="text-sm text-red-700">
                  คะแนน: {classStats.worstPerformer.testResults?.overallScore} | 
                  BMI: {classStats.worstPerformer.testResults?.bmi}
                </p>
              </div>
            )}

            <div className="p-3 bg-blue-50 rounded-lg">
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-1">แนวโน้มของกลุ่ม</p>
                <div className="flex justify-center items-center gap-2">
                  {classStats.averageOverallScore >= 80 ? (
                    <>
                      <TrendingUp className="h-5 w-5 text-green-600" />
                      <span className="text-green-600 font-medium">กลุ่มมีผลงานดี</span>
                    </>
                  ) : classStats.averageOverallScore >= 70 ? (
                    <>
                      <ArrowUpDown className="h-5 w-5 text-yellow-600" />
                      <span className="text-yellow-600 font-medium">กลุ่มมีผลงานปานกลาง</span>
                    </>
                  ) : (
                    <>
                      <TrendingDown className="h-5 w-5 text-red-600" />
                      <span className="text-red-600 font-medium">กลุ่มต้องได้รับการช่วยเหลือ</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            กรองและค้นหาข้อมูล
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="ค้นหาชื่อหรืออีเมล..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Performance Level Filter */}
            <Select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value as FilterLevel)}>
              <option value="all">ทุกระดับ</option>
              <option value="excellent">ยอดเยี่ยม</option>
              <option value="good">ดี</option>
              <option value="average">ปานกลาง</option>
              <option value="needs_improvement">ต้องพัฒนา</option>
            </Select>

            {/* Age Range */}
            <div className="flex gap-2">
              <Input
                type="number"
                placeholder="อายุต่ำสุด"
                value={ageRange.min}
                onChange={(e) => setAgeRange(prev => ({ ...prev, min: e.target.value }))}
              />
              <Input
                type="number"
                placeholder="อายุสูงสุด"
                value={ageRange.max}
                onChange={(e) => setAgeRange(prev => ({ ...prev, max: e.target.value }))}
              />
            </div>

            {/* Top Performers Toggle */}
            <Button
              variant={showTopPerformers ? "primary" : "secondary"}
              onClick={() => setShowTopPerformers(!showTopPerformers)}
            >
              {showTopPerformers && <Eye className="h-4 w-4 mr-2" />}
              นักเรียนยอดเยี่ยม
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <Card>
        <CardHeader>
          <CardTitle>
            รายชื่อนักเรียน ({filteredAndSortedStudents.length} คน)
          </CardTitle>
          <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg">
            <div className="font-medium mb-1">💡 คำอธิบายการเปรียบเทียบ:</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
              <div>• ตัวเลขเล็กๆ แสดงความแตกต่างจากค่าเฉลี่ยกลุ่ม</div>
              <div>• <span className="bg-green-100 text-green-700 px-1 rounded">เขียว</span> = ดีกว่าเฉลี่ย</div>
              <div>• <span className="bg-red-100 text-red-700 px-1 rounded">แดง</span> = ต่ำกว่าเฉลี่ย</div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredAndSortedStudents.length === 0 ? (
            <div className="text-center py-8">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600">ไม่พบข้อมูลนักเรียนที่ตรงกับเงื่อนไข</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3">
                      <Button variant="ghost" size="sm" onClick={() => handleSort('name')} className="flex items-center gap-1">
                        ชื่อ-สกุล {getSortIcon('name')}
                      </Button>
                    </th>
                    <th className="text-left p-3">
                      <Button variant="ghost" size="sm" onClick={() => handleSort('age')} className="flex items-center gap-1">
                        อายุ {getSortIcon('age')}
                      </Button>
                    </th>
                    <th className="text-left p-3">
                      <Button variant="ghost" size="sm" onClick={() => handleSort('bmi')} className="flex items-center gap-1">
                        BMI {getSortIcon('bmi')}
                      </Button>
                    </th>
                    <th className="text-left p-3">
                      <Button variant="ghost" size="sm" onClick={() => handleSort('bodyFat')} className="flex items-center gap-1">
                        ไขมัน(%) {getSortIcon('bodyFat')}
                      </Button>
                    </th>
                    <th className="text-left p-3">
                      <Button variant="ghost" size="sm" onClick={() => handleSort('muscleMass')} className="flex items-center gap-1">
                        กล้ามเนื้อ(kg) {getSortIcon('muscleMass')}
                      </Button>
                    </th>
                    <th className="text-left p-3">
                      <Button variant="ghost" size="sm" onClick={() => handleSort('overallScore')} className="flex items-center gap-1">
                        คะแนนรวม {getSortIcon('overallScore')}
                      </Button>
                    </th>
                    <th className="text-left p-3">ระดับผลงาน</th>
                    <th className="text-left p-3">
                      <Button variant="ghost" size="sm" onClick={() => handleSort('lastTest')} className="flex items-center gap-1">
                        ทดสอบล่าสุด {getSortIcon('lastTest')}
                      </Button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAndSortedStudents.map((student) => (
                    <tr key={student.id} className="border-b hover:bg-gray-50">
                      <td className="p-3">
                        <div>
                          <div className="font-medium">{student.fullName}</div>
                          <div className="text-gray-500 text-xs">{student.email}</div>
                        </div>
                      </td>
                      <td className="p-3">{student.age} ปี</td>
                      <td className="p-3">
                        {student.testResults?.bmi ? (
                          <div className="flex items-center gap-2">
                            <span className={`font-medium ${
                              student.testResults.bmi < 18.5 ? 'text-blue-600' :
                              student.testResults.bmi <= 24.9 ? 'text-green-600' :
                              student.testResults.bmi <= 29.9 ? 'text-yellow-600' : 'text-red-600'
                            }`}>
                              {student.testResults.bmi.toFixed(1)}
                            </span>
                            {classStats.averageBMI > 0 && (
                              <span className={`text-xs px-1 py-0.5 rounded ${
                                student.testResults.bmi > classStats.averageBMI + 1 ? 'bg-red-100 text-red-700' :
                                student.testResults.bmi < classStats.averageBMI - 1 ? 'bg-blue-100 text-blue-700' :
                                'bg-gray-100 text-gray-600'
                              }`}>
                                {student.testResults.bmi > classStats.averageBMI ? '+' : ''}
                                {(student.testResults.bmi - classStats.averageBMI).toFixed(1)}
                              </span>
                            )}
                          </div>
                        ) : '-'}
                      </td>
                      <td className="p-3">
                        {student.testResults?.bodyFat ? (
                          <div className="flex items-center gap-2">
                            <span>{student.testResults.bodyFat.toFixed(1)}%</span>
                            {classStats.averageBodyFat > 0 && (
                              <span className={`text-xs px-1 py-0.5 rounded ${
                                student.testResults.bodyFat > classStats.averageBodyFat + 2 ? 'bg-red-100 text-red-700' :
                                student.testResults.bodyFat < classStats.averageBodyFat - 2 ? 'bg-green-100 text-green-700' :
                                'bg-gray-100 text-gray-600'
                              }`}>
                                {student.testResults.bodyFat > classStats.averageBodyFat ? '+' : ''}
                                {(student.testResults.bodyFat - classStats.averageBodyFat).toFixed(1)}%
                              </span>
                            )}
                          </div>
                        ) : '-'}
                      </td>
                      <td className="p-3">
                        {student.testResults?.muscleMass ? (
                          <div className="flex items-center gap-2">
                            <span>{student.testResults.muscleMass.toFixed(1)} kg</span>
                            {classStats.averageMuscleMass > 0 && (
                              <span className={`text-xs px-1 py-0.5 rounded ${
                                student.testResults.muscleMass > classStats.averageMuscleMass + 2 ? 'bg-green-100 text-green-700' :
                                student.testResults.muscleMass < classStats.averageMuscleMass - 2 ? 'bg-red-100 text-red-700' :
                                'bg-gray-100 text-gray-600'
                              }`}>
                                {student.testResults.muscleMass > classStats.averageMuscleMass ? '+' : ''}
                                {(student.testResults.muscleMass - classStats.averageMuscleMass).toFixed(1)}
                              </span>
                            )}
                          </div>
                        ) : '-'}
                      </td>
                      <td className="p-3">
                        {student.testResults?.overallScore ? (
                          <div className="flex items-center gap-2">
                            <span className="font-bold">{student.testResults.overallScore}</span>
                            {student.testResults.overallScore >= 80 && <TrendingUp className="h-4 w-4 text-green-600" />}
                            {classStats.averageOverallScore > 0 && (
                              <span className={`text-xs px-1 py-0.5 rounded ${
                                student.testResults.overallScore > classStats.averageOverallScore + 5 ? 'bg-green-100 text-green-700' :
                                student.testResults.overallScore < classStats.averageOverallScore - 5 ? 'bg-red-100 text-red-700' :
                                'bg-gray-100 text-gray-600'
                              }`}>
                                {student.testResults.overallScore > classStats.averageOverallScore ? '+' : ''}
                                {Math.round(student.testResults.overallScore - classStats.averageOverallScore)}
                              </span>
                            )}
                          </div>
                        ) : '-'}
                      </td>
                      <td className="p-3">
                        {getPerformanceBadge(student.performanceLevel)}
                      </td>
                      <td className="p-3 text-gray-600">
                        {student.testResults?.lastTestDate || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}