/**
 * 模板文件上传API
 */

import { NextRequest, NextResponse } from 'next/server';
import { parseDocument, getFileType } from '@/lib/document-parser';
import { TemplateRules, ParagraphRules, FontRules, PageRules } from '@/lib/types';

// 模板存储
const templateStore = new Map<string, {
  name: string;
  content: string;
  rules: TemplateRules;
  uploadTime: Date;
}>();

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const templateName = formData.get('templateName') as string || '自定义模板';
    
    if (!file) {
      return NextResponse.json(
        { success: false, error: '请上传模板文件' },
        { status: 400 }
      );
    }
    
    // 验证文件类型
    const fileType = getFileType(file.name);
    if (!fileType || fileType === 'txt') {
      return NextResponse.json(
        { success: false, error: '不支持的文件格式，请上传 PDF 或 DOCX 文件作为模板' },
        { status: 400 }
      );
    }
    
    // 读取文件
    const buffer = Buffer.from(await file.arrayBuffer());
    
    // 解析文档内容
    const parseResult = await parseDocument(buffer, fileType);
    
    // 分析模板格式规则
    const rules = analyzeTemplateFormat(parseResult.content, file.name);
    
    // 生成模板ID
    const templateId = `custom_${Date.now()}`;
    
    // 存储模板
    templateStore.set(templateId, {
      name: templateName,
      content: parseResult.content,
      rules,
      uploadTime: new Date()
    });
    
    return NextResponse.json({
      success: true,
      templateId,
      template: {
        id: templateId,
        name: templateName,
        fileName: file.name,
        rules: rules,
        analysis: generateAnalysisReport(rules, parseResult)
      }
    });
    
  } catch (error) {
    console.error('Template upload error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: `模板上传失败: ${error instanceof Error ? error.message : '未知错误'}` 
      },
      { status: 500 }
    );
  }
}

// 导出模板存储
export function getTemplateStore() {
  return templateStore;
}

/**
 * 分析模板格式规则
 */
function analyzeTemplateFormat(content: string, fileName: string): TemplateRules {
  const lines = content.split('\n');
  const lowerContent = content.toLowerCase();
  
  // 默认规则
  const rules: TemplateRules = {
    paragraph: {
      lineSpacing: 1.5,
      lineSpacingType: 'multiple',
      firstLineIndent: 2,
      beforeSpacing: 0,
      afterSpacing: 0,
      alignment: 'justify'
    },
    font: {
      chineseFont: '宋体',
      englishFont: 'Times New Roman',
      fontSize: 12,
      fontSizeUnit: 'pt',
      bold: false,
      italic: false,
      fontColor: '#000000'
    },
    page: {
      paperSize: 'A4',
      margins: {
        top: 25.4,
        bottom: 25.4,
        left: 25.4,
        right: 25.4,
        header: 15,
        footer: 15
      },
      orientation: 'portrait'
    },
    citation: {
      style: 'numeric',
      format: 'gb2015',
      includeBibliography: true,
      referenceNumbers: 'bracketed'
    }
  };
  
  // 通过关键词分析格式
  
  // 分析标题格式
  const headingMatches = content.match(/(?:第[一二三四五六七八九十]+章|第\d+[.．]?\d*|第[1-9]\d*节|Chapter\s+\d+|Section\s+\d+)/gi);
  if (headingMatches && headingMatches.length > 0) {
    rules.headingStyles = [];
    // 一级标题
    rules.headingStyles.push({
      level: 1,
      text: '章标题',
      fontSize: 16,
      bold: true,
      alignment: 'center'
    });
    // 二级标题
    rules.headingStyles.push({
      level: 2,
      text: '1.1',
      fontSize: 14,
      bold: true,
      alignment: 'left'
    });
    // 三级标题
    rules.headingStyles.push({
      level: 3,
      text: '1.1.1',
      fontSize: 13,
      bold: true,
      alignment: 'left'
    });
  }
  
  // 检测行距
  if (lowerContent.includes('1.5') || lowerContent.includes('一倍半')) {
    rules.paragraph.lineSpacing = 1.5;
  } else if (lowerContent.includes('2.0') || lowerContent.includes('两倍')) {
    rules.paragraph.lineSpacing = 2.0;
  } else if (lowerContent.includes('1.0') || lowerContent.includes('单倍')) {
    rules.paragraph.lineSpacing = 1.0;
  }
  
  // 检测首行缩进
  if (lowerContent.includes('首行缩进')) {
    const indentMatch = lowerContent.match(/首行缩进[为]?\s*(\d+)\s*字符?/);
    if (indentMatch) {
      rules.paragraph.firstLineIndent = parseInt(indentMatch[1]);
    }
  }
  
  // 检测对齐方式
  if (lowerContent.includes('居中') || lowerContent.includes('中间')) {
    rules.paragraph.alignment = 'center';
  } else if (lowerContent.includes('左对齐')) {
    rules.paragraph.alignment = 'left';
  } else if (lowerContent.includes('两端对齐') || lowerContent.includes('分散对齐')) {
    rules.paragraph.alignment = 'justify';
  }
  
  // 检测字体
  if (lowerContent.includes('黑体')) {
    rules.font.chineseFont = '黑体';
  }
  if (lowerContent.includes('楷体') || lowerContent.includes('楷书')) {
    rules.font.chineseFont = '楷体';
  }
  if (lowerContent.includes('微软雅黑')) {
    rules.font.chineseFont = '微软雅黑';
  }
  if (lowerContent.includes('times new roman')) {
    rules.font.englishFont = 'Times New Roman';
  }
  if (lowerContent.includes('arial')) {
    rules.font.englishFont = 'Arial';
  }
  
  // 检测字号
  const fontSizePatterns = [
    /(\d+)\s*[号级]?(?=宋体|黑体|楷体|正文)/i,
    /小四/i,
    /五号/i,
    /四号/i
  ];
  
  if (lowerContent.includes('小四') || lowerContent.match(/\d+\.5.*号/)) {
    rules.font.fontSize = 14;
  } else if (lowerContent.includes('五号')) {
    rules.font.fontSize = 10.5;
  } else if (lowerContent.includes('四号')) {
    rules.font.fontSize = 14;
  } else if (lowerContent.match(/\d+\s*号/)) {
    const match = content.match(/(\d+)\s*号/);
    if (match) {
      rules.font.fontSize = parseInt(match[1]);
    }
  }
  
  // 检测页边距
  if (lowerContent.includes('页边距') || lowerContent.includes('边距')) {
    const marginMatch = lowerContent.match(/上[下左右]?\s*[:为]?\s*(\d+(?:\.\d+)?)\s*mm/i);
    if (marginMatch) {
      rules.page.margins.top = parseFloat(marginMatch[1]);
    }
  }
  
  // 检测纸张大小
  if (lowerContent.includes('a4') || lowerContent.includes('A4')) {
    rules.page.paperSize = 'A4';
  } else if (lowerContent.includes('letter')) {
    rules.page.paperSize = 'Letter';
  }
  
  // 检测引用格式
  if (lowerContent.includes('gb/t') || lowerContent.includes('7714')) {
    rules.citation.format = 'gb2015';
    rules.citation.style = 'numeric';
  } else if (lowerContent.includes('ieee')) {
    rules.citation.format = 'ieee';
    rules.citation.style = 'numeric';
  } else if (lowerContent.includes('apa')) {
    rules.citation.format = 'apa7';
    rules.citation.style = 'author-date';
  } else if (lowerContent.includes('mla')) {
    rules.citation.format = 'mla9';
    rules.citation.style = 'author-title';
  }
  
  return rules;
}

