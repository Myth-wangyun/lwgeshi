/**
 * 引用文献管理组件
 */

'use client';

import { useState } from 'react';
import { Reference, FormatType } from '@/lib/types';
import { 
  FileText, 
  CheckCircle, 
  AlertTriangle, 
  AlertCircle,
  ArrowRightLeft,
  SortAsc,
  Trash2,
  Copy,
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ReferenceListProps {
  references: Reference[];
  currentFormat: FormatType;
  errors: any[];
  onFormatChange: (format: FormatType) => void;
  onValidate: () => void;
  onDelete?: (id: string) => void;
}

const FORMAT_OPTIONS: { value: FormatType; label: string }[] = [
  { value: 'gb2015', label: 'GB/T 7714-2015' },
  { value: 'ieee', label: 'IEEE' },
  { value: 'apa7', label: 'APA 第7版' },
  { value: 'mla9', label: 'MLA 第9版' },
  { value: 'chicago17', label: 'Chicago 第17版' },
  { value: 'harvard', label: 'Harvard' }
];

export function ReferenceList({
  references,
  currentFormat,
  errors,
  onFormatChange,
  onValidate,
  onDelete
}: ReferenceListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (ref: Reference) => {
    const text = ref.formattedText?.[currentFormat] || ref.rawText;
    await navigator.clipboard.writeText(text);
    setCopiedId(ref.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getErrorForRef = (refId: string) => {
    return errors.filter(e => e.referenceId === refId);
  };

  if (references.length === 0) {
    return (
      <div className="text-center py-12">
        <FileText className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
        <p className="text-muted-foreground">未检测到参考文献</p>
        <p className="text-sm text-muted-foreground mt-1">
          请确保文档中包含参考文献部分
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 操作栏 */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <ArrowRightLeft className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm">引用格式：</span>
          <select
            value={currentFormat}
            onChange={(e) => onFormatChange(e.target.value as FormatType)}
            className="px-3 py-1.5 text-sm rounded-lg border bg-background"
          >
            {FORMAT_OPTIONS.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={onValidate}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border hover:bg-muted transition-colors"
          >
            <CheckCircle className="w-4 h-4" />
            验证引用
          </button>
          
          <span className="text-sm text-muted-foreground">
            共 {references.length} 条
          </span>
          
          {errors.length > 0 && (
            <span className={cn(
              'flex items-center gap-1 px-2 py-1 text-xs rounded-full',
              errors.some(e => e.severity === 'error')
                ? 'bg-destructive/10 text-destructive'
                : 'bg-yellow-500/10 text-yellow-600'
            )}>
              <AlertTriangle className="w-3 h-3" />
              {errors.length} 个问题
            </span>
          )}
        </div>
      </div>

      {/* 参考文献列表 */}
      <div className="space-y-2">
        {references.map((ref, index) => {
          const refErrors = getErrorForRef(ref.id);
          const isExpanded = expandedId === ref.id;
          const formattedText = ref.formattedText?.[currentFormat] || ref.rawText;
          
          return (
            <div
              key={ref.id}
              className={cn(
                'border rounded-lg transition-colors',
                refErrors.length > 0 ? 'border-yellow-500/50 bg-yellow-500/5' : 'border-border'
              )}
            >
              {/* 标题行 */}
              <div
                className="flex items-start gap-3 p-3 cursor-pointer hover:bg-muted/50"
                onClick={() => setExpandedId(isExpanded ? null : ref.id)}
              >
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-medium">
                  {index + 1}
                </span>
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm line-clamp-2">{formattedText}</p>
                  
                  {/* 错误提示 */}
                  {refErrors.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {refErrors.map((error, i) => (
                        <div
                          key={i}
                          className={cn(
                            'flex items-start gap-1.5 text-xs',
                            error.severity === 'error' ? 'text-destructive' : 'text-yellow-600'
                          )}
                        >
                          {error.severity === 'error' ? (
                            <AlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                          ) : (
                            <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                          )}
                          <span>{error.message}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
                <button className="p-1 hover:bg-muted rounded">
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>
              </div>
              
              {/* 展开详情 */}
              {isExpanded && (
                <div className="px-3 pb-3 pt-0 border-t bg-muted/30">
                  <div className="pt-3 space-y-3">
                    {/* 文献信息 */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-muted-foreground">类型：</span>
                        <span className="capitalize">{ref.type}</span>
                      </div>
                      {ref.year && (
                        <div>
                          <span className="text-muted-foreground">年份：</span>
                          <span>{ref.year}</span>
                        </div>
                      )}
                      {ref.authors.length > 0 && (
                        <div className="col-span-2">
                          <span className="text-muted-foreground">作者：</span>
                          <span>{ref.authors.join(', ')}</span>
                        </div>
                      )}
                      {ref.journal && (
                        <div className="col-span-2">
                          <span className="text-muted-foreground">期刊：</span>
                          <span>{ref.journal}</span>
                        </div>
                      )}
                      {ref.doi && (
                        <div className="col-span-2">
                          <span className="text-muted-foreground">DOI：</span>
                          <span className="truncate">{ref.doi}</span>
                        </div>
                      )}
                    </div>
                    
                    {/* 操作按钮 */}
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        onClick={() => handleCopy(ref)}
                        className="flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border hover:bg-background transition-colors"
                      >
                        <Copy className="w-3 h-3" />
                        {copiedId === ref.id ? '已复制' : '复制'}
                      </button>
                      
                      {onDelete && (
                        <button
                          onClick={() => onDelete(ref.id)}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-destructive/50 text-destructive hover:bg-destructive/10 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                          删除
                        </button>
                      )}
                    </div>
                    
                    {/* 其他格式预览 */}
                    <div className="pt-2">
                      <p className="text-xs text-muted-foreground mb-2">其他格式预览：</p>
                      <div className="space-y-1">
                        {FORMAT_OPTIONS.filter(f => f.value !== currentFormat).slice(0, 3).map(format => (
                          <div key={format.value} className="text-xs p-2 bg-background rounded">
                            <span className="text-muted-foreground">{format.label}：</span>
                            <span className="line-clamp-1">
                              {ref.formattedText?.[format.value] || '暂无'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
