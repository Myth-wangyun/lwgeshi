/**
 * 文档解析服务
 * 使用 pdf-parse 解析 PDF
 */

import { Document, DocumentType, DocumentMetadata, Reference, ReferenceType } from './types';

// 文档解析接口
export interface ParseResult {
  content: string;
  metadata: DocumentMetadata;
  references: Reference[];
  warnings: string[];
}

// PDF解析器（使用pdf-parse）
export async function parsePDF(buffer: Buffer): Promise<ParseResult> {
  try {
    // 动态导入 pdf-parse
    const pdfParse = (await import('pdf-parse')).default;
    
    // 使用 tryLoadAll最新XRef 参数来避免测试文件问题
    const data = await pdfParse(buffer, {
      // 禁用自定义加载，防止访问测试文件
      max: 0,  // 不限制页数
    });
    
    const content = data.text;
    const pages = data.numpages;
    
    // 估算字数
    const wordCount = content.replace(/\s+/g, '').length;
    
    // 提取元数据
    const metadata: DocumentMetadata = {
      title: data.info?.Title || undefined,
      author: data.info?.Author || undefined,
      pages: pages,
      wordCount: wordCount,
      hasReferences: content.toLowerCase().includes('参考文献') || 
                     content.toLowerCase().includes('reference'),
      referenceCount: estimateReferenceCount(content)
    };
    
    // 提取引用
    const references = extractReferences(content);
    
    return {
      content,
      metadata,
      references,
      warnings: []
    };
  } catch (error) {
    console.error('PDF解析详细错误:', error);
    throw new Error(`PDF解析失败: ${error instanceof Error ? error.message : '未知错误'}`);
  }
}

// DOCX解析器（使用mammoth）
export async function parseDOCX(buffer: Buffer): Promise<ParseResult> {
  try {
    const mammoth = await import('mammoth' as any);
    const result = await mammoth.extractRawText({ buffer });
    
    const content = result.value;
    const wordCount = content.replace(/\s+/g, '').length;
    
    const metadata: DocumentMetadata = {
      wordCount: wordCount,
      hasReferences: content.toLowerCase().includes('参考文献') || 
                     content.toLowerCase().includes('reference'),
      referenceCount: estimateReferenceCount(content)
    };
    
    const references = extractReferences(content);
    
    return {
      content,
      metadata,
      references,
      warnings: result.messages.map((m: { message: string }) => m.message)
    };
  } catch (error) {
    throw new Error(`DOCX解析失败: ${error instanceof Error ? error.message : '未知错误'}`);
  }
}

// TXT解析器
export async function parseTXT(buffer: Buffer): Promise<ParseResult> {
  try {
    const content = buffer.toString('utf-8');
    const wordCount = content.replace(/\s+/g, '').length;
    
    const metadata: DocumentMetadata = {
      wordCount: wordCount,
      hasReferences: content.toLowerCase().includes('参考文献') || 
                     content.toLowerCase().includes('reference'),
      referenceCount: estimateReferenceCount(content)
    };
    
    const references = extractReferences(content);
    
    return {
      content,
      metadata,
      references,
      warnings: []
    };
  } catch (error) {
    throw new Error(`TXT解析失败: ${error instanceof Error ? error.message : '未知错误'}`);
  }
}

// 获取文件类型
export function getFileType(fileName: string): DocumentType | null {
  const ext = fileName.toLowerCase().split('.').pop();
  
  switch (ext) {
    case 'pdf':
      return 'pdf';
    case 'docx':
    case 'doc':
      return 'docx';
    case 'txt':
      return 'txt';
    default:
      return null;
  }
}

// 解析文档
export async function parseDocument(
  buffer: Buffer, 
  type: DocumentType
): Promise<ParseResult> {
  switch (type) {
    case 'pdf':
      return parsePDF(buffer);
    case 'docx':
      return parseDOCX(buffer);
    case 'txt':
      return parseTXT(buffer);
    default:
      throw new Error(`不支持的文档类型: ${type}`);
  }
}

// 估算参考文献数量
function estimateReferenceCount(content: string): number {
  // 匹配常见的中文参考文献格式
  // [1] xxx 或 [1]xxx 格式
  const bracketedPattern = /\[\d+\]/g;
  const bracketedMatches = content.match(bracketedPattern);
  
  if (bracketedMatches) {
    return bracketedMatches.length;
  }
  
  // 匹配英文或数字编号的参考文献
  // 1. xxx 或 1 xxx 格式
  const numberedPattern = /^\d+\.\s+\w/gm;
  const numberedMatches = content.match(numberedPattern);
  
  if (numberedMatches) {
    return numberedMatches.length;
  }
  
  return 0;
}

