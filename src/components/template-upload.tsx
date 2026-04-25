/**
 * 模板上传组件
 */

'use client';

import { useState, useCallback } from 'react';
import { Upload, FileText, X, CheckCircle, AlertCircle, Loader2, FileUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TemplateRules } from '@/lib/types';

interface ExtractedTemplate {
  id: string;
  name: string;
  fileName: string;
  rules: TemplateRules;
  analysis: string;
}

interface TemplateUploadProps {
  onTemplateLoaded: (template: ExtractedTemplate) => void;
  currentTemplate?: ExtractedTemplate | null;
}

export function TemplateUpload({ onTemplateLoaded, currentTemplate }: TemplateUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadedTemplate, setUploadedTemplate] = useState<ExtractedTemplate | null>(currentTemplate || null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      await uploadTemplate(file);
    }
  }, []);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await uploadTemplate(file);
    }
  }, []);

  const uploadTemplate = async (file: File) => {
    setSelectedFile(file);
    setError(null);
    setIsUploading(true);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('templateName', file.name.replace(/\.[^.]+$/, ''));
      
      const response = await fetch('/api/template/upload', {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      
      if (data.success) {
        const template: ExtractedTemplate = {
          id: data.templateId,
          name: data.template.name,
          fileName: data.template.fileName,
          rules: data.template.rules,
          analysis: data.template.analysis
        };
        setUploadedTemplate(template);
        onTemplateLoaded(template);
      } else {
        setError(data.error || '模板上传失败');
      }
    } catch (err) {
      setError('模板上传失败，请重试');
    } finally {
      setIsUploading(false);
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    setUploadedTemplate(null);
    setError(null);
  };

  return (
    <div className="space-y-4">
      {/* 上传区域 */}
      <div
        className={cn(
          'relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer',
          isDragging
            ? 'border-primary bg-primary/5 scale-[1.01]'
            : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50',
          (isUploading || uploadedTemplate) && 'cursor-default'
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !uploadedTemplate && document.getElementById('template-file-input')?.click()}
      >
        <input
          id="template-file-input"
          type="file"
          className="hidden"
          accept=".pdf,.docx,.doc"
          onChange={handleFileChange}
          disabled={isUploading}
        />
        
        {isUploading ? (
          <div className="space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-primary animate-spin" />
            </div>
            <p className="text-sm text-muted-foreground">正在分析模板格式...</p>
          </div>
        ) : uploadedTemplate ? (
          <div className="space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-green-500/10 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="font-medium">{uploadedTemplate.name}</p>
              <p className="text-sm text-muted-foreground">{uploadedTemplate.fileName}</p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleClear();
              }}
              className="absolute top-2 right-2 p-1.5 rounded-full hover:bg-muted transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
              <FileUp className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-medium">上传模板文件</p>
              <p className="text-sm text-muted-foreground">
                拖拽文件或点击上传（PDF、DOCX）
              </p>
            </div>
          </div>
        )}
        
        {error && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}
      </div>
      
      {/* 模板分析结果 */}
      {uploadedTemplate && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <FileText className="w-4 h-4" />
            模板格式分析结果
          </h4>
          
          {/* 格式规则卡片 */}
          <div className="grid grid-cols-2 gap-2">
            <FormatBadge label="行距" value={`${uploadedTemplate.rules.paragraph.lineSpacing}倍`} />
            <FormatBadge label="首行缩进" value={`${uploadedTemplate.rules.paragraph.firstLineIndent}字符`} />
            <FormatBadge label="中文字体" value={uploadedTemplate.rules.font.chineseFont} />
            <FormatBadge label="西文字体" value={uploadedTemplate.rules.font.englishFont} />
            <FormatBadge label="字号" value={`${uploadedTemplate.rules.font.fontSize}pt`} />
            <FormatBadge label="纸张" value={uploadedTemplate.rules.page.paperSize} />
          </div>
          
          {/* 分析报告 */}
          <div className="p-3 rounded-lg bg-muted/50 text-sm">
            <pre className="whitespace-pre-wrap text-xs text-muted-foreground">
              {uploadedTemplate.analysis}
            </pre>
          </div>
          
          {/* AI应用建议 */}
          <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
            <p className="text-sm">
              <span className="font-medium text-primary">应用提示：</span>
              您可以对AI说"按照模板格式调整"来应用这些格式要求
            </p>
          </div>
        </div>
      )}
      
      {!uploadedTemplate && (
        <div className="text-center py-4 text-sm text-muted-foreground">
          <p>可以上传：</p>
          <ul className="mt-2 space-y-1 text-xs">
            <li>学校发布的论文格式要求文档</li>
            <li>往届学长的优秀论文（作为格式参考）</li>
            <li>任何包含格式说明的文档</li>
          </ul>
        </div>
      )}
    </div>
  );
}

interface FormatBadgeProps {
  label: string;
  value: string | number;
}

function FormatBadge({ label, value }: FormatBadgeProps) {
  return (
    <div className="p-2 rounded-lg bg-background border">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium truncate">{value}</p>
    </div>
  );
}
