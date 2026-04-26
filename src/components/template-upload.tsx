/**
 * 模板上传组件
 * 支持学校论文模板的完整解析结果展示
 */

'use client';

import { useState, useCallback } from 'react';
import { 
  Upload, FileText, X, CheckCircle, AlertCircle, 
  Loader2, FileUp, Building2, BookOpen, FileCheck,
  GraduationCap, ScrollText, Scale, TableOfContents
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { TemplateRules } from '@/lib/types';

// 学校信息
interface SchoolInfo {
  name: string;
  college: string;
  templateName: string;
  year: string;
}

// 页面结构
interface PageStructure {
  hasTitlePage: boolean;
  hasCommitmentLetter: boolean;
  hasCopyrightPage: boolean;
  hasAbstractChinese: boolean;
  hasAbstractEnglish: boolean;
  hasContents: boolean;
  hasMainBody: boolean;
  hasReferences: boolean;
  hasAcknowledgment: boolean;
  hasAppendix: boolean;
  hasExtraPages: string[];
}

// 章节信息
interface ChapterInfo {
  number: string;
  title: string;
  requirements: string;
  level: number;
}

// 特殊页面
interface SpecialPage {
  name: string;
  required: boolean;
  content: string;
  description: string;
}

// 解析后的模板
interface ExtractedTemplate {
  id: string;
  name: string;
  fileName: string;
  rules: TemplateRules;
  school?: SchoolInfo;
  structure?: PageStructure;
  chapters?: ChapterInfo[];
  specialPages?: SpecialPage[];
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
  const [activeTab, setActiveTab] = useState<'format' | 'structure' | 'pages'>('format');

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
    setActiveTab('format');
    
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
          id: data.template.id,
          name: data.template.name,
          fileName: data.template.fileName,
          rules: data.template.rules,
          school: data.template.school,
          structure: data.template.structure,
          chapters: data.template.chapters,
          specialPages: data.template.specialPages,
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
          'relative border-2 border-dashed rounded-xl p-6 text-center transition-all duration-200 cursor-pointer',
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
          <div className="space-y-3 py-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-primary animate-spin" />
            </div>
            <p className="text-sm text-muted-foreground">正在分析模板格式...</p>
            <p className="text-xs text-muted-foreground/70">识别论文结构、格式要求、特殊页面...</p>
          </div>
        ) : uploadedTemplate ? (
          <div className="space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
                <div className="text-left">
                  <p className="font-medium">{uploadedTemplate.name}</p>
                  <p className="text-sm text-muted-foreground">{uploadedTemplate.fileName}</p>
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleClear();
                }}
                className="p-1.5 rounded-full hover:bg-muted transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            {/* 学校信息 */}
            {uploadedTemplate.school?.name && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Building2 className="w-4 h-4" />
                <span>{uploadedTemplate.school.name}</span>
                {uploadedTemplate.school.college && (
                  <>
                    <span className="text-muted-foreground/50">|</span>
                    <span>{uploadedTemplate.school.college}</span>
                  </>
                )}
              </div>
            )}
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
          <div className="mt-3 flex items-center justify-center gap-2 text-sm text-destructive">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}
      </div>
      
      {/* 模板分析结果 */}
      {uploadedTemplate && (
        <div className="space-y-4">
          {/* Tab切换 */}
          <div className="flex gap-1 p-1 rounded-lg bg-muted/50">
            <TabButton 
              active={activeTab === 'format'} 
              onClick={() => setActiveTab('format')}
              icon={<Scale className="w-4 h-4" />}
            >
              格式规范
            </TabButton>
            <TabButton 
              active={activeTab === 'structure'} 
              onClick={() => setActiveTab('structure')}
              icon={<BookOpen className="w-4 h-4" />}
            >
              论文结构
            </TabButton>
            <TabButton 
              active={activeTab === 'pages'} 
              onClick={() => setActiveTab('pages')}
              icon={<FileCheck className="w-4 h-4" />}
            >
              特殊页面
            </TabButton>
          </div>
          
          {/* 格式规范Tab */}
          {activeTab === 'format' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <FormatBadge label="行距" value={`${uploadedTemplate.rules.paragraph.lineSpacing}倍`} />
                <FormatBadge label="首行缩进" value={`${uploadedTemplate.rules.paragraph.firstLineIndent}字符`} />
                <FormatBadge label="中文字体" value={uploadedTemplate.rules.font.chineseFont} />
                <FormatBadge label="西文字体" value={uploadedTemplate.rules.font.englishFont} />
                <FormatBadge label="字号" value={`${uploadedTemplate.rules.font.fontSize}pt`} />
                <FormatBadge label="纸张" value={uploadedTemplate.rules.page.paperSize} />
                <FormatBadge label="引用格式" value={uploadedTemplate.rules.citation.format.toUpperCase()} />
                <FormatBadge label="对齐方式" value={getAlignmentText(uploadedTemplate.rules.paragraph.alignment)} />
              </div>
              
              <div className="p-3 rounded-lg bg-muted/50 text-sm">
                <pre className="whitespace-pre-wrap text-xs text-muted-foreground font-sans">
                  {uploadedTemplate.analysis}
                </pre>
              </div>
              
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                <p className="text-sm">
                  <span className="font-medium text-primary">应用提示：</span>
                  您可以对AI说"按照模板格式调整"来应用这些格式要求
                </p>
              </div>
            </div>
          )}
          
          {/* 论文结构Tab */}
          {activeTab === 'structure' && uploadedTemplate.structure && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <StructureBadge name="封面/标题页" has={uploadedTemplate.structure.hasTitlePage} />
                <StructureBadge name="诚信承诺书" has={uploadedTemplate.structure.hasCommitmentLetter} />
                <StructureBadge name="版权授权书" has={uploadedTemplate.structure.hasCopyrightPage} />
                <StructureBadge name="中文摘要" has={uploadedTemplate.structure.hasAbstractChinese} />
                <StructureBadge name="英文摘要" has={uploadedTemplate.structure.hasAbstractEnglish} />
                <StructureBadge name="目录" has={uploadedTemplate.structure.hasContents} />
                <StructureBadge name="正文" has={uploadedTemplate.structure.hasMainBody} />
                <StructureBadge name="参考文献" has={uploadedTemplate.structure.hasReferences} />
                <StructureBadge name="致谢" has={uploadedTemplate.structure.hasAcknowledgment} />
                <StructureBadge name="附录" has={uploadedTemplate.structure.hasAppendix} />
              </div>
              
              {/* 章节结构 */}
              {uploadedTemplate.chapters && uploadedTemplate.chapters.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium flex items-center gap-2">
                    <TableOfContents className="w-4 h-4" />
                    章节结构
                  </h4>
                  <div className="space-y-1">
                    {uploadedTemplate.chapters.map((chapter, index) => (
                      <div key={index} className="p-2 rounded-lg bg-muted/50 text-sm">
                        <span className="font-medium">{chapter.number}.</span> {chapter.title}
                        {chapter.requirements && (
                          <p className="text-xs text-muted-foreground mt-1">→ {chapter.requirements}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          
          {/* 特殊页面Tab */}
          {activeTab === 'pages' && uploadedTemplate.specialPages && uploadedTemplate.specialPages.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                根据模板分析，以下特殊页面需要添加到论文中：
              </p>
              {uploadedTemplate.specialPages.map((page, index) => (
                <div key={index} className="p-3 rounded-lg border bg-card">
                  <div className="flex items-center gap-2 mb-2">
                    {page.name.includes('承诺') ? (
                      <ScrollText className="w-4 h-4 text-primary" />
                    ) : page.name.includes('版权') ? (
                      <Scale className="w-4 h-4 text-primary" />
                    ) : (
                      <GraduationCap className="w-4 h-4 text-primary" />
                    )}
                    <span className="font-medium">{page.name}</span>
                    {page.required && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                        必选
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{page.description}</p>
                </div>
              ))}
            </div>
          )}
          
          {activeTab === 'pages' && (!uploadedTemplate.specialPages || uploadedTemplate.specialPages.length === 0) && (
            <div className="text-center py-6 text-sm text-muted-foreground">
              <FileCheck className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>未检测到特殊页面要求</p>
            </div>
          )}
        </div>
      )}
      
      {!uploadedTemplate && (
        <div className="text-center py-4 text-sm text-muted-foreground">
          <p>可以上传：</p>
          <ul className="mt-2 space-y-1 text-xs">
            <li>学校发布的论文格式要求文档（如重庆邮电大学模板）</li>
            <li>往届学长的优秀论文（作为格式参考）</li>
            <li>任何包含格式说明的文档</li>
          </ul>
        </div>
      )}
    </div>
  );
}

// Tab按钮组件
interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}

function TabButton({ active, onClick, icon, children }: TabButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
        active ? 'bg-background shadow-sm' : 'hover:bg-muted/50'
      )}
    >
      {icon}
      {children}
    </button>
  );
}

// 格式徽章组件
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

// 结构徽章组件
interface StructureBadgeProps {
  name: string;
  has: boolean;
}

function StructureBadge({ name, has }: StructureBadgeProps) {
  return (
    <div className={cn(
      'p-2 rounded-lg border flex items-center gap-2',
      has ? 'bg-green-500/5 border-green-500/20' : 'bg-muted/50'
    )}>
      {has ? (
        <CheckCircle className="w-4 h-4 text-green-600" />
      ) : (
        <span className="w-4 h-4 rounded-full border border-muted-foreground/30" />
      )}
      <span className={cn('text-sm', !has && 'text-muted-foreground')}>{name}</span>
    </div>
  );
}

// 获取对齐方式文本
function getAlignmentText(alignment: string): string {
  const map: Record<string, string> = {
    'left': '左对齐',
    'center': '居中',
    'right': '右对齐',
    'justify': '两端对齐'
  };
  return map[alignment] || alignment;
}