// 提取引用文献
function extractReferences(content: string): Reference[] {
  const references: Reference[] = [];
  
  // 查找参考文献章节
  const refSectionPatterns = [
    /参考文献[\s\S]*?(?=致谢|附录|结论|$)/gi,
    /References[\s\S]*?(?=Acknowledgment|Appendix|Conclusion|$)/gi
  ];
  
  let refContent = '';
  
  for (const pattern of refSectionPatterns) {
    const match = content.match(pattern);
    if (match) {
      refContent = match[0];
      break;
    }
  }
  
  if (!refContent) {
    return references;
  }
  
  // 提取每条引用
  // 格式1: [1] 作者. 标题. 期刊, 年份
  const pattern1 = /\[[\d]+\]\s*([^[\]]+)/g;
  let match;
  
  while ((match = pattern1.exec(refContent)) !== null) {
    const refText = match[1].trim();
    if (refText.length > 10) {
      references.push({
        id: `ref_${references.length + 1}`,
        type: guessReferenceType(refText),
        authors: extractAuthors(refText),
        title: extractTitle(refText),
        year: extractYear(refText),
        rawText: refText
      } as Reference);
    }
  }
  
  return references;
}

// 猜测引用类型
function guessReferenceType(text: string): ReferenceType {
  const lowerText = text.toLowerCase();
  
  if (lowerText.includes('journal') || lowerText.includes('IEEE') || lowerText.includes('conference')) {
    return 'article';
  }
  if (lowerText.includes('book') || lowerText.includes('出版社')) {
    return 'book';
  }
  if (lowerText.includes('thesis') || lowerText.includes(' dissertation') || lowerText.includes('学位论文')) {
    return 'thesis';
  }
  if (lowerText.includes('patent') || lowerText.includes('专利')) {
    return 'patent';
  }
  if (lowerText.includes('http') || lowerText.includes('www') || lowerText.includes('网站')) {
    return 'website';
  }
  
  return 'other';
}

// 提取作者
function extractAuthors(text: string): string[] {
  // 尝试提取中文姓名
  const chinesePattern = /[\u4e00-\u9fa5]{2,4}(?=[\u4e00-\u9fa5]|,|，|$)/g;
  const chineseAuthors = text.match(chinesePattern) || [];
  
  // 尝试提取英文姓名
  const englishPattern = /[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*/g;
  const englishAuthors = text.match(englishPattern) || [];
  
  return [...chineseAuthors, ...englishAuthors].slice(0, 5);
}

// 提取标题
function extractTitle(text: string): string {
  // 尝试提取书名号或引号中的标题
  const quotedPattern = /[《"]([^》"]+)[》"]/;
  const quotedMatch = text.match(quotedPattern);
  if (quotedMatch) {
    return quotedMatch[1];
  }
  
  // 返回前50个字符作为标题
  return text.substring(0, 50).replace(/^\[\d+\]\s*/, '');
}

// 提取年份
function extractYear(text: string): string | undefined {
  const yearPattern = /19\d{2}|20\d{2}/;
  const match = text.match(yearPattern);
  return match ? match[0] : undefined;
}

// 文件大小限制 (50MB)
const MAX_FILE_SIZE = 50 * 1024 * 1024;

// 允许的文件类型
const ALLOWED_TYPES = ['pdf', 'docx', 'doc', 'txt'];

/**
 * 验证文件类型
 */
export function validateFileType(fileName: string): { valid: boolean; error?: string } {
  const ext = fileName.toLowerCase().split('.').pop();
  
  if (!ext) {
    return { valid: false, error: '文件没有扩展名' };
  }
  
  if (!ALLOWED_TYPES.includes(ext)) {
    return { 
      valid: false, 
      error: `不支持的文件类型 .${ext}，仅支持 PDF、DOCX、DOC、TXT` 
    };
  }
  
  return { valid: true };
}

/**
 * 验证文件大小
 */
export function validateFileSize(size: number): { valid: boolean; error?: string } {
  if (size > MAX_FILE_SIZE) {
    const sizeMB = (MAX_FILE_SIZE / (1024 * 1024)).toFixed(0);
    return { 
      valid: false, 
      error: `文件大小超过限制（最大 ${sizeMB}MB）` 
    };
  }
  
  if (size === 0) {
    return { valid: false, error: '文件为空' };
  }
  
  return { valid: true };
}
