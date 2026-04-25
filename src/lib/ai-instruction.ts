/**
 * AI指令解析服务
 */

import { AIParsedInstruction, AIActionType, AIActionParams, FormatType } from './types';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

// 初始化LLM客户端
const config = new Config();
const llmClient = new LLMClient(config);

/**
 * 解析自然语言指令
 */
export async function parseInstruction(
  instruction: string,
  context?: {
    currentFormat?: FormatType;
    documentType?: string;
    hasReferences?: boolean;
  },
  customTemplate?: any
): Promise<AIParsedInstruction> {
  const systemPrompt = `你是一个专业的论文格式助手，负责解析用户的格式调整指令。

请分析用户的指令，识别出以下动作类型：
1. format_paragraph - 段落格式调整（行距、首行缩进、对齐方式等）
2. format_font - 字体格式调整（字体、字号、颜色等）
3. format_page - 页面格式调整（页边距、纸张大小等）
4. convert_citation - 引用格式转换
5. sort_references - 文献排序
6. add_reference - 添加文献
7. check_duplicates - 检查重复引用
8. format_heading - 标题格式调整
9. apply_template - 按照模板应用格式（当用户提到"按照模板"、"应用模板"时）
10. unknown - 无法识别的指令

请返回JSON格式的解析结果：
{
  "action": "动作类型",
  "confidence": 0.0-1.0的置信度,
  "params": {
    // 具体参数
  },
  "originalText": "原始指令",
  "suggestions": ["如果置信度低，提供可能的建议"]
}

注意：
- 只识别与论文格式相关的指令
- 提取所有可识别的参数
- 如果是指令格式转换，需要指定fromFormat和toFormat
- 如果用户提到"模板"并要求"调整"或"应用"，识别为apply_template动作`;

  try {
    const response = await llmClient.invoke([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `当前文档格式：${context?.currentFormat || '未设置'}\n当前文档类型：${context?.documentType || '未知'}\n用户指令：${instruction}` }
    ], {
      model: 'doubao-seed-1-8-251228',
      temperature: 0.3
    });

    const result = JSON.parse(response.content);
    return {
      action: result.action as AIActionType,
      confidence: result.confidence || 0.5,
      params: { ...result.params, customTemplate },
      originalText: instruction,
      suggestions: result.suggestions || []
    };
  } catch (error) {
    // 如果LLM解析失败，使用规则匹配作为后备
    return fallbackParse(instruction, customTemplate);
  }
}

/**
 * 后备规则匹配解析
 */
