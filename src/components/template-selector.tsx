/**
 * 模板选择组件
 */

'use client';

import { Template } from '@/lib/types';
import { Check, FileText, BookOpen, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TemplateSelectorProps {
  templates: Template[];
  selectedTemplate: Template | null;
  onSelect: (template: Template) => void;
}

export function TemplateSelector({
  templates,
  selectedTemplate,
  onSelect
}: TemplateSelectorProps) {
  // 按类型分组
  const groupedTemplates = {
    chinese: templates.filter(t => t.code === 'gb2015'),
    international: templates.filter(t => ['ieee', 'apa7', 'mla9', 'chicago17', 'harvard'].includes(t.code))
  };

  return (
    <div className="space-y-6">
      {/* 模板信息卡片 */}
      {selectedTemplate && (
        <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <FileText className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-medium">{selectedTemplate.nameZh}</h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                {selectedTemplate.description}
              </p>
              
              {/* 模板规则预览 */}
              <div className="mt-3 flex flex-wrap gap-2">
                <TemplateRuleBadge 
                  label="行距" 
                  value={`${selectedTemplate.rules.paragraph.lineSpacing}倍`} 
                />
                <TemplateRuleBadge 
                  label="首行缩进" 
                  value={`${selectedTemplate.rules.paragraph.firstLineIndent}字符`} 
                />
                <TemplateRuleBadge 
                  label="字体" 
                  value={selectedTemplate.rules.font.fontSize + 'pt'} 
                />
                <TemplateRuleBadge 
                  label="纸张" 
                  value={selectedTemplate.rules.page.paperSize} 
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 中文模板 */}
      <div>
        <h4 className="text-sm font-medium flex items-center gap-2 mb-3">
          <BookOpen className="w-4 h-4" />
          中文论文格式
        </h4>
        <div className="grid grid-cols-1 gap-2">
          {groupedTemplates.chinese.map(template => (
            <TemplateCard
              key={template.id}
              template={template}
              isSelected={selectedTemplate?.id === template.id}
              onClick={() => onSelect(template)}
            />
          ))}
        </div>
      </div>

      {/* 国际模板 */}
      <div>
        <h4 className="text-sm font-medium flex items-center gap-2 mb-3">
          <Globe className="w-4 h-4" />
          国际通用格式
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {groupedTemplates.international.map(template => (
            <TemplateCard
              key={template.id}
              template={template}
              isSelected={selectedTemplate?.id === template.id}
              onClick={() => onSelect(template)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

interface TemplateCardProps {
  template: Template;
  isSelected: boolean;
  onClick: () => void;
}

function TemplateCard({ template, isSelected, onClick }: TemplateCardProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-start gap-3 p-3 rounded-lg border text-left transition-all',
        isSelected
          ? 'border-primary bg-primary/5'
          : 'border-border hover:border-primary/50 hover:bg-muted/50'
      )}
    >
      <div className={cn(
        'w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5',
        isSelected
          ? 'border-primary bg-primary'
          : 'border-muted-foreground/30'
      )}>
        {isSelected && (
          <Check className="w-3 h-3 text-primary-foreground" />
        )}
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm">{template.name}</span>
          {template.isBuiltIn && (
            <span className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
              内置
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
          {template.description}
        </p>
      </div>
    </button>
  );
}

interface TemplateRuleBadgeProps {
  label: string;
  value: string;
}

function TemplateRuleBadge({ label, value }: TemplateRuleBadgeProps) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded bg-background border">
      <span className="text-muted-foreground">{label}：</span>
      <span>{value}</span>
    </span>
  );
}
