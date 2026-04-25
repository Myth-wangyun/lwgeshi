/**
 * 文档解析服务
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
    // 动态导入pdf-parse
    const pdf = await import('pdf-parse' as any);
    const data = await pdf.default(buffer);
    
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
}

// 根据文件类型解析文档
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
      throw new Error(`不支持的文件类型: ${type}`);
  }
}

// 估算参考文献数量
function estimateReferenceCount(content: string): number {
  // 常见的参考文献编号模式
  const patterns = [
    /\[\d+\]/g,           // [1] [2] ...
    /\[\d+,\s*\d+\]/g,   // [1, 2] ...
    /^\[\d+\]/gm,         // 行首[1]
    /^\d+\./gm,           // 1. 2. ...
    /^[a-z]\)/gm,          // a) b) ...
    /\([a-zA-Z]+,\s*\d{4}\)/g  // (Author, 2020)
  ];
  
  let maxCount = 0;
  for (const pattern of patterns) {
    const matches = content.match(pattern);
    if (matches && matches.length > maxCount) {
      maxCount = matches.length;
    }
  }
  
  return maxCount;
}

// 提取参考文献
function extractReferences(content: string): Reference[] {
  const references: Reference[] = [];
  
  // 查找参考文献章节
  const refSectionPattern = /(?:参考文献|References|Literature Cited|Bibliography)[：:\s]*\n?([\s\S]*?)(?=\n\s*\n[A-Z]|$)/i;
  const match = content.match(refSectionPattern);
  
  if (!match) {
    // 尝试全文搜索常见引用格式
    return extractInlineReferences(content);
  }
  
  const refSection = match[1];
  const lines = refSection.split(/\n/);
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const ref = parseReferenceLine(line, i);
    if (ref) {
      references.push(ref);
    }
  }
  
  return references;
}

// 提取行内引用
function extractInlineReferences(content: string): Reference[] {
  const references: Reference[] = [];
  
  // 匹配各种引用格式
  const patterns = [
    // [1] 或 [1,2,3] 格式
    { regex: /\[(\d+(?:\s*,\s*\d+)*)\]\s*([^(]+?)\s*\((?:19|20)\d{2}\)/g, type: 'article' as ReferenceType },
    // (Author, 2020) 格式
    { regex: /\(([A-Z][a-z]+(?:\s*et\s*al\.?)?(?:\s*&\s*[A-Z][a-z]+)?),\s*(19|20)\d{2}[a-z]?\)/g, type: 'article' as ReferenceType },
    // URL格式
    { regex: /\[\d+\]\s*(.+?)\s*Retrieved from\s+(https?:\/\/\S+)/gi, type: 'website' as ReferenceType },
  ];
  
  for (const pattern of patterns) {
    let match;
    while ((match = pattern.regex.exec(content)) !== null) {
      const ref: Reference = {
        id: generateId(),
        type: pattern.type,
        authors: [],
        title: '',
        rawText: match[0],
        formattedText: {}
      };
      
      references.push(ref);
    }
  }
  
  return references;
}

// 解析单条参考文献
function parseReferenceLine(line: string, index: number): Reference | null {
  if (!line || line.length < 5) return null;
  
  // 移除开头的编号
  const cleanedLine = line
    .replace(/^\[\d+\]\s*/, '')
    .replace(/^\d+\.\s*/, '')
    .trim();
  
  if (!cleanedLine) return null;
  
  // 检测引用类型
  const type = detectReferenceType(cleanedLine);
  
  const ref: Reference = {
    id: generateId(),
    type,
    authors: [],
    title: cleanedLine,
    rawText: line,
    formattedText: {}
  };
  
  // 尝试提取作者
  const authorMatch = cleanedLine.match(/^([^(]+?)\s*\(/);
  if (authorMatch) {
    ref.authors = authorMatch[1].split(/[,，]\s*/).map(a => a.trim()).filter(Boolean);
  }
  
  // 尝试提取年份
  const yearMatch = cleanedLine.match(/\((?:19|20)\d{2}[a-z]?\)/);
  if (yearMatch) {
    ref.year = yearMatch[0].replace(/[()]/g, '');
  }
  
  // 尝试提取DOI
  const doiMatch = cleanedLine.match(/doi[:\s]*(10\.\d{4,}\/\S+)/i);
  if (doiMatch) {
    ref.doi = doiMatch[1];
  }
  
  return ref;
}

// 检测参考文献类型
function detectReferenceType(line: string): ReferenceType {
  const lowerLine = line.toLowerCase();
  
  if (lowerLine.includes('journal') || lowerLine.includes(' ieee ') || 
      lowerLine.includes('conference') || lowerLine.includes('proc')) {
    return 'article';
  }
  if (lowerLine.includes('[m]') || lowerLine.includes('book') || 
      lowerLine.includes('press') || lowerLine.includes('publisher')) {
    return 'book';
  }
  if (lowerLine.includes('http') || lowerLine.includes('www') || 
      lowerLine.includes('retrieved from')) {
    return 'website';
  }
  if (lowerLine.includes('thesis') || lowerLine.includes('dissertation') ||
      lowerLine.includes('学位')) {
    return 'thesis';
  }
  if (lowerLine.includes('patent') || lowerLine.includes('专利')) {
    return 'patent';
  }
  
  return 'other';
}

// 生成唯一ID
function generateId(): string {
  return `ref_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// 获取文件类型
export function getFileType(filename: string): DocumentType | null {
  const ext = filename.toLowerCase().split('.').pop();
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

// 验证文件类型
export function validateFileType(type: DocumentType | null): boolean {
  return type !== null;
}

// 验证文件大小
export function validateFileSize(size: number, maxMB: number = 50): boolean {
  return size <= maxMB * 1024 * 1024;
}
