/**
 * 论文格式整理工具 - 主页面
 */

'use client';

import { useState } from 'react';
import { 
  FileUp, 
  FileEdit,
  BookOpen, 
  Settings, 
  Download,
  Sparkles,
  Menu,
  X
} from 'lucide-react';
import { usePaperFormatter } from '@/hooks/usePaperFormatter';
import { FileUpload } from '@/components/file-upload';
import { DocumentPreview } from '@/components/document-preview';
import { AIInstructionInput } from '@/components/ai-instruction-input';
import { ReferenceList } from '@/components/reference-list';
import { TemplateSelector } from '@/components/template-selector';
import { ExportSettings } from '@/components/export-settings';
import { TemplateUpload } from '@/components/template-upload';
import { cn } from '@/lib/utils';

export default function PaperFormatterPage() {
  const {
    documentState,
    uploadDocument,
    templates,
    selectedTemplate,
    setSelectedTemplate,
    customTemplate,
    setCustomTemplate,
    references,
    currentFormat,
    setCurrentFormat,
    convertReferences,
    validateAllReferences,
    validationErrors,
    aiState,
    chatHistory,
    sendAIInstruction,
    activeTab,
    setActiveTab,
    exportDocument
  } = usePaperFormatter();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // 标签页配置
  const tabs = [
    { id: 'upload' as const, label: '上传文档', icon: FileUp },
    { id: 'editor' as const, label: '文档编辑', icon: FileEdit, requiresDoc: true },
    { id: 'references' as const, label: '参考文献', icon: BookOpen, requiresDoc: true },
    { id: 'settings' as const, label: '模板设置', icon: Settings, requiresDoc: true }
  ];

  // 处理导出
  const handleExport = async (format: 'txt' | 'docx' | 'pdf') => {
    setIsExporting(true);
    try {
      await exportDocument(format);
    } finally {
      setIsExporting(false);
    }
  };

  // 处理格式转换
  const handleFormatChange = async (format: typeof currentFormat) => {
    setCurrentFormat(format);
    await convertReferences(format);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* 头部 */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-primary-foreground" />
              </div>
              <div>
                <h1 className="font-semibold text-lg">论文格式助手</h1>
                <p className="text-xs text-muted-foreground">Paper Format Assistant</p>
              </div>
            </div>

            {/* 移动端菜单按钮 */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 hover:bg-muted rounded-lg"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* 导出按钮 */}
            {documentState.document && (
              <button
                onClick={() => setActiveTab('settings')}
                className="hidden lg:flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                <Download className="w-4 h-4" />
                导出文档
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <div className="flex gap-6">
          {/* 侧边栏 - 导航 */}
          <aside className={cn(
            'w-64 flex-shrink-0',
            'fixed lg:sticky top-16 lg:top-[88px] h-[calc(100vh-100px)] bg-background lg:bg-transparent',
            'lg:block p-4 lg:p-0 border-r lg:border-0 z-40',
            'transition-transform duration-200',
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
            !documentState.document && 'hidden lg:block'
          )}>
            <nav className="space-y-1">
              {tabs.map(tab => {
                const Icon = tab.icon;
                const isDisabled = tab.requiresDoc && !documentState.document;
                const isActive = activeTab === tab.id;
                
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      if (!isDisabled) {
                        setActiveTab(tab.id);
                        setSidebarOpen(false);
                      }
                    }}
                    disabled={isDisabled}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                      isActive
                        ? 'bg-primary/10 text-primary font-medium'
                        : isDisabled
                          ? 'text-muted-foreground/50 cursor-not-allowed'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            {/* 模板快速切换 */}
            {selectedTemplate && (
              <div className="mt-6 p-4 rounded-lg bg-primary/5 border border-primary/20">
                <h4 className="text-xs font-medium text-muted-foreground mb-2">当前模板</h4>
                <p className="font-medium">{selectedTemplate.nameZh}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{selectedTemplate.name}</p>
              </div>
            )}
          </aside>

          {/* 移动端遮罩 */}
          {sidebarOpen && (
            <div 
              className="fixed inset-0 bg-black/50 z-30 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          {/* 主内容区 */}
          <main className="flex-1 min-w-0">
            {/* 上传页面 */}
            {activeTab === 'upload' && (
              <div className="space-y-8 max-w-4xl mx-auto">
                <div className="text-center">
                  <h2 className="text-2xl font-semibold">上传您的论文</h2>
                  <p className="text-muted-foreground mt-2">
                    支持 PDF、DOCX、DOC、TXT 格式，文件大小不超过 50MB
                  </p>
                </div>
                
                {/* 模板上传区域 */}
                <div className="bg-card rounded-lg border p-6">
                  <TemplateUpload
                    onTemplateLoaded={setCustomTemplate}
                    currentTemplate={customTemplate}
                  />
                </div>
                
                {/* 论文上传区域 */}
                <div className="bg-card rounded-lg border p-6">
                  <h3 className="text-lg font-medium mb-4">上传您的论文</h3>
                  <FileUpload
                    onFileSelect={uploadDocument}
                    isLoading={documentState.isLoading}
                    error={documentState.error}
                  />
                </div>

                {/* 功能介绍 */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <FeatureCard
                    icon={Sparkles}
                    title="AI 智能辅助"
                    description="说出您的需求，AI 自动理解并执行格式调整"
                  />
                  <FeatureCard
                    icon={BookOpen}
                    title="引用管理"
                    description="自动识别参考文献，支持多种格式转换"
                  />
                  <FeatureCard
                    icon={Download}
                    title="一键导出"
                    description="导出为 DOCX/PDF，格式规范统一"
                  />
                </div>
              </div>
            )}

            {/* 文档编辑页面 */}
            {activeTab === 'editor' && documentState.document && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">文档编辑</h2>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* 文档预览 */}
                  <div className="space-y-4">
                    <DocumentPreview document={documentState.document} />
                  </div>

                  {/* AI 指令 */}
                  <div className="bg-card rounded-lg border h-[500px] flex flex-col">
                    <div className="px-4 py-3 border-b bg-muted/30">
                      <h3 className="font-medium">AI 格式助手</h3>
                      <p className="text-xs text-muted-foreground">
                        {customTemplate ? '已加载模板，可使用"按模板调整"' : '说出您的格式调整需求'}
                      </p>
                    </div>
                    <AIInstructionInput
                      onSend={sendAIInstruction}
                      aiState={aiState}
                      chatHistory={chatHistory}
                      disabled={!documentState.document}
                      customTemplate={customTemplate}
                      hasTemplate={!!customTemplate}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 参考文献页面 */}
            {activeTab === 'references' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">参考文献管理</h2>
                </div>

                <ReferenceList
                  references={references}
                  currentFormat={currentFormat}
                  errors={validationErrors}
                  onFormatChange={handleFormatChange}
                  onValidate={validateAllReferences}
                />
              </div>
            )}

            {/* 模板设置页面 */}
            {activeTab === 'settings' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">模板与导出</h2>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* 模板选择 */}
                  <div className="bg-card rounded-lg border p-6">
                    <TemplateSelector
                      templates={templates}
                      selectedTemplate={selectedTemplate}
                      onSelect={setSelectedTemplate}
                    />
                  </div>

                  {/* 导出设置 */}
                  <div className="bg-card rounded-lg border p-6">
                    <ExportSettings
                      onExport={handleExport}
                      isExporting={isExporting}
                      hasDocument={!!documentState.document}
                      referenceCount={references.length}
                    />
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

interface FeatureCardProps {
  icon: React.ElementType;
  title: string;
  description: string;
}

function FeatureCard({ icon: Icon, title, description }: FeatureCardProps) {
  return (
    <div className="text-center p-6 rounded-lg border bg-card">
      <div className="w-12 h-12 mx-auto rounded-full bg-primary/10 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 text-primary" />
      </div>
      <h3 className="font-medium mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
