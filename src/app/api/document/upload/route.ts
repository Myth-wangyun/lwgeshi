/**
 * 文档上传API
 */

import { NextRequest, NextResponse } from 'next/server';
import { parseDocument, getFileType, validateFileType, validateFileSize } from '@/lib/document-parser';
import { Document, DocumentMetadata } from '@/lib/types';

// 临时存储（生产环境应使用数据库）
const documentStore = new Map<string, Document>();

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    
    if (!file) {
      return NextResponse.json(
        { success: false, error: '未上传文件' },
        { status: 400 }
      );
    }
    
    // 验证文件类型
    const fileType = getFileType(file.name);
    if (!validateFileType(fileType)) {
      return NextResponse.json(
        { 
          success: false, 
          error: '不支持的文件格式，请上传 PDF、DOCX 或 TXT 文件' 
        },
        { status: 400 }
      );
    }
    
    // 验证文件大小
    if (!validateFileSize(file.size)) {
      return NextResponse.json(
        { 
          success: false, 
          error: '文件过大，请上传小于 50MB 的文件' 
        },
        { status: 400 }
      );
    }
    
    // 读取文件内容
    const buffer = Buffer.from(await file.arrayBuffer());
    
    // 解析文档
    const parseResult = await parseDocument(buffer, fileType!);
    
    // 创建文档对象
    const documentId = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const document: Document = {
      id: documentId,
      name: file.name,
      type: fileType!,
      size: file.size,
      uploadTime: new Date(),
      content: parseResult.content,
      references: parseResult.references,
      metadata: {
        ...parseResult.metadata,
        hasReferences: parseResult.references.length > 0,
        referenceCount: parseResult.references.length,
        detectedTemplate: detectTemplate(parseResult.content)
      }
    };
    
    // 存储文档
    documentStore.set(documentId, document);
    
    return NextResponse.json({
      success: true,
      documentId,
      document: {
        id: document.id,
        name: document.name,
        type: document.type,
        size: document.size,
        uploadTime: document.uploadTime.toISOString(),
        metadata: document.metadata
      },
      warnings: parseResult.warnings
    });
    
  } catch (error) {
    console.error('Document upload error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: `文档上传失败: ${error instanceof Error ? error.message : '未知错误'}` 
      },
      { status: 500 }
    );
  }
}

// 导出文档存储以供其他API使用
export function getDocumentStore() {
  return documentStore;
}

/**
 * 简单模板检测
 */
function detectTemplate(content: string): string | undefined {
  const lowerContent = content.toLowerCase();
  
  // GB/T 7714 检测
  if (lowerContent.includes('gb/t') || 
      (lowerContent.includes('参考文献') && lowerContent.match(/\[\d+\]/))) {
    return 'gb2015';
  }
  
  // IEEE 检测
  if (lowerContent.includes('[1]') && 
      (lowerContent.includes('ieee') || lowerContent.includes('vol.'))) {
    return 'ieee';
  }
  
  // APA 检测
  if (lowerContent.match(/\([a-z]+,\s*\d{4}/) || 
      lowerContent.includes('doi')) {
    return 'apa7';
  }
  
  return undefined;
}
