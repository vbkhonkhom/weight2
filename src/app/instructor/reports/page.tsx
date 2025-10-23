"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/providers/session-provider";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";
import { Download, FileSpreadsheet, FileText, TrendingUp, Users, Target, HelpCircle, Info } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface ChartData {
  name: string;
  before: number;
  after: number;
  improvement: number;
}

interface ClassStat {
  className: string;
  students: number;
  tested: number;
  avgImprovement: number;
}

interface DistributionData {
  name: string;
  value: number;
  [key: string]: string | number;
}

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6"];

export default function InstructorReportsPage() {
  const router = useRouter();
  const { session, isRestoring } = useSession();
  const [selectedClass, setSelectedClass] = useState<string>("all");
  const [selectedTestType, setSelectedTestType] = useState<string>("all");
  const [loading, setLoading] = useState(false);
  const [helpDialogOpen, setHelpDialogOpen] = useState(false);

  // Mock data - แทนที่ด้วย API calls จริง
  const classes = [
    { id: "class1", name: "PE รุ่น 1/2568" },
    { id: "class2", name: "PE รุ่น 2/2568" },
    { id: "class3", name: "PE รุ่น 3/2568" },
  ];

  const progressData: ChartData[] = [
    { name: "BMI", before: 22.5, after: 21.2, improvement: -5.8 },
    { name: "ความยืดหยุ่น", before: 15, after: 20, improvement: 33.3 },
    { name: "แรงบีบมือ", before: 25, after: 30, improvement: 20 },
    { name: "ลุกนั่ง", before: 20, after: 28, improvement: 40 },
    { name: "ขึ้นบันได", before: 45, after: 55, improvement: 22.2 },
  ];

  const classStats: ClassStat[] = [
    { className: "PE รุ่น 1/2568", students: 35, tested: 32, avgImprovement: 25.5 },
    { className: "PE รุ่น 2/2568", students: 33, tested: 30, avgImprovement: 28.2 },
    { className: "PE รุ่น 3/2568", students: 36, tested: 36, avgImprovement: 22.1 },
  ];

  const evaluationDistribution: DistributionData[] = [
    { name: "ดีมาก", value: 12 },
    { name: "ดี", value: 18 },
    { name: "ปานกลาง", value: 25 },
    { name: "ควรปรับปรุง", value: 15 },
  ];

  useEffect(() => {
    if (isRestoring) return;
    if (!session?.user || session.user.role !== "instructor") {
      router.push("/");
    }
  }, [isRestoring, session, router]);

  const exportToPDF = async () => {
    setLoading(true);
    try {
      const doc = new jsPDF();
      
      // ฟอนต์ไทย - ใช้ default font
      doc.setFont("helvetica");
      
      // Header
      doc.setFontSize(18);
      doc.text("Fitness Test Report", 14, 20);
      doc.setFontSize(12);
      doc.text(`Date: ${new Date().toLocaleDateString("en-US")}`, 14, 28);
      doc.text(`Class: ${selectedClass === "all" ? "All Classes" : classes.find(c => c.id === selectedClass)?.name}`, 14, 35);

      // Progress Table
      doc.setFontSize(14);
      doc.text("Progress by Test Type", 14, 45);
      
      autoTable(doc, {
        startY: 50,
        head: [["Test Type", "Before", "After", "Improvement (%)"]],
        body: progressData.map(item => [
          item.name,
          item.before.toFixed(2),
          item.after.toFixed(2),
          `${item.improvement > 0 ? '+' : ''}${item.improvement.toFixed(1)}%`
        ]),
      });

      // Class Statistics
      const finalY = (doc as any).lastAutoTable.finalY || 50;
      doc.text("Class Statistics", 14, finalY + 15);
      
      autoTable(doc, {
        startY: finalY + 20,
        head: [["Class", "Total Students", "Tested", "Avg Improvement (%)"]],
        body: classStats.map(stat => [
          stat.className,
          stat.students.toString(),
          stat.tested.toString(),
          `${stat.avgImprovement.toFixed(1)}%`
        ]),
      });

      doc.save(`fitness-report-${Date.now()}.pdf`);
    } catch (error) {
      console.error("Export PDF error:", error);
      alert("เกิดข้อผิดพลาดในการ export PDF");
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = () => {
    setLoading(true);
    try {
      const wb = XLSX.utils.book_new();

      // Progress sheet
      const progressSheet = XLSX.utils.json_to_sheet(
        progressData.map(item => ({
          "ประเภทการทดสอบ": item.name,
          "ก่อน": item.before,
          "หลัง": item.after,
          "การพัฒนา (%)": item.improvement,
        }))
      );
      XLSX.utils.book_append_sheet(wb, progressSheet, "ความก้าวหน้า");

      // Class stats sheet
      const classStatsSheet = XLSX.utils.json_to_sheet(
        classStats.map(stat => ({
          "ห้องเรียน": stat.className,
          "จำนวนนักเรียน": stat.students,
          "ทดสอบแล้ว": stat.tested,
          "การพัฒนาเฉลี่ย (%)": stat.avgImprovement,
        }))
      );
      XLSX.utils.book_append_sheet(wb, classStatsSheet, "สถิติห้องเรียน");

      XLSX.writeFile(wb, `fitness-report-${Date.now()}.xlsx`);
    } catch (error) {
      console.error("Export Excel error:", error);
      alert("เกิดข้อผิดพลาดในการ export Excel");
    } finally {
      setLoading(false);
    }
  };

  if (isRestoring || !session?.user) {
    return (
      <AppShell title="กำลังโหลด...">
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">กำลังโหลด...</p>
          </div>
        </div>
      </AppShell>
    );
  }

  const totalStudents = classStats.reduce((sum, stat) => sum + stat.students, 0);
  const totalTested = classStats.reduce((sum, stat) => sum + stat.tested, 0);
  const avgImprovement = classStats.reduce((sum, stat) => sum + stat.avgImprovement, 0) / classStats.length;

  return (
    <AppShell 
      title="รายงานและสถิติ" 
      description="วิเคราะห์ความก้าวหน้าและสถิติการทดสอบสมรรถภาพ"
    >
      <div className="space-y-6">
        {/* Header with Export Buttons */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <TrendingUp className="h-8 w-8 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold">รายงานสมรรถภาพทางกาย</h1>
              <p className="text-sm text-muted">วิเคราะห์และเปรียบเทียบผลการทดสอบ</p>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={() => setHelpDialogOpen(true)}
              variant="outline"
              className="flex items-center gap-2"
            >
              <HelpCircle className="h-4 w-4" />
              คู่มือ
            </Button>
            <Button
              onClick={exportToPDF}
              disabled={loading}
              variant="outline"
              className="flex items-center gap-2"
            >
              <FileText className="h-4 w-4" />
              Export PDF
            </Button>
            <Button
              onClick={exportToExcel}
              disabled={loading}
              className="flex items-center gap-2"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Excel
            </Button>
          </div>
        </div>

        {/* Help Dialog */}
        <Dialog open={helpDialogOpen} onOpenChange={setHelpDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Info className="h-5 w-5 text-blue-500" />
                คู่มือการใช้งาน - รายงานและสถิติ
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-6 text-sm">
              <div className="space-y-3">
                <h3 className="font-semibold text-base">📊 กราฟแต่ละอันแสดงข้อมูลอะไร?</h3>
                <div className="space-y-3 pl-4">
                  <div className="space-y-1">
                    <p className="font-medium">1. กราฟความก้าวหน้า (Progress Chart):</p>
                    <p className="text-muted pl-4">• แสดงคะแนน <strong>ก่อน</strong> (สีเทา) และ <strong>หลัง</strong> (สีฟ้า) ของแต่ละการทดสอบ</p>
                    <p className="text-muted pl-4">• เปรียบเทียบการพัฒนาในแต่ละด้าน (BMI, ความยืดหยุ่น, แรงกำลัง ฯลฯ)</p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-medium">2. กราฟเปรียบเทียบ (Comparison Line Chart):</p>
                    <p className="text-muted pl-4">• แสดง % การพัฒนาเป็นเส้นกราฟ</p>
                    <p className="text-muted pl-4">• เห็นภาพรวมว่าการทดสอบใดมีการพัฒนามากที่สุด</p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-medium">3. กราฟวงกลม (Distribution Pie Chart):</p>
                    <p className="text-muted pl-4">• แสดงสัดส่วนการประเมินผล (ดีมาก, ดี, ปานกลาง, ควรปรับปรุง)</p>
                    <p className="text-muted pl-4">• ดูภาพรวมระดับความสามารถของนักเรียนทั้งหมด</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold text-base">🔢 ข้อมูลสถิติมาจากไหน?</h3>
                <div className="space-y-2 pl-4">
                  <p><strong>• นักเรียนทั้งหมด:</strong> จำนวนนักเรียนทุกคนในห้องที่เลือก (หรือทั้งหมด)</p>
                  <p><strong>• ทดสอบแล้ว:</strong> จำนวนนักเรียนที่มีผลการทดสอบครบทั้งก่อนและหลัง</p>
                  <p><strong>• การพัฒนาเฉลี่ย:</strong> คำนวณจาก % การพัฒนาของนักเรียนทุกคน</p>
                  <p><strong>• สถิติแต่ละห้อง:</strong> แสดงรายละเอียดแยกตามห้องเรียน</p>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold text-base">📥 วิธีการ Export รายงาน</h3>
                <div className="space-y-2 pl-4">
                  <p><strong>Export PDF:</strong></p>
                  <ul className="list-disc pl-6 space-y-1 text-muted">
                    <li>กดปุ่ม "Export PDF" ด้านบน</li>
                    <li>ไฟล์ PDF จะถูกดาวน์โหลดอัตโนมัติ</li>
                    <li>เหมาะสำหรับพิมพ์เอกสารหรือส่งรายงาน</li>
                  </ul>
                  <p className="mt-2"><strong>Export Excel:</strong></p>
                  <ul className="list-disc pl-6 space-y-1 text-muted">
                    <li>กดปุ่ม "Export Excel" ด้านบน</li>
                    <li>ไฟล์ Excel (.xlsx) จะถูกดาวน์โหลด</li>
                    <li>มี 2 Sheet: "ความก้าวหน้า" และ "สถิติห้องเรียน"</li>
                    <li>เหมาะสำหรับวิเคราะห์ข้อมูลเพิ่มเติม</li>
                  </ul>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold text-base">🎯 ตัวกรองข้อมูล</h3>
                <div className="space-y-2 pl-4">
                  <p><strong>• เลือกห้องเรียน:</strong> ดูข้อมูลเฉพาะห้องที่เลือก หรือเลือก "ทั้งหมด"</p>
                  <p><strong>• เลือกประเภทการทดสอบ:</strong> กรองแสดงเฉพาะการทดสอบที่สนใจ</p>
                  <p className="text-amber-600 dark:text-amber-400">💡 เมื่อเลือกตัวกรอง กราฟและสถิติจะอัปเดตทันที</p>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold text-base">💡 เคล็ดลับ</h3>
                <div className="space-y-2 pl-4 text-muted">
                  <p>• <strong>Hover เหนือกราฟ</strong> เพื่อดูรายละเอียดค่าแต่ละจุด</p>
                  <p>• <strong>สีเขียว (+)</strong> = มีการพัฒนา | <strong>สีแดง (-)</strong> = ลดลง</p>
                  <p>• BMI ที่ลดลง (-) ถือว่าดี หากอยู่ในเกณฑ์มาตรฐาน</p>
                  <p>• กราฟจะอัปเดตอัตโนมัติเมื่อมีข้อมูลใหม่</p>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold text-base">⚠️ หมายเหตุ</h3>
                <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-lg space-y-2 text-amber-800 dark:text-amber-300">
                  <p>• ข้อมูลที่แสดงเป็นข้อมูล <strong>Mock</strong> (ตัวอย่าง)</p>
                  <p>• ต้องเชื่อมต่อกับ API จริงเพื่อแสดงข้อมูลจริง</p>
                  <p>• การ Export จะใช้ข้อมูลที่แสดงในหน้าจอปัจจุบัน</p>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>ตัวกรอง</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">ห้องเรียน</label>
                <Select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
                  <option value="all">ทั้งหมด</option>
                  {classes.map(cls => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">ประเภทการทดสอบ</label>
                <Select value={selectedTestType} onChange={(e) => setSelectedTestType(e.target.value)}>
                  <option value="all">ทั้งหมด</option>
                  <option value="bmi">BMI</option>
                  <option value="flexibility">ความยืดหยุ่น</option>
                  <option value="grip">แรงบีบมือ</option>
                  <option value="chair">ลุกนั่ง</option>
                  <option value="step">ขึ้นบันได</option>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <div className="text-sm font-medium text-muted">
                จำนวนนักเรียนทั้งหมด
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold">{totalStudents}</div>
                <Users className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="text-sm font-medium text-muted">
                ทดสอบแล้ว
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold">{totalTested}</div>
                <Target className="h-8 w-8 text-green-500" />
              </div>
              <p className="text-xs text-muted mt-1">
                {((totalTested / totalStudents) * 100).toFixed(1)}% ของทั้งหมด
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="text-sm font-medium text-muted">
                การพัฒนาเฉลี่ย
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-green-600">
                  +{avgImprovement.toFixed(1)}%
                </div>
                <TrendingUp className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <Tabs defaultValue="progress" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="progress">ความก้าวหน้า</TabsTrigger>
            <TabsTrigger value="comparison">เปรียบเทียบ</TabsTrigger>
            <TabsTrigger value="distribution">การกระจาย</TabsTrigger>
          </TabsList>

          {/* Progress Chart */}
          <TabsContent value="progress">
            <Card>
              <CardHeader>
                <CardTitle>กราฟแสดงความก้าวหน้า (ก่อน-หลัง)</CardTitle>
                <p className="text-sm text-muted">
                  เปรียบเทียบผลการทดสอบก่อนและหลังการฝึก
                </p>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={progressData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="before" fill="#94a3b8" name="ก่อน" />
                    <Bar dataKey="after" fill="#3b82f6" name="หลัง" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Comparison Chart */}
          <TabsContent value="comparison">
            <Card>
              <CardHeader>
                <CardTitle>กราฟเปรียบเทียบการพัฒนา</CardTitle>
                <p className="text-sm text-muted">
                  เปอร์เซ็นต์การพัฒนาในแต่ละรายการทดสอบ
                </p>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={progressData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="improvement" 
                      stroke="#10b981" 
                      strokeWidth={2}
                      name="การพัฒนา (%)"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Distribution Chart */}
          <TabsContent value="distribution">
            <Card>
              <CardHeader>
                <CardTitle>การกระจายผลการประเมิน</CardTitle>
                <p className="text-sm text-muted">
                  สัดส่วนนักเรียนในแต่ละระดับการประเมิน
                </p>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <PieChart>
                    <Pie
                      data={evaluationDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }: { name?: string; percent?: number }) => `${name ?? ""} ${((percent ?? 0) * 100).toFixed(0)}%`}
                      outerRadius={120}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {evaluationDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Class Statistics Table */}
        <Card>
          <CardHeader>
            <CardTitle>สถิติแต่ละห้องเรียน</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-semibold">ห้องเรียน</th>
                    <th className="text-right p-3 font-semibold">จำนวนนักเรียน</th>
                    <th className="text-right p-3 font-semibold">ทดสอบแล้ว</th>
                    <th className="text-right p-3 font-semibold">เปอร์เซ็นต์</th>
                    <th className="text-right p-3 font-semibold">การพัฒนาเฉลี่ย</th>
                  </tr>
                </thead>
                <tbody>
                  {classStats.map((stat, idx) => (
                    <tr key={idx} className="border-b hover:bg-muted/50 transition-colors">
                      <td className="p-3 font-medium">{stat.className}</td>
                      <td className="p-3 text-right">{stat.students}</td>
                      <td className="p-3 text-right">{stat.tested}</td>
                      <td className="p-3 text-right">
                        {((stat.tested / stat.students) * 100).toFixed(1)}%
                      </td>
                      <td className="p-3 text-right text-green-600 font-semibold">
                        +{stat.avgImprovement.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
