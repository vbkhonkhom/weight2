"use client";

import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { 
  Upload, 
  Download, 
  X, 
  FileText, 
  Users,
  AlertCircle,
  CheckCircle,
  Trash2,
  Eye,
  EyeOff,
  Plus
} from 'lucide-react';
import { useSession } from '@/providers/session-provider';
import { api } from '@/lib/api';

interface Student {
  fullName: string;
  email: string;
  age?: number;
  gender: 'male' | 'female';
  birthdate?: string;
  row?: number; // For tracking original row in CSV
  errors?: string[];
}

interface ImportStudentsDialogProps {
  classData: {
    id: string;
    className: string;
    classCode: string;
  };
  onClose: () => void;
  onImportComplete: () => void;
}

export function ImportStudentsDialog({ classData, onClose, onImportComplete }: ImportStudentsDialogProps) {
  const { session } = useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [importing, setImporting] = useState(false);
  const [validStudents, setValidStudents] = useState<Student[]>([]);
  const [invalidStudents, setInvalidStudents] = useState<Student[]>([]);
  const [showInvalid, setShowInvalid] = useState(false);
  const [importMode, setImportMode] = useState<'csv' | 'manual'>('csv');

  // Manual entry state
  const [manualStudent, setManualStudent] = useState<Partial<Student>>({
    fullName: '',
    email: '',
    age: undefined,
    gender: 'female',
    birthdate: ''
  });

  const validateStudent = (student: Student): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];

    if (!student.fullName || student.fullName.trim().length < 2) {
      errors.push('ชื่อ-สกุลต้องมีอย่างน้อย 2 ตัวอักษร');
    }

    if (!student.email || !student.email.includes('@')) {
      errors.push('อีเมลไม่ถูกต้อง');
    }

    if (student.age && (student.age < 10 || student.age > 100)) {
      errors.push('อายุต้องอยู่ระหว่าง 10-100 ปี');
    }

    if (!student.gender || !['male', 'female'].includes(student.gender)) {
      errors.push('เพศต้องเป็น male หรือ female');
    }

    return { isValid: errors.length === 0, errors };
  };

  const parseCSV = (csvText: string): Student[] => {
    const lines = csvText.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    
    if (lines.length === 0) return [];

    // ตรวจสอบว่ามี header หรือไม่
    const firstLine = lines[0].toLowerCase();
    const hasHeader = firstLine.includes('ชื่อ') || firstLine.includes('name') || firstLine.includes('email');
    
    const dataLines = hasHeader ? lines.slice(1) : lines;
    
    return dataLines.map((line, index) => {
      const columns = line.split(',').map(col => col.trim().replace(/"/g, ''));
      
      // Expected format: ชื่อ-สกุล, อีเมล, อายุ, เพศ, วันเกิด
      const student: Student = {
        fullName: columns[0] || '',
        email: columns[1] || '',
        age: columns[2] ? parseInt(columns[2]) : undefined,
        gender: (columns[3]?.toLowerCase() === 'male' || columns[3]?.toLowerCase() === 'ชาย') ? 'male' : 'female',
        birthdate: columns[4] || '',
        row: index + (hasHeader ? 2 : 1) // Track original row number
      };

      const validation = validateStudent(student);
      if (!validation.isValid) {
        student.errors = validation.errors;
      }

      return student;
    });
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const csvText = e.target?.result as string;
      const parsedStudents = parseCSV(csvText);
      
      setStudents(parsedStudents);
      
      // แยกนักเรียนที่ valid และ invalid
      const valid = parsedStudents.filter(s => !s.errors || s.errors.length === 0);
      const invalid = parsedStudents.filter(s => s.errors && s.errors.length > 0);
      
      setValidStudents(valid);
      setInvalidStudents(invalid);
    };
    
    reader.readAsText(file, 'UTF-8');
  };

  const handleAddManualStudent = () => {
    if (!manualStudent.fullName || !manualStudent.email) {
      alert('กรุณากรอกชื่อและอีเมลให้ครบถ้วน');
      return;
    }

    const student: Student = {
      fullName: manualStudent.fullName,
      email: manualStudent.email,
      age: manualStudent.age,
      gender: manualStudent.gender || 'female',
      birthdate: manualStudent.birthdate || ''
    };

    const validation = validateStudent(student);
    if (!validation.isValid) {
      alert('ข้อมูลไม่ถูกต้อง: ' + validation.errors.join(', '));
      return;
    }

    setValidStudents(prev => [...prev, student]);
    setManualStudent({
      fullName: '',
      email: '',
      age: undefined,
      gender: 'female',
      birthdate: ''
    });
  };

  const handleImport = async () => {
    if (validStudents.length === 0) {
      alert('ไม่มีนักเรียนที่ถูกต้องให้นำเข้า');
      return;
    }

    setImporting(true);
    
    try {
      // Check if we should use mock data
      const useMockData = process.env.NEXT_PUBLIC_USE_MOCKS === 'true' || !session?.token;
      
      if (useMockData) {
        // Mock delay for demonstration
        await new Promise(resolve => setTimeout(resolve, 2000));
        alert(`นำเข้านักเรียน ${validStudents.length} คนเรียบร้อยแล้ว (Mock)`);
      } else if (session?.token) {
        // Real API call
        const result = await api.importStudents(session.token, {
          classId: classData.id,
          students: validStudents
        });
        
        if (result.success) {
          alert(`นำเข้านักเรียน ${result.imported} คนเรียบร้อยแล้ว`);
        }
      }
      
      onImportComplete();
      onClose();
      
    } catch (error) {
      console.error('Error importing students:', error);
      alert('เกิดข้อผิดพลาดในการนำเข้านักเรียน: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = () => {
    const template = [
      'ชื่อ-สกุล,อีเมล,อายุ,เพศ,วันเกิด',
      'สมชาย ใจดี,somchai@example.com,20,male,2004-01-15',
      'สมหญิง สวยงาม,somying@example.com,19,female,2005-03-22',
      'วิทยา เก่งมาก,witaya@example.com,21,male,2003-07-08'
    ].join('\n');

    const blob = new Blob(['\ufeff' + template], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'template_import_students.csv';
    link.click();
  };

  const removeStudent = (index: number) => {
    setValidStudents(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <CardHeader className="border-b">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                นำเข้ารายชื่อนักเรียน
              </CardTitle>
              <p className="text-sm text-gray-600 mt-1">
                ชั้นเรียน: {classData.className} ({classData.classCode})
              </p>
            </div>
            <Button variant="ghost" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          {/* Import Mode Selection */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium">เลือกวิธีการนำเข้า</h3>
            <div className="flex gap-4">
              <Button 
                variant={importMode === 'csv' ? 'primary' : 'secondary'}
                onClick={() => setImportMode('csv')}
                className="flex items-center gap-2"
              >
                <FileText className="h-4 w-4" />
                นำเข้าจากไฟล์ CSV
              </Button>
              <Button 
                variant={importMode === 'manual' ? 'primary' : 'secondary'}
                onClick={() => setImportMode('manual')}
                className="flex items-center gap-2"
              >
                <Users className="h-4 w-4" />
                เพิ่มทีละคน
              </Button>
            </div>
          </div>

          {/* CSV Import Mode */}
          {importMode === 'csv' && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Button onClick={downloadTemplate} variant="secondary">
                  <Download className="h-4 w-4 mr-2" />
                  ดาวน์โหลดไฟล์ตัวอย่าง
                </Button>
                <span className="text-sm text-gray-500">
                  ดาวน์โหลดไฟล์ตัวอย่างเพื่อดูรูปแบบที่ถูกต้อง
                </span>
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <Button onClick={() => fileInputRef.current?.click()}>
                  <Upload className="h-4 w-4 mr-2" />
                  เลือกไฟล์ CSV
                </Button>
              </div>

              {/* Format Instructions */}
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">รูปแบบไฟล์ CSV:</h4>
                <div className="text-sm text-blue-700 space-y-1">
                  <p>• คอลัมน์ที่ 1: ชื่อ-สกุล (บังคับ)</p>
                  <p>• คอลัมน์ที่ 2: อีเมล (บังคับ)</p>
                  <p>• คอลัมน์ที่ 3: อายุ (ไม่บังคับ)</p>
                  <p>• คอลัมน์ที่ 4: เพศ (male/female หรือ ชาย/หญิง)</p>
                  <p>• คอลัมน์ที่ 5: วันเกิด (รูปแบบ YYYY-MM-DD, ไม่บังคับ)</p>
                </div>
              </div>
            </div>
          )}

          {/* Manual Entry Mode */}
          {importMode === 'manual' && (
            <div className="space-y-4">
              <h3 className="text-lg font-medium">เพิ่มนักเรียนทีละคน</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-lg">
                <div>
                  <label className="block text-sm font-medium mb-1">ชื่อ-สกุล *</label>
                  <Input
                    value={manualStudent.fullName || ''}
                    onChange={(e) => setManualStudent(prev => ({ ...prev, fullName: e.target.value }))}
                    placeholder="กรอกชื่อ-สกุล"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">อีเมล *</label>
                  <Input
                    type="email"
                    value={manualStudent.email || ''}
                    onChange={(e) => setManualStudent(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="กรอกอีเมล"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">อายุ</label>
                  <Input
                    type="number"
                    min="10"
                    max="100"
                    value={manualStudent.age || ''}
                    onChange={(e) => setManualStudent(prev => ({ ...prev, age: parseInt(e.target.value) || undefined }))}
                    placeholder="กรอกอายุ"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">เพศ</label>
                  <Select
                    value={manualStudent.gender || 'female'}
                    onChange={(e) => setManualStudent(prev => ({ ...prev, gender: e.target.value as 'male' | 'female' }))}
                  >
                    <option value="female">หญิง</option>
                    <option value="male">ชาย</option>
                  </Select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium mb-1">วันเกิด</label>
                  <Input
                    type="date"
                    value={manualStudent.birthdate || ''}
                    onChange={(e) => setManualStudent(prev => ({ ...prev, birthdate: e.target.value }))}
                  />
                </div>
                <div className="md:col-span-2">
                  <Button onClick={handleAddManualStudent}>
                    <Plus className="h-4 w-4 mr-2" />
                    เพิ่มนักเรียน
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Valid Students List */}
          {validStudents.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  นักเรียนที่พร้อมนำเข้า ({validStudents.length} คน)
                </h3>
              </div>
              
              <div className="max-h-48 overflow-y-auto border rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left p-2">ชื่อ-สกุล</th>
                      <th className="text-left p-2">อีเมล</th>
                      <th className="text-left p-2">อายุ</th>
                      <th className="text-left p-2">เพศ</th>
                      <th className="text-left p-2">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {validStudents.map((student, index) => (
                      <tr key={index} className="border-t">
                        <td className="p-2">{student.fullName}</td>
                        <td className="p-2">{student.email}</td>
                        <td className="p-2">{student.age || '-'}</td>
                        <td className="p-2">{student.gender === 'male' ? 'ชาย' : 'หญิง'}</td>
                        <td className="p-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => removeStudent(index)}
                            className="text-red-600"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Invalid Students List */}
          {invalidStudents.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-600" />
                <h3 className="text-lg font-medium text-red-600">
                  ข้อมูลที่มีปัญหา ({invalidStudents.length} รายการ)
                </h3>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowInvalid(!showInvalid)}
                >
                  {showInvalid ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  {showInvalid ? 'ซ่อน' : 'แสดง'}
                </Button>
              </div>
              
              {showInvalid && (
                <div className="max-h-48 overflow-y-auto border rounded-lg border-red-200">
                  <table className="w-full text-sm">
                    <thead className="bg-red-50">
                      <tr>
                        <th className="text-left p-2">แถว</th>
                        <th className="text-left p-2">ข้อมูล</th>
                        <th className="text-left p-2">ปัญหา</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invalidStudents.map((student, index) => (
                        <tr key={index} className="border-t border-red-100">
                          <td className="p-2">{student.row || index + 1}</td>
                          <td className="p-2">
                            {student.fullName} ({student.email})
                          </td>
                          <td className="p-2 text-red-600">
                            {student.errors?.join(', ')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="secondary" onClick={onClose}>
              ยกเลิก
            </Button>
            <Button 
              onClick={handleImport}
              disabled={validStudents.length === 0 || importing}
              loading={importing}
            >
              <Upload className="h-4 w-4 mr-2" />
              นำเข้า {validStudents.length} คน
            </Button>
          </div>
        </CardContent>
      </div>
    </div>
  );
}