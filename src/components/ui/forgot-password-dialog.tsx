"use client";

import { useState, useCallback } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { Loader2, Mail, ArrowLeft } from "lucide-react";
import { useToast } from "@/providers/toast-provider";
import { api } from "@/lib/api";

interface ForgotPasswordDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ForgotPasswordDialog({ isOpen, onClose }: ForgotPasswordDialogProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const { success, error } = useToast();

  const handleReset = () => {
    setEmail("");
    setSent(false);
  };

  const handleClose = useCallback(() => {
    handleReset();
    onClose();
  }, [onClose]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim()) {
      error("กรุณาใส่อีเมล");
      return;
    }

    if (!email.includes("@")) {
      error("รูปแบบอีเมลไม่ถูกต้อง");
      return;
    }

    try {
      setLoading(true);
      const result = await api.requestPasswordReset({ email: email.trim() });
      success(result.message);
      setSent(true);
    } catch (err: any) {
      error(err.message || "ไม่สามารถส่งอีเมลได้ กรุณาลองใหม่");
    } finally {
      setLoading(false);
    }
  }, [email, success, error]);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            ลืมรหัสผ่าน
          </DialogTitle>
          <DialogDescription>
            {sent 
              ? "ตรวจสอบอีเมลของคุณสำหรับลิงก์รีเซ็ตรหัสผ่าน"
              : "ใส่อีเมลของคุณเพื่อรับลิงก์รีเซ็ตรหัสผ่าน"
            }
          </DialogDescription>
        </DialogHeader>

        {!sent ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reset-email">อีเมล</Label>
              <Input
                id="reset-email"
                type="email"
                placeholder="your.email@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                autoFocus
              />
            </div>

            <Alert 
              variant="info" 
              message="เราจะส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมลของคุณ หากอีเมลนี้มีในระบบ"
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={handleClose} disabled={loading}>
                ยกเลิก
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                ส่งลิงก์รีเซ็ต
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-green-800 mb-2">ส่งแล้ว!</h3>
              <p className="text-sm text-muted mb-4">
                หากอีเมล <strong>{email}</strong> มีในระบบ<br />
                เราได้ส่งลิงก์รีเซ็ตรหัสผ่านไปแล้ว
              </p>
              
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-800 mb-2">
                  <strong>💡 เคล็ดลับ:</strong> หากไม่เห็นอีเมล
                </p>
                <ul className="text-xs text-blue-700 text-left space-y-1">
                  <li>• ตรวจสอบโฟลเดอร์ Spam/Junk</li>
                  <li>• รอสักครู่ (อาจใช้เวลา 1-2 นาที)</li>
                  <li>• ตรวจสอบอีเมลให้ถูกต้อง</li>
                </ul>
              </div>
            </div>

            <Alert 
              variant="warning"
              message="ลิงก์จะหมดอายุภายใน 15 นาที และใช้ได้เพียงครั้งเดียว"
            />

            <div className="flex justify-between gap-2 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={handleReset}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                ส่งใหม่
              </Button>
              <Button type="button" onClick={handleClose}>
                เสร็จสิ้น
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}