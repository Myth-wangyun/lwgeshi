/**
 * 文档预览组件
 */

'use client';

import { Document } from '@/lib/types';
import { FileText, FileCheck, AlertCircle, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface DocumentPreviewProps {
  document: Document;
}

export function DocumentPreview({ document }: DocumentPreviewProps) {
  return (
    <div className="space-y-4">
      {/* 文档基本信息 */}
      <div className="p-4 rounded-lg border bg-card">
        <div className="flex items-start gap-3">
          <div className={cn(
            'w-10 h-10 rounded-lg flex items-center justify-center',
            document.type === 'pdf' ? 'bg-red-500/10' : 'bg-blue-500/10'
          )}>
            <FileText className={cn(
              'w-5 h-5',
              document.type === 'pdf' ? 'text-red-600' : 'text-blue-600'
            )} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-medium truncate">{document.name}</h3>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span className="uppercase">{document.type}</span>
              <span>{(document.size / 1024 / 1024).toFixed(2)} MB</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {format(new Date(document.uploadTime), 'yyyy-MM-dd HH:mm')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 元数据 */}
      <div className="grid grid-cols-2 gap-3">
        {document.metadata.wordCount && (
          <MetaCard 
            label="字数" 
            value={document.metadata.wordCount.toLocaleString()} 
            icon={FileText}
          />
        )}
        {document.metadata.pages && (
          <MetaCard 
            label="页数" 
            value={String(document.metadata.pages)} 
            icon={FileCheck}
          />
        )}
        {document.metadata.referenceCount !== undefined && document.metadata.referenceCount > 0 && (
          <MetaCard 
            label="参考文献" 
            value={String(document.metadata.referenceCount)} 
            icon={FileCheck}
            highlight
          />
        )}
        {document.metadata.detectedTemplate && (
          <MetaCard 
            label="检测模板" 
            value={document.metadata.detectedTemplate.toUpperCase()} 
            icon={FileCheck}
            highlight
          />
        )}
      </div>

      {/* 内容预览 */}
      <div className="border rounded-lg overflow-hidden">
        <div className="px-4 py-2 bg-muted/50 border-b">
          <h4 className="text-sm font-medium">内容预览</h4>
        </div>
        <div className="p-4 max-h-96 overflow-y-auto">
          <pre className="text-sm whitespace-pre-wrap font-mono leading-relaxed">
            {document.content ? document.content.substring(0, 2000) : '（无内容）'}
            {document.content && document.content.length > 2000 && '\n\n... (内容已截断)'}
          </pre>
        </div>
      </div>

      {/* 检测结果 */}
      {document.metadata.hasReferences && (
        <div className="p-4 rounded-lg bg-green-500/5 border border-green-500/20">
          <div className="flex items-start gap-3">
            <FileCheck className="w-5 h-5 text-green-600 mt-0.5" />
            <div>
              <h4 className="font-medium text-green-600">检测到参考文献</h4>
              <p className="text-sm text-muted-foreground mt-1">
                文档中包含参考文献部分，已自动提取 {document.metadata.referenceCount} 条引用记录。
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface MetaCardProps {
  label: string;
  value: string;
  icon: React.ElementType;
  highlight?: boolean;
}

function MetaCard({ label, value, icon: Icon, highlight }: MetaCardProps) {
  return (
    <div className={cn(
      'p-3 rounded-lg border',
      highlight ? 'bg-primary/5 border-primary/20' : 'bg-card'
    )}>
      <div className="flex items-center gap-2 text-muted-foreground mb-1">
        <Icon className="w-3.5 h-3.5" />
        <span className="text-xs">{label}</span>
      </div>
      <p className={cn('font-medium', highlight && 'text-primary')}>{value}</p>
    </div>
  );
}
