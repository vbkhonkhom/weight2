"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Save, 
  X, 
  Ruler,
  Activity,
  Target,
  Users,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { useSession } from '@/providers/session-provider';
import { api } from '@/lib/api';

interface Standard {
  id: string;
  testType: "bmi" | "flexibility" | "strength" | "endurance" | "sit_and_reach" | "hand_grip" | "chair_stand" | "step_up";
  ageGroup: string;
  gender: "male" | "female";
  excellent: { min: number; max: number };
  good: { min: number; max: number };
  average: { min: number; max: number };
  belowAverage: { min: number; max: number };
  poor: { min: number; max: number };
  unit: string;
  description: string;
}

interface PerformanceRange {
  min: number;
  max: number;
}

interface StandardsManagementProps {
  onBack: () => void;
}

export function StandardsManagement({ onBack }: StandardsManagementProps) {
  const { session } = useSession();
  const [standards, setStandards] = useState<Standard[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState<Partial<Standard>>({});
  const [filter, setFilter] = useState({ testType: 'all', gender: 'all', ageGroup: 'all' });

  const testTypes = [
    { value: 'bmi', label: 'BMI (ดัชนีมวลกาย)', icon: Activity },
    { value: 'flexibility', label: 'ความยืดหยุ่น', icon: Target },
    { value: 'strength', label: 'ความแข็งแรง', icon: Target },
    { value: 'endurance', label: 'ความอดทน', icon: Target },
    { value: 'sit_and_reach', label: 'นั่งงอตัวเอื้อมไปข้างหน้า', icon: Target },
    { value: 'hand_grip', label: 'การบีบมือ', icon: Target },
    { value: 'chair_stand', label: 'ยืนนั่งจากเก้าอี้', icon: Target },
    { value: 'step_up', label: 'ขึ้นลงแท่น', icon: Target }
  ];

  const ageGroups = ['10-15', '16-20', '21-30', '31-40', '41-50', '51-60', '60+'];

  const loadStandards = async () => {
    try {
      setLoading(true);
      
      // Check if we should use mock data
      const useMockData = process.env.NEXT_PUBLIC_USE_MOCKS === 'true' || !session?.token;
      
      if (useMockData) {
        // Mock standards data
        const mockStandards: Standard[] = [
          {
            id: "bmi-18-25-male",
            testType: "bmi",
            ageGroup: "18-25",
            gender: "male",
            excellent: { min: 18.5, max: 22.9 },
            good: { min: 23.0, max: 24.9 },
            average: { min: 25.0, max: 29.9 },
            belowAverage: { min: 30.0, max: 34.9 },
            poor: { min: 35.0, max: 999 },
            unit: "kg/m²",
            description: "ดัชนีมวลกายสำหรับชายอายุ 18-25 ปี"
          },
          {
            id: "bmi-18-25-female",
            testType: "bmi",
            ageGroup: "18-25",
            gender: "female",
            excellent: { min: 18.5, max: 22.9 },
            good: { min: 23.0, max: 24.9 },
            average: { min: 25.0, max: 29.9 },
            belowAverage: { min: 30.0, max: 34.9 },
            poor: { min: 35.0, max: 999 },
            unit: "kg/m²",
            description: "ดัชนีมวลกายสำหรับหญิงอายุ 18-25 ปี"
          },
          {
            id: "flexibility-18-25-male",
            testType: "sit_and_reach",
            ageGroup: "18-25",
            gender: "male",
            excellent: { min: 20, max: 999 },
            good: { min: 15, max: 19 },
            average: { min: 10, max: 14 },
            belowAverage: { min: 5, max: 9 },
            poor: { min: 0, max: 4 },
            unit: "cm",
            description: "การนั่งงอตัวเอื้อมไปข้างหน้าสำหรับชายอายุ 18-25 ปี"
          }
        ];
        setStandards(mockStandards);
      } else if (session?.token) {
        const data = await api.listStandards(session.token);
        // Convert StandardRow to Standard format if needed
        // For now, just use mock data until we implement proper conversion
        setStandards([]);
      }
    } catch (error) {
      console.error('Error loading standards:', error);
      setStandards([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredStandards = standards.filter(standard => {
    const matchesTestType = filter.testType === 'all' || standard.testType === filter.testType;
    const matchesGender = filter.gender === 'all' || standard.gender === filter.gender;
    const matchesAgeGroup = filter.ageGroup === 'all' || standard.ageGroup === filter.ageGroup;
    return matchesTestType && matchesGender && matchesAgeGroup;
  });

  const handleEdit = (standard: Standard) => {
    setEditing(standard.id);
    setFormData(standard);
  };

  const handleCreate = () => {
    setCreating(true);
    setFormData({
      testType: 'bmi',
      gender: 'male',
      ageGroup: '18-25',
      excellent: { min: 0, max: 0 },
      good: { min: 0, max: 0 },
      average: { min: 0, max: 0 },
      belowAverage: { min: 0, max: 0 },
      poor: { min: 0, max: 0 },
      unit: '',
      description: ''
    });
  };

  const handleSave = async () => {
    try {
      if (!formData.testType || !formData.gender || !formData.ageGroup) {
        alert('กรุณากรอกข้อมูลให้ครบถ้วน');
        return;
      }

      // Check if we should use mock data
      const useMockData = process.env.NEXT_PUBLIC_USE_MOCKS === 'true' || !session?.token;
      
      if (useMockData) {
        // Mock behavior
        if (creating) {
          const newStandard = {
            ...formData,
            id: `${formData.testType}-${formData.ageGroup}-${formData.gender}-${Date.now()}`
          } as Standard;
          setStandards(prev => [...prev, newStandard]);
          setCreating(false);
        } else if (editing) {
          setStandards(prev => prev.map(s => s.id === editing ? { ...formData, id: editing } as Standard : s));
          setEditing(null);
        }
      } else if (session?.token) {
        // Real API calls
        if (creating) {
          const result = await api.createStandard(session.token, formData);
          if (result.success) {
            await loadStandards(); // Reload data
            setCreating(false);
          }
        } else if (editing) {
          const result = await api.updateStandard(session.token, { ...formData, id: editing });
          if (result.success) {
            await loadStandards(); // Reload data  
            setEditing(null);
          }
        }
      }

      setFormData({});
      
    } catch (error) {
      console.error('Error saving standard:', error);
      alert('ไม่สามารถบันทึกข้อมูลได้: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  };

  const handleCancel = () => {
    setEditing(null);
    setCreating(false);
    setFormData({});
  };

  const handleDelete = async (id: string) => {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะลบเกณฑ์นี้?')) return;
    
    try {
      // Check if we should use mock data
      const useMockData = process.env.NEXT_PUBLIC_USE_MOCKS === 'true' || !session?.token;
      
      if (useMockData) {
        // Mock behavior
        setStandards(prev => prev.filter(s => s.id !== id));
      } else if (session?.token) {
        // Real API call
        const result = await api.deleteStandard(session.token, id);
        if (result.success) {
          await loadStandards(); // Reload data
        }
      }
    } catch (error) {
      console.error('Error deleting standard:', error);
      alert('ไม่สามารถลบข้อมูลได้: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  };

  const getTestTypeLabel = (testType: string) => {
    const type = testTypes.find(t => t.value === testType);
    return type ? type.label : testType;
  };

  const getPerformanceBadge = (level: string) => {
    const badges = {
      excellent: { label: 'ยอดเยี่ยม', className: 'bg-green-100 text-green-800' },
      good: { label: 'ดี', className: 'bg-blue-100 text-blue-800' },
      average: { label: 'ปานกลาง', className: 'bg-yellow-100 text-yellow-800' },
      belowAverage: { label: 'ต่ำกว่าเฉลี่ย', className: 'bg-orange-100 text-orange-800' },
      poor: { label: 'ต้องปรับปรุง', className: 'bg-red-100 text-red-800' }
    };
    
    const badge = badges[level as keyof typeof badges];
    return badge ? <Badge className={badge.className}>{badge.label}</Badge> : null;
  };

  useEffect(() => {
    loadStandards();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">กำลังโหลดข้อมูลเกณฑ์...</p>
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
          <h1 className="text-3xl font-bold text-gray-900">จัดการเกณฑ์สมรรถภาพ</h1>
          <p className="text-gray-600">กำหนดและแก้ไขเกณฑ์การประเมินสมรรถภาพทางกาย</p>
        </div>
        <Button onClick={handleCreate} disabled={creating || editing !== null}>
          <Plus className="h-4 w-4 mr-2" />
          เพิ่มเกณฑ์ใหม่
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            กรองข้อมูล
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">ประเภทการทดสอบ</label>
              <Select 
                value={filter.testType} 
                onChange={(e) => setFilter(prev => ({ ...prev, testType: e.target.value }))}
              >
                <option value="all">ทั้งหมด</option>
                {testTypes.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">เพศ</label>
              <Select 
                value={filter.gender} 
                onChange={(e) => setFilter(prev => ({ ...prev, gender: e.target.value }))}
              >
                <option value="all">ทั้งหมด</option>
                <option value="male">ชาย</option>
                <option value="female">หญิง</option>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">ช่วงอายุ</label>
              <Select 
                value={filter.ageGroup} 
                onChange={(e) => setFilter(prev => ({ ...prev, ageGroup: e.target.value }))}
              >
                <option value="all">ทั้งหมด</option>
                {ageGroups.map(age => (
                  <option key={age} value={age}>{age} ปี</option>
                ))}
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Create/Edit Form */}
      {(creating || editing) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5" />
              {creating ? 'เพิ่มเกณฑ์ใหม่' : 'แก้ไขเกณฑ์'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">ประเภทการทดสอบ</label>
                <Select 
                  value={formData.testType || ''} 
                  onChange={(e) => setFormData(prev => ({ ...prev, testType: e.target.value as any }))}
                >
                  {testTypes.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">เพศ</label>
                <Select 
                  value={formData.gender || ''} 
                  onChange={(e) => setFormData(prev => ({ ...prev, gender: e.target.value as any }))}
                >
                  <option value="male">ชาย</option>
                  <option value="female">หญิง</option>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">ช่วงอายุ</label>
                <Select 
                  value={formData.ageGroup || ''} 
                  onChange={(e) => setFormData(prev => ({ ...prev, ageGroup: e.target.value }))}
                >
                  {ageGroups.map(age => (
                    <option key={age} value={age}>{age} ปี</option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">หน่วย</label>
                <Input 
                  value={formData.unit || ''} 
                  onChange={(e) => setFormData(prev => ({ ...prev, unit: e.target.value }))}
                  placeholder="เช่น kg/m², cm, kg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">คำอธิบาย</label>
                <Input 
                  value={formData.description || ''} 
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="คำอธิบายเกณฑ์"
                />
              </div>
            </div>

            {/* Performance Levels */}
            <div className="space-y-3">
              <h3 className="text-lg font-medium">ช่วงคะแนนตามระดับ</h3>
              {['excellent', 'good', 'average', 'belowAverage', 'poor'].map((level) => (
                <div key={level} className="grid grid-cols-1 md:grid-cols-3 gap-2 items-center p-3 border rounded-lg">
                  <div className="flex items-center gap-2">
                    {getPerformanceBadge(level)}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm">ต่ำสุด:</span>
                    <Input 
                      type="number" 
                      step="0.1"
                      value={(formData[level as keyof Standard] as PerformanceRange)?.min || 0} 
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        [level]: { 
                          ...(prev[level as keyof Standard] as PerformanceRange), 
                          min: parseFloat(e.target.value) || 0 
                        } 
                      }))}
                      className="w-20"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm">สูงสุด:</span>
                    <Input 
                      type="number" 
                      step="0.1"
                      value={(formData[level as keyof Standard] as PerformanceRange)?.max || 0} 
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        [level]: { 
                          ...(prev[level as keyof Standard] as PerformanceRange), 
                          max: parseFloat(e.target.value) || 0 
                        } 
                      }))}
                      className="w-20"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <Button onClick={handleSave}>
                <Save className="h-4 w-4 mr-2" />
                บันทึก
              </Button>
              <Button variant="secondary" onClick={handleCancel}>
                <X className="h-4 w-4 mr-2" />
                ยกเลิก
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Standards List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Ruler className="h-5 w-5" />
            เกณฑ์สมรรถภาพปัจจุบัน ({filteredStandards.length} รายการ)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredStandards.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600">ไม่พบเกณฑ์ที่ตรงกับเงื่อนไข</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredStandards.map((standard) => (
                <div key={standard.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="font-medium text-lg">{getTestTypeLabel(standard.testType)}</h3>
                      <p className="text-sm text-gray-600">
                        {standard.gender === 'male' ? 'ชาย' : 'หญิง'} อายุ {standard.ageGroup} ปี
                      </p>
                      <p className="text-xs text-gray-500">{standard.description}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="secondary" 
                        onClick={() => handleEdit(standard)}
                        disabled={creating || editing !== null}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="secondary" 
                        onClick={() => handleDelete(standard.id)}
                        disabled={creating || editing !== null}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                    {['excellent', 'good', 'average', 'belowAverage', 'poor'].map((level) => (
                      <div key={level} className="text-center p-2 border rounded">
                        {getPerformanceBadge(level)}
                        <p className="text-sm mt-1">
                          {(standard[level as keyof Standard] as PerformanceRange)?.min} - {(standard[level as keyof Standard] as PerformanceRange)?.max} {standard.unit}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}