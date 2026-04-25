/**
 * 导出设置组件
 */

'use client';

import { useState } from 'react';
import { Download, FileText, File, Printer, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ExportSettingsProps {
  onExport: (format: 'txt' | 'docx' | 'pdf') => void;
  isExporting: boolean;
  hasDocument: boolean;
  referenceCount: number;
}

export function ExportSettings({
  onExport,
  isExporting,
  hasDocument,
  referenceCount
}: ExportSettingsProps) {
  const [selectedFormat, setSelectedFormat] = useState<'txt' | 'docx' | 'pdf'>('docx');
  const [includeReferences, setIncludeReferences] = useState(true);

  const formats = [
    { 
      value: 'docx' as const, 
      label: 'Word 文档', 
      icon: FileText,
      description: '保留格式，可继续编辑',
      extension: '.docx'
    },
    { 
      value: 'pdf' as const, 
      label: 'PDF 文件', 
      icon: Printer,
      description: '适合打印和最终版',
      extension: '.pdf'
    },
    { 
      value: 'txt' as const, 
      label: '纯文本', 
      icon: File,
      description: '去除格式，体积小',
      extension: '.txt'
    }
  ];

  if (!hasDocument) {
    return (
      <div className="text-center py-12">
        <Download className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
        <p className="text-muted-foreground">请先上传文档</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 格式选择 */}
      <div>
        <h4 className="text-sm font-medium mb-3">导出格式</h4>
        <div className="space-y-2">
          {formats.map(format => {
            const Icon = format.icon;
            const isSelected = selectedFormat === format.value;
            
            return (
              <button
                key={format.value}
                onClick={() => setSelectedFormat(format.value)}
                disabled={isExporting}
                className={cn(
                  'w-full flex items-center gap-3 p-3 rounded-lg border text-left transition-all',
                  isSelected
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50',
                  isExporting && 'opacity-50'
                )}
              >
                <div className={cn(
                  'w-10 h-10 rounded-lg flex items-center justify-center',
                  isSelected ? 'bg-primary/10' : 'bg-muted'
                )}>
                  <Icon className={cn(
                    'w-5 h-5',
                    isSelected ? 'text-primary' : 'text-muted-foreground'
                  )} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{format.label}</span>
                    <span className="text-xs text-muted-foreground">{format.extension}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{format.description}</p>
                </div>
                <div className={cn(
                  'w-5 h-5 rounded-full border-2 flex items-center justify-center',
                  isSelected ? 'border-primary bg-primary' : 'border-muted-foreground/30'
                )}>
                  {isSelected && (
                    <div className="w-2 h-2 rounded-full bg-primary-foreground" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 选项 */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium">导出选项</h4>
        
        <label className="flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-muted/50 transition-colors">
          <input
            type="checkbox"
            checked={includeReferences}
            onChange={(e) => setIncludeReferences(e.target.checked)}
            disabled={isExporting || referenceCount === 0}
            className="w-4 h-4 rounded border-primary text-primary focus:ring-primary"
          />
          <div className="flex-1">
            <span className="font-medium">包含参考文献</span>
            <p className="text-sm text-muted-foreground">
              将 {referenceCount} 条参考文献一同导出
            </p>
          </div>
        </label>
      </div>

      {/* 导出按钮 */}
      <button
        onClick={() => onExport(selectedFormat)}
        disabled={isExporting}
        className={cn(
          'w-full flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-all',
          'bg-primary text-primary-foreground hover:bg-primary/90',
          'disabled:opacity-50 disabled:cursor-not-allowed'
        )}
      >
        {isExporting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            正在导出...
          </>
        ) : (
          <>
            <Download className="w-4 h-4" />
            导出 {formats.find(f => f.value === selectedFormat)?.label}
          </>
        )}
      </button>

      {/* 提示 */}
      <p className="text-xs text-muted-foreground text-center">
        导出的文件将自动命名为：原文件名_formatted.{selectedFormat}
      </p>
    </div>
  );
}
