/**
 * 论文格式工具 - 状态管理
 */

'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Document, Reference, Template, FormatType, BUILT_IN_TEMPLATES } from '@/lib/types';

// 文档状态
export interface DocumentState {
  document: Document | null;
  isLoading: boolean;
  error: string | null;
}

// AI处理状态
export interface AIState {
  isProcessing: boolean;
  currentStep: number;
  totalSteps: number;
  message: string;
  result: any;
}

// 应用状态
export interface AppState {
  // 文档相关
  documentState: DocumentState;
  selectedTemplate: Template | null;
  templates: Template[];
  
  // 引用相关
  references: Reference[];
  currentFormat: FormatType;
  validationErrors: any[];
  
  // AI相关
  aiState: AIState;
  chatHistory: { role: 'user' | 'assistant'; content: string }[];
  
  // UI相关
  activeTab: 'upload' | 'editor' | 'references' | 'settings';
  showPreview: boolean;
}

// 自定义模板规则
export interface CustomTemplate {
  id: string;
  name: string;
  fileName: string;
  rules: any;
  analysis: string;
}

export function usePaperFormatter() {
  // 文档状态
  const [documentState, setDocumentState] = useState<DocumentState>({
    document: null,
    isLoading: false,
    error: null
  });
  
  // 模板状态
  const [templates] = useState<Template[]>(BUILT_IN_TEMPLATES);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  
  // 自定义模板状态
  const [customTemplate, setCustomTemplate] = useState<CustomTemplate | null>(null);
  
  // 引用状态
  const [references, setReferences] = useState<Reference[]>([]);
  const [currentFormat, setCurrentFormat] = useState<FormatType>('gb2015');
  const [validationErrors, setValidationErrors] = useState<any[]>([]);
  
  // AI状态
  const [aiState, setAIState] = useState<AIState>({
    isProcessing: false,
    currentStep: 0,
    totalSteps: 0,
    message: '',
    result: null
  });
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  
  // UI状态
  const [activeTab, setActiveTab] = useState<'upload' | 'editor' | 'references' | 'settings'>('upload');
  const [showPreview, setShowPreview] = useState(false);
  
  /**
   * 上传文档
   */
  const uploadDocument = useCallback(async (file: File) => {
    setDocumentState({
      document: null,
      isLoading: true,
      error: null
    });
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/document/upload', {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      
      if (data.success) {
        // 直接使用返回的完整文档信息
        const fullDocument = data.document;
        
        setDocumentState({
          document: fullDocument,
          isLoading: false,
          error: null
        });
        
        setReferences(fullDocument?.references || []);
        
        // 自动检测模板
        if (fullDocument?.metadata?.detectedTemplate) {
          const detected = templates.find(t => t.id === fullDocument.metadata.detectedTemplate);
          if (detected) {
            setSelectedTemplate(detected);
          }
        }
        
        // 切换到编辑页面
        setActiveTab('editor');
        
        return true;
      } else {
        setDocumentState({
          document: null,
          isLoading: false,
          error: data.error
        });
        return false;
      }
    } catch (error) {
      setDocumentState({
        document: null,
        isLoading: false,
        error: '文档上传失败，请重试'
      });
      return false;
    }
  }, [templates]);
  
  /**
   * 转换引用格式
   */
  const convertReferences = useCallback(async (toFormat: FormatType) => {
    if (references.length === 0) return;
    
    try {
      const response = await fetch('/api/references', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'convert',
          references,
          format: toFormat
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setReferences(data.references);
        setCurrentFormat(toFormat);
      }
    } catch (error) {
      console.error('Format conversion error:', error);
    }
  }, [references]);
  
  /**
   * 验证引用
   */
  const validateAllReferences = useCallback(async () => {
    if (references.length === 0) return;
    
    try {
      const response = await fetch('/api/references', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'validate',
          references
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setValidationErrors(data.errors);
      }
    } catch (error) {
      console.error('Validation error:', error);
    }
  }, [references]);
  
  /**
   * 发送AI指令
   */
  const sendAIInstruction = useCallback(async (instruction: string, customTemplateParam?: CustomTemplate) => {
    // 添加用户消息
    setChatHistory(prev => [...prev, { role: 'user', content: instruction }]);
    
    setAIState({
      isProcessing: true,
      currentStep: 0,
      totalSteps: 4,
      message: '正在处理...',
      result: null
    });
    
    // 使用传入的模板或全局模板
    const templateToUse = customTemplateParam || customTemplate;
    
    try {
      const response = await fetch('/api/ai/instruction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction,
          context: {
            currentFormat,
            documentType: documentState.document?.type
          },
          references: references.map(r => r.rawText),
          customTemplate: templateToUse
        })
      });
      
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      
      if (!reader) throw new Error('无法读取响应');
      
      let parseResult: any = null;
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.substring(6));
              
              if (data.type === 'parse') {
                parseResult = data;
              } else if (data.type === 'progress') {
                setAIState(prev => ({
                  ...prev,
                  currentStep: data.step,
                  totalSteps: data.total,
                  message: data.message,
                  result: data
                }));
              } else if (data.type === 'complete') {
                setAIState({
                  isProcessing: false,
                  currentStep: 4,
                  totalSteps: 4,
                  message: '处理完成',
                  result: parseResult
                });
                
                // 添加助手消息
                setChatHistory(prev => [
                  ...prev,
                  {
                    role: 'assistant',
                    content: `已完成：${parseResult?.params?.lineSpacing ? `行距调整为 ${parseResult.params.lineSpacing} 倍` : '格式调整已完成'}`
                  }
                ]);
              }
            } catch (e) {
              // 忽略解析错误
            }
          }
        }
      }
    } catch (error) {
      setAIState({
        isProcessing: false,
        currentStep: 0,
        totalSteps: 0,
        message: '处理失败',
        result: null
      });
      
      setChatHistory(prev => [
        ...prev,
        { role: 'assistant', content: '抱歉，处理失败了，请重试。' }
      ]);
    }
  }, [currentFormat, documentState.document?.type, references]);
  
  /**
   * 导出文档
   */
  const exportDocument = useCallback(async (format: 'txt' | 'docx' | 'pdf') => {
    if (!documentState.document) return;
    
    try {
      const response = await fetch('/api/document/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: documentState.document.id,
          format,
          options: {
            includeReferences: true
          }
        })
      });
      
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${documentState.document.name.replace(/\.[^.]+$/, '')}_formatted.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export error:', error);
    }
  }, [documentState.document]);
  
  /**
   * 重置状态
   */
  const reset = useCallback(() => {
    setDocumentState({
      document: null,
      isLoading: false,
      error: null
    });
    setReferences([]);
    setValidationErrors([]);
    setChatHistory([]);
    setCustomTemplate(null);
    setActiveTab('upload');
  }, []);
  
  return {
    // 文档状态
    documentState,
    uploadDocument,
    
    // 模板状态
    templates,
    selectedTemplate,
    setSelectedTemplate,
    customTemplate,
    setCustomTemplate,
    
    // 引用状态
    references,
    setReferences,
    currentFormat,
    setCurrentFormat,
    convertReferences,
    validateAllReferences,
    validationErrors,
    
    // AI状态
    aiState,
    chatHistory,
    sendAIInstruction,
    
    // UI状态
    activeTab,
    setActiveTab,
    showPreview,
    setShowPreview,
    
    // 操作
    exportDocument,
    reset
  };
}