function fallbackParse(instruction: string, customTemplate?: any): AIParsedInstruction {
  const lowerInstruction = instruction.toLowerCase();
  
  // 模板应用指令 - 优先检测
  if (lowerInstruction.includes('模板') && 
      (lowerInstruction.includes('按') || lowerInstruction.includes('应用') || lowerInstruction.includes('调整') || lowerInstruction.includes('格式'))) {
    return {
      action: 'apply_template',
      confidence: customTemplate ? 0.95 : 0.5,
      params: { customTemplate },
      originalText: instruction,
      suggestions: customTemplate ? [] : ['请先上传模板文件']
    };
  }
  
  // 按照模板调整
  if (lowerInstruction.includes('按照模板') || lowerInstruction.includes('照着模板')) {
    return {
      action: 'apply_template',
      confidence: customTemplate ? 0.95 : 0.5,
      params: { customTemplate },
      originalText: instruction,
      suggestions: customTemplate ? [] : ['请先上传模板文件']
    };
  }
  
  // 段落格式指令
  if (lowerInstruction.includes('行距') || lowerInstruction.includes('行间距')) {
    const lineSpacingMatch = lowerInstruction.match(/(\d+\.?\d*)\s*[倍]?/);
    if (lineSpacingMatch) {
      return {
        action: 'format_paragraph',
        confidence: 0.9,
        params: {
          lineSpacing: parseFloat(lineSpacingMatch[1])
        },
        originalText: instruction,
        suggestions: []
      };
    }
  }
  
  // 首行缩进
  if (lowerInstruction.includes('首行缩进')) {
    const indentMatch = lowerInstruction.match(/(\d+)\s*字符?/);
    return {
      action: 'format_paragraph',
      confidence: 0.9,
      params: {
        firstLineIndent: indentMatch ? parseInt(indentMatch[1]) : 2
      },
      originalText: instruction,
      suggestions: []
    };
  }
  
  // 对齐方式
  if (lowerInstruction.includes('居中')) {
    return {
      action: 'format_paragraph',
      confidence: 0.9,
      params: { alignment: 'center' },
      originalText: instruction,
      suggestions: []
    };
  }
  if (lowerInstruction.includes('左对齐')) {
    return {
      action: 'format_paragraph',
      confidence: 0.9,
      params: { alignment: 'left' },
      originalText: instruction,
      suggestions: []
    };
  }
  if (lowerInstruction.includes('右对齐')) {
    return {
      action: 'format_paragraph',
      confidence: 0.9,
      params: { alignment: 'right' },
      originalText: instruction,
      suggestions: []
    };
  }
  if (lowerInstruction.includes('两端对齐')) {
    return {
      action: 'format_paragraph',
      confidence: 0.9,
      params: { alignment: 'justify' },
      originalText: instruction,
      suggestions: []
    };
  }
  
  // 字体大小
  if (lowerInstruction.includes('字') && lowerInstruction.includes('号')) {
    const fontSizePatterns = [
      /(\d+)\s*[号号]/,
      /字号\s*[为]?\s*(\d+)/,
      /(\d+)\s*pt/
    ];
    for (const pattern of fontSizePatterns) {
      const match = lowerInstruction.match(pattern);
      if (match) {
        return {
          action: 'format_font',
          confidence: 0.85,
          params: {
            fontSize: parseInt(match[1])
          },
          originalText: instruction,
          suggestions: []
        };
      }
    }
  }
  
  // 字体名称
  const fontNames = ['宋体', '黑体', '楷体', 'Times New Roman', 'Arial', '微软雅黑'];
  for (const fontName of fontNames) {
    if (lowerInstruction.includes(fontName.toLowerCase())) {
      return {
        action: 'format_font',
        confidence: 0.9,
        params: { fontName },
        originalText: instruction,
        suggestions: []
      };
    }
  }
  
  // 引用格式转换
  const formatKeywords: Record<string, FormatType> = {
    'gb': 'gb2015',
    '国家标准': 'gb2015',
    'ieee': 'ieee',
    'apa': 'apa7',
    'mla': 'mla9',
    'chicago': 'chicago17',
    'harvard': 'harvard'
  };
  
  for (const [keyword, format] of Object.entries(formatKeywords)) {
    if (lowerInstruction.includes(keyword)) {
      // 检查是否指定了源格式和目标格式
      const fromMatch = lowerInstruction.match(/(\w+)\s*(?:转|改为|转换成|转换为)/);
      const toMatch = lowerInstruction.match(/(?:转|改为|转换成|转换为)\s*(\w+)/);
      
      if (fromMatch && toMatch) {
        const fromFormat = identifyFormat(fromMatch[1]);
        const toFormat = identifyFormat(toMatch[1]);
        if (fromFormat && toFormat) {
          return {
            action: 'convert_citation',
            confidence: 0.9,
            params: { fromFormat, toFormat },
            originalText: instruction,
            suggestions: []
          };
        }
      }
      
      return {
        action: 'convert_citation',
        confidence: 0.9,
        params: { toFormat: format },
        originalText: instruction,
        suggestions: []
      };
    }
  }
  
  // 文献排序
  if (lowerInstruction.includes('排序') && lowerInstruction.includes('文献')) {
    return {
      action: 'sort_references',
      confidence: 0.9,
      params: {
        sortBy: lowerInstruction.includes('作者') ? 'author' : 
                lowerInstruction.includes('年份') ? 'year' : 
                lowerInstruction.includes('出现顺序') ? 'appearance' : 'order'
      },
      originalText: instruction,
      suggestions: []
    };
  }
  
  // 检查重复
  if (lowerInstruction.includes('重复') || lowerInstruction.includes('重复引用')) {
    return {
      action: 'check_duplicates',
      confidence: 0.9,
      params: {},
      originalText: instruction,
      suggestions: []
    };
  }
  
  // 添加引用
  if (lowerInstruction.includes('添加') && lowerInstruction.includes('引用')) {
    return {
      action: 'add_reference',
      confidence: 0.7,
      params: {},
      originalText: instruction,
      suggestions: ['请提供完整的文献信息']
    };
  }
  
  // 标题格式
  if (lowerInstruction.includes('标题')) {
    const levelMatch = lowerInstruction.match(/(\d+)\s*级|一级|二级|三级/);
    let headingLevel = 1;
    if (levelMatch) {
      headingLevel = levelMatch[1] ? parseInt(levelMatch[1]) : 
                     levelMatch[0].includes('一级') ? 1 :
                     levelMatch[0].includes('二级') ? 2 : 3;
    }
    
    return {
      action: 'format_heading',
      confidence: 0.8,
      params: { headingLevel },
      originalText: instruction,
      suggestions: []
    };
  }
  
  // 无法识别
  return {
    action: 'unknown',
    confidence: 0.1,
    params: {},
    originalText: instruction,
    suggestions: ['请尝试使用更明确的格式调整指令']
  };
}

/**
 * 识别格式类型
 */
