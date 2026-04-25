/**
 * AI指令输入组件
 */

'use client';

import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { Send, Loader2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AIState } from '@/hooks/usePaperFormatter';

interface AIInstructionInputProps {
  onSend: (instruction: string, customTemplate?: any) => Promise<void>;
  aiState: AIState;
  chatHistory: { role: 'user' | 'assistant'; content: string }[];
  disabled?: boolean;
  customTemplate?: any;
  hasTemplate?: boolean;
}

export function AIInstructionInput({
  onSend,
  aiState,
  chatHistory,
  disabled,
  customTemplate,
  hasTemplate
}: AIInstructionInputProps) {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 自动滚动到最新消息
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  // 处理发送
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // 预设指令快捷按钮
  const quickActions = [
    { label: '按模板调整', prompt: '按照模板格式调整', isTemplate: true },
    { label: '调整行距', prompt: '将行距改为1.5倍' },
    { label: '缩进2字符', prompt: '设置首行缩进2字符' },
    { label: '居中对齐', prompt: '标题居中对齐' },
    { label: 'APA格式', prompt: '转换为APA格式' },
    { label: '检查重复', prompt: '检查重复引用' }
  ];

  // 处理发送
  const handleSend = async () => {
    if (!input.trim() || isSending || aiState.isProcessing) return;
    
    setIsSending(true);
    const message = input.trim();
    setInput('');
    
    try {
      await onSend(message, customTemplate);
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* 消息列表 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {chatHistory.length === 0 && !aiState.isProcessing && (
          <div className="text-center py-8">
            <div className="w-12 h-12 mx-auto rounded-full bg-primary/10 flex items-center justify-center mb-3">
              <Sparkles className="w-6 h-6 text-primary" />
            </div>
            <p className="text-sm text-muted-foreground">
              输入您的格式调整指令，AI将帮您完成处理
            </p>
          </div>
        )}
        
        {chatHistory.map((msg, index) => (
          <div
            key={index}
            className={cn(
              'flex',
              msg.role === 'user' ? 'justify-end' : 'justify-start'
            )}
          >
            <div
              className={cn(
                'max-w-[80%] rounded-lg px-4 py-2',
                msg.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted'
              )}
            >
              <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
            </div>
          </div>
        ))}
        
        {/* 处理进度 */}
        {aiState.isProcessing && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-lg px-4 py-3 max-w-[80%]">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm font-medium">{aiState.message}</span>
                </div>
                
                {/* 进度条 */}
                <div className="w-full bg-muted-foreground/20 rounded-full h-1.5">
                  <div
                    className="bg-primary h-1.5 rounded-full transition-all duration-300"
                    style={{
                      width: `${(aiState.currentStep / aiState.totalSteps) * 100}%`
                    }}
                  />
                </div>
                
                {/* 步骤说明 */}
                <div className="text-xs text-muted-foreground">
                  步骤 {aiState.currentStep} / {aiState.totalSteps}
                </div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      {/* 快捷操作 */}
      {chatHistory.length === 0 && !aiState.isProcessing && (
        <div className="px-4 pb-2">
          <p className="text-xs text-muted-foreground mb-2">快捷指令：</p>
          <div className="flex flex-wrap gap-1.5">
            {/* 模板应用按钮 */}
            {hasTemplate && (
              <button
                onClick={() => {
                  setInput('按照模板格式调整');
                  inputRef.current?.focus();
                }}
                className="px-2.5 py-1 text-xs rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                按模板调整
              </button>
            )}
            {/* 其他快捷按钮 */}
            {quickActions.filter(a => !a.isTemplate).map((action) => (
              <button
                key={action.label}
                onClick={() => {
                  setInput(action.prompt);
                  inputRef.current?.focus();
                }}
                className="px-2.5 py-1 text-xs rounded-full bg-muted hover:bg-muted-foreground/20 transition-colors"
              >
                {action.label}
              </button>
            ))}
          </div>
          {!hasTemplate && (
            <p className="text-xs text-muted-foreground mt-2">
              上传模板文件后，可使用"按模板调整"功能
            </p>
          )}
        </div>
      )}
      
      {/* 输入框 */}
      <div className="p-4 border-t bg-background">
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入格式调整指令..."
            disabled={disabled || aiState.isProcessing}
            className="flex-1 resize-none rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            rows={1}
            style={{ minHeight: '40px', maxHeight: '120px' }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isSending || aiState.isProcessing || disabled}
            className={cn(
              'px-4 py-2 rounded-lg bg-primary text-primary-foreground transition-colors',
              'hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          按 Enter 发送，Shift + Enter 换行
        </p>
      </div>
    </div>
  );
}