/**
 * 生成分析报告
 */
function generateAnalysisReport(rules: TemplateRules, parseResult: any): string {
  const parts: string[] = [];
  
  parts.push(`从模板文件中提取到以下格式要求：\n`);
  
  // 段落格式
  parts.push(`【段落格式】`);
  parts.push(`- 行距：${rules.paragraph.lineSpacing}倍`);
  parts.push(`- 首行缩进：${rules.paragraph.firstLineIndent}字符`);
  parts.push(`- 对齐方式：${getAlignmentText(rules.paragraph.alignment)}`);
  
  // 字体格式
  parts.push(`\n【字体格式】`);
  parts.push(`- 中文字体：${rules.font.chineseFont}`);
  parts.push(`- 西文字体：${rules.font.englishFont}`);
  parts.push(`- 字号：${rules.font.fontSize}pt`);
  
  // 页面格式
  parts.push(`\n【页面格式】`);
  parts.push(`- 纸张大小：${rules.page.paperSize}`);
  parts.push(`- 页边距：上${rules.page.margins.top}mm 下${rules.page.margins.bottom}mm 左${rules.page.margins.left}mm 右${rules.page.margins.right}mm`);
  
  // 引用格式
  parts.push(`\n【引用格式】`);
  parts.push(`- 格式标准：${getCitationFormatText(rules.citation.format)}`);
  parts.push(`- 引用样式：${rules.citation.style === 'numeric' ? '顺序编码制' : rules.citation.style === 'author-date' ? '著者-出版年制' : '著者-题名制'}`);
  
  // 参考文献信息
  if (parseResult.references && parseResult.references.length > 0) {
    parts.push(`\n【参考文献】`);
    parts.push(`- 检测到 ${parseResult.references.length} 条参考文献`);
  }
  
  parts.push(`\n\n您可以对AI说"按照模板格式调整我的论文"来应用这些格式要求。`);
  
  return parts.join('\n');
}

function getAlignmentText(alignment: string): string {
  const map: Record<string, string> = {
    'left': '左对齐',
    'center': '居中',
    'right': '右对齐',
    'justify': '两端对齐'
  };
  return map[alignment] || alignment;
}

function getCitationFormatText(format: string): string {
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