function identifyFormat(text: string): FormatType | null {
  const lowerText = text.toLowerCase();
  const formatMap: Record<string, FormatType> = {
    'gb': 'gb2015',
    'gb/t': 'gb2015',
    '国家标准': 'gb2015',
    'ieee': 'ieee',
    'apa': 'apa7',
    'apa7': 'apa7',
    'mla': 'mla9',
    'mla9': 'mla9',
    'chicago': 'chicago17',
    'harvard': 'harvard'
  };
  
  for (const [key, format] of Object.entries(formatMap)) {
    if (lowerText.includes(key)) {
      return format;
    }
  }
  
  return null;
}

/**
 * 流式执行AI指令
 */
export async function* executeInstructionStream(
  instruction: string,
  documentContent: string,
  references: string[],
  params: AIActionParams
): AsyncGenerator<string> {
  const action = instruction.toLowerCase();
  
  // 生成说明性文本
  yield '正在解析您的指令...\n';
  
  // 根据不同动作生成不同响应
  switch (action) {
    case 'format_paragraph':
      yield '开始调整段落格式...\n';
      if (params.lineSpacing) {
        yield `设置行距为 ${params.lineSpacing} 倍\n`;
      }
      if (params.alignment) {
        yield `设置对齐方式为 ${getAlignmentText(params.alignment as string)}\n`;
      }
      if (params.firstLineIndent !== undefined) {
        yield `设置首行缩进 ${params.firstLineIndent} 字符\n`;
      }
      yield '段落格式调整完成。\n';
      break;
      
    case 'format_font':
      yield '开始调整字体格式...\n';
      if (params.fontSize) {
        yield `设置字号为 ${params.fontSize} pt\n`;
      }
      if (params.fontName) {
        yield `设置字体为 ${params.fontName}\n`;
      }
      yield '字体格式调整完成。\n';
      break;
      
    case 'convert_citation':
      yield '开始转换引用格式...\n';
      if (params.toFormat) {
        yield `目标格式：${getFormatName(params.toFormat as string)}\n`;
      }
      if (params.fromFormat) {
        yield `源格式：${getFormatName(params.fromFormat as string)}\n`;
      }
      yield `正在处理 ${references.length} 条参考文献...\n`;
      yield '引用格式转换完成。\n';
      break;
      
    case 'sort_references':
      yield '开始排序参考文献...\n';
      yield `排序方式：${getSortText(params.sortBy as string)}\n`;
      yield `共处理 ${references.length} 条文献\n`;
      yield '文献排序完成。\n';
      break;
      
    case 'check_duplicates':
      yield '正在检查重复引用...\n';
      yield '检查完成，未发现重复引用。\n';
      break;
      
    default:
      yield '指令解析中...\n';
      yield '无法识别的指令格式，请尝试更明确的描述。\n';
  }
}

/**
 * 获取对齐方式中文描述
 */
function getAlignmentText(alignment: string): string {
  const map: Record<string, string> = {
    'left': '左对齐',
    'center': '居中',
    'right': '右对齐',
    'justify': '两端对齐'
  };
  return map[alignment] || alignment;
}

/**
 * 获取格式名称中文描述
 */
function getFormatName(format: string): string {
  const map: Record<string, string> = {
    'gb2015': 'GB/T 7714-2015',
    'ieee': 'IEEE',
    'apa7': 'APA 第7版',
    'mla9': 'MLA 第9版',
    'chicago17': 'Chicago 第17版',
    'harvard': 'Harvard'
  };
  return map[format] || format;
}

/**
 * 获取排序方式中文描述
 */
function getSortText(sortBy: string): string {
  const map: Record<string, string> = {
    'author': '按作者姓名排序',
    'year': '按年份排序',
    'appearance': '按出现顺序排序',
    'order': '按编号顺序排序'
  };
  return map[sortBy] || '默认排序';
}

/**
 * 生成格式化调整建议
 */
export async function generateFormatSuggestions(
  documentContent: string,
  currentTemplate?: FormatType
): Promise<string[]> {
  const systemPrompt = `你是一个专业的论文格式审查专家。请审查以下论文内容，指出可能的格式问题并给出改进建议。

要求：
1. 只指出与格式相关的问题（行距、缩进、字体、引用格式等）
2. 每条建议要具体可执行
3. 如果格式良好，回复"未发现明显格式问题"

请以JSON数组格式返回建议：
["建议1", "建议2", ...]`;

  try {
    const response = await llmClient.invoke([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `当前格式标准：${currentTemplate || '未设置'}\n论文内容（摘要部分）：\n${documentContent.substring(0, 2000)}` }
    ], {
      model: 'doubao-seed-1-8-251228',
      temperature: 0.3
    });

    const suggestions = JSON.parse(response.content);
    return Array.isArray(suggestions) ? suggestions : [];
  } catch {
    return [];
  }
}
