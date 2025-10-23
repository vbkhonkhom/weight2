"use client";

import { useState, type ReactNode } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { HelpCircle, X } from "lucide-react";

interface HelpDialogProps {
  title: string;
  content: ReactNode;
  triggerClassName?: string;
}

export function HelpDialog({ title, content, triggerClassName }: HelpDialogProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen(true)}
        className={triggerClassName}
        aria-label="ดูคู่มือการใช้งาน"
      >
        <HelpCircle className="h-5 w-5" />
        <span className="ml-2">คู่มือ</span>
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="relative w-full max-w-4xl max-h-[90vh] bg-white dark:bg-gray-900 rounded-lg shadow-xl overflow-hidden">
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b bg-white dark:bg-gray-900">
              <div className="flex items-center gap-3">
                <HelpCircle className="h-6 w-6 text-blue-600" />
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {title}
                </h2>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsOpen(false)}
                className="hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Content */}
            <div className="overflow-y-auto max-h-[calc(90vh-80px)] px-6 py-6">
              <div className="prose prose-blue max-w-none dark:prose-invert">
                {content}
              </div>
            </div>
          </div>
        </div>
      </Dialog>
    </>
  );
}

// Styled content wrapper components
export function HelpSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
        {title}
      </h3>
      <div className="text-gray-700 dark:text-gray-300">{children}</div>
    </div>
  );
}

export function HelpList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

export function HelpSteps({ steps }: { steps: string[] }) {
  return (
    <ol className="list-decimal list-inside space-y-3 text-gray-700 dark:text-gray-300">
      {steps.map((step, index) => (
        <li key={index} className="pl-2">
          {step}
        </li>
      ))}
    </ol>
  );
}

export function HelpWarning({ children }: { children: ReactNode }) {
  return (
    <div className="bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-400 p-4 my-4">
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <span className="text-xl">⚠️</span>
        </div>
        <div className="ml-3 text-sm text-yellow-700 dark:text-yellow-200">
          {children}
        </div>
      </div>
    </div>
  );
}

export function HelpTip({ children }: { children: ReactNode }) {
  return (
    <div className="bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-400 p-4 my-4">
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <span className="text-xl">💡</span>
        </div>
        <div className="ml-3 text-sm text-blue-700 dark:text-blue-200">
          {children}
        </div>
      </div>
    </div>
  );
}
