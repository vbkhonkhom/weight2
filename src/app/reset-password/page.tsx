"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { Loader2, Lock, CheckCircle, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/providers/toast-provider";
import { api } from "@/lib/api";

export default function ResetPasswordPage() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [tokenError, setTokenError] = useState("");
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const { success: showSuccess, error } = useToast();

  useEffect(() => {
    if (!token) {
      setTokenError("ลิงก์ไม่ถูกต้อง");
    } else if (token.length < 10) {
      setTokenError("ลิงก์ไม่ถูกต้อง");
    }
  }, [token]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!token) {
      error("ลิงก์ไม่ถูกต้อง");
      return;
    }

    if (!newPassword || !confirmPassword) {
      error("กรุณากรอกรหัสผ่านให้ครบถ้วน");
      return;
    }

    if (newPassword.length < 6) {
      error("รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร");
      return;
    }

    if (newPassword !== confirmPassword) {
      error("รหัสผ่านไม่ตรงกัน");
      return;
    }

    try {
      setLoading(true);
      const result = await api.resetPassword({ 
        token, 
        newPassword 
      });
      
      showSuccess(result.message);
      setSuccess(true);
      
      // Redirect to login after 3 seconds
      setTimeout(() => {
        router.push("/");
      }, 3000);
      
    } catch (err: any) {
      error(err.message || "ไม่สามารถรีเซ็ตรหัสผ่านได้");
    } finally {
      setLoading(false);
    }
  }, [token, newPassword, confirmPassword, showSuccess, error, router]);

  if (tokenError) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Lock className="h-8 w-8 text-red-600" />
              </div>
              <h1 className="text-xl font-semibold text-red-800 mb-2">ลิงก์ไม่ถูกต้อง</h1>
              <p className="text-muted mb-6">
                ลิงก์รีเซ็ตรหัสผ่านไม่ถูกต้องหรือหมดอายุแล้ว
              </p>
              <Button onClick={() => router.push("/")} className="w-full">
                กลับสู่หน้าเข้าสู่ระบบ
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <h1 className="text-xl font-semibold text-green-800 mb-2">สำเร็จ!</h1>
              <p className="text-muted mb-6">
                รีเซ็ตรหัสผ่านเรียบร้อยแล้ว<br />
                กำลังนำคุณไปยังหน้าเข้าสู่ระบบ...
              </p>
              <div className="flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                <span className="text-sm text-muted">กำลังเปลี่ยนหน้า...</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="h-8 w-8 text-blue-600" />
          </div>
          <CardTitle>ตั้งรหัสผ่านใหม่</CardTitle>
          <CardDescription>
            กรุณาใส่รหัสผ่านใหม่ที่คุณต้องการใช้
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">รหัสผ่านใหม่</Label>
              <div className="relative">
                <Input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="อย่างน้อย 6 ตัวอักษร"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={loading}
                  autoFocus
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">ยืนยันรหัสผ่าน</Label>
              <Input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                placeholder="ใส่รหัสผ่านอีกครั้ง"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
              />
            </div>

            {newPassword && confirmPassword && (
              <div className="text-sm">
                {newPassword === confirmPassword ? (
                  <p className="text-green-600 flex items-center gap-1">
                    <CheckCircle className="h-4 w-4" />
                    รหัสผ่านตรงกัน
                  </p>
                ) : (
                  <p className="text-red-600">รหัสผ่านไม่ตรงกัน</p>
                )}
              </div>
            )}

            <Alert 
              variant="info" 
              message="รหัสผ่านจะถูกเปลี่ยนทันทีเมื่อคุณกดยืนยัน และลิงก์นี้จะไม่สามารถใช้ได้อีก"
            />

            <Button 
              type="submit" 
              className="w-full" 
              disabled={loading || !newPassword || !confirmPassword || newPassword !== confirmPassword}
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              ยืนยันรหัสผ่านใหม่
            </Button>

            <div className="text-center">
              <Button 
                type="button" 
                variant="ghost" 
                size="sm"
                onClick={() => router.push("/")}
                disabled={loading}
              >
                กลับสู่หน้าเข้าสู่ระบบ
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}