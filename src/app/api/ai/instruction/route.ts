/**
 * AI指令处理API - 流式响应
 */

import { NextRequest, NextResponse } from 'next/server';
import { parseInstruction } from '@/lib/ai-instruction';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const { instruction, context, references, customTemplate } = await request.json();
    
    if (!instruction) {
      return NextResponse.json(
        { error: '指令不能为空' },
        { status: 400 }
      );
    }
    
    // 解析指令
    const parsed = await parseInstruction(instruction, context, customTemplate);
    
    // 创建流式响应
    const encoder = new TextEncoder();
    
    const stream = new ReadableStream({
      async start(controller) {
        // 发送解析结果
        const parseResult = `data: ${JSON.stringify({
          type: 'parse',
          action: parsed.action,
          confidence: parsed.confidence,
          params: parsed.params,
          suggestions: parsed.suggestions
        })}\n\n`;
        controller.enqueue(encoder.encode(parseResult));
        
        // 根据动作类型生成不同响应
        const action = instruction.toLowerCase();
        
        // 检查是否是模板应用指令
        const isTemplateApply = action.includes('模板') && 
          (action.includes('按') || action.includes('应用') || action.includes('调整'));
        
        // 模拟处理过程
        await simulateProcess(controller, encoder, parsed, isTemplateApply ? customTemplate : null);
        
        // 发送完成信号
        const complete = `data: ${JSON.stringify({
          type: 'complete',
          success: true,
          message: isTemplateApply ? '已按照模板格式调整完成' : '处理完成'
        })}\n\n`;
        controller.enqueue(encoder.encode(complete));
        
        controller.close();
      }
    });
    
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
    
  } catch (error) {
    console.error('AI instruction error:', error);
    return NextResponse.json(
      { error: '指令处理失败' },
      { status: 500 }
    );
  }
}

/**
 * 模拟处理过程
 */
async function simulateProcess(
  controller: ReadableStreamDefaultController,
  encoder: TextEncoder,
  parsed: Awaited<ReturnType<typeof parseInstruction>>,
  customTemplate: any = null
) {
  const delays = [500, 800, 300, 600];
  let cumulativeDelay = 0;
  
  // 步骤1：理解指令
  await sleep(500);
  cumulativeDelay += 500;
  
  const step1 = `data: ${JSON.stringify({
    type: 'progress',
    step: 1,
    total: 4,
    message: '理解指令',
    detail: customTemplate ? '识别为模板应用指令' : getActionDescription(parsed.action),
    progress: Math.round(cumulativeDelay / 2)
  })}\n\n`;
  controller.enqueue(encoder.encode(step1));
  
  // 步骤2：分析文档
  await sleep(800);
  cumulativeDelay += 800;
  
  const step2 = `data: ${JSON.stringify({
    type: 'progress',
    step: 2,
    total: 4,
    message: '分析文档结构',
    detail: customTemplate ? `读取模板格式要求` : '扫描文档格式信息',
    progress: Math.round(cumulativeDelay / 2)
  })}\n\n`;
  controller.enqueue(encoder.encode(step2));
  
  // 步骤3：应用格式
  await sleep(300);
  cumulativeDelay += 300;
  
  const step3 = `data: ${JSON.stringify({
    type: 'progress',
    step: 3,
    total: 4,
    message: '应用格式调整',
    detail: customTemplate ? generateTemplateApplyDetails(customTemplate) : getFormatDetails(parsed),
    progress: Math.round(cumulativeDelay / 2)
  })}\n\n`;
  controller.enqueue(encoder.encode(step3));
  
  // 步骤4：完成
  await sleep(600);
  cumulativeDelay += 600;
  
  const step4 = `data: ${JSON.stringify({
    type: 'progress',
    step: 4,
    total: 4,
    message: '验证结果',
    detail: customTemplate ? '格式调整已完成' : '检查格式一致性',
    progress: 100
  })}\n\n`;
  controller.enqueue(encoder.encode(step4));
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function getActionDescription(action: string): string {
  const descriptions: Record<string, string> = {
    format_paragraph: '识别为段落格式调整指令',
    format_font: '识别为字体格式调整指令',
    format_page: '识别为页面格式调整指令',
    convert_citation: '识别为引用格式转换指令',
    sort_references: '识别为文献排序指令',
    add_reference: '识别为添加引用指令',
    check_duplicates: '识别为重复检查指令',
    format_heading: '识别为标题格式指令',
    unknown: '无法识别的指令格式'
  };
  return descriptions[action] || '未知操作';
}

function getFormatDetails(parsed: Awaited<ReturnType<typeof parseInstruction>>): string {
  const { action, params } = parsed;
  
  const details: Record<string, string> = {
    format_paragraph: params.lineSpacing 
      ? `设置行距为 ${params.lineSpacing} 倍`
      : params.alignment 
        ? `设置对齐方式为 ${params.alignment}`
        : params.firstLineIndent !== undefined 
          ? `设置首行缩进 ${params.firstLineIndent} 字符`
          : '调整段落格式',
    format_font: params.fontSize 
      ? `设置字号为 ${params.fontSize} pt`
      : params.fontName 
        ? `设置字体为 ${params.fontName}`
        : '调整字体格式',
    convert_citation: params.toFormat 
      ? `转换为 ${params.toFormat} 格式`
      : '转换引用格式',
    sort_references: `按 ${params.sortBy || '默认'} 方式排序`,
    format_heading: `调整 ${params.headingLevel || 1} 级标题`,
    unknown: '执行通用处理'
  };
  
  return details[action] || '应用格式调整';
}

/**
 * 生成模板应用详情
 */
function generateTemplateApplyDetails(template: any): string {
  if (!template || !template.rules) {
    return '应用模板格式';
  }
  
  const rules = template.rules;
  const parts: string[] = [];
  
  if (rules.paragraph) {
    parts.push(`行距: ${rules.paragraph.lineSpacing}倍`);
    parts.push(`首行缩进: ${rules.paragraph.firstLineIndent}字符`);
  }
  
  if (rules.font) {
    parts.push(`字体: ${rules.font.chineseFont}/${rules.font.englishFont}`);
    parts.push(`字号: ${rules.font.fontSize}pt`);
  }
  
  if (rules.page) {
    parts.push(`纸张: ${rules.page.paperSize}`);
  }
  
  return parts.join(' | ') || '应用模板格式';
}
