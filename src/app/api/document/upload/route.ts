/**
 * 文档上传API
 */

import { NextRequest, NextResponse } from 'next/server';
import { parseDocument, getFileType } from '@/lib/document-parser';
import { Document, DocumentMetadata, Reference } from '@/lib/types';

// 临时存储（生产环境应使用数据库）
const documentStore = new Map<string, Document>();

// 文件大小限制 (50MB)
const MAX_FILE_SIZE = 50 * 1024 * 1024;

// 允许的文件类型
const ALLOWED_TYPES = ['pdf', 'docx', 'doc', 'txt'];

/**
 * 验证文件类型
 */
function validateFileType(fileName: string): { valid: boolean; error?: string } {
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
function validateFileSize(size: number): { valid: boolean; error?: string } {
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

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const documentName = formData.get('documentName') as string || '未命名文档';
    
    if (!file) {
      return NextResponse.json(
        { 
          success: false, 
          error: '请上传文件' 
        },
        { status: 400 }
      );
    }
    
    // 验证文件类型
    const typeValidation = validateFileType(file.name);
    if (!typeValidation.valid) {
      return NextResponse.json(
        { 
          success: false, 
          error: typeValidation.error 
        },
        { status: 400 }
      );
    }
    
    // 验证文件大小
    const sizeValidation = validateFileSize(file.size);
    if (!sizeValidation.valid) {
      return NextResponse.json(
        { 
          success: false, 
          error: sizeValidation.error 
        },
        { status: 400 }
      );
    }
    
    // 获取文件类型
    const fileType = getFileType(file.name);
    if (!fileType) {
      return NextResponse.json(
        { 
          success: false, 
          error: '无法识别文件类型' 
        },
        { status: 400 }
      );
    }
    
    // 读取文件内容
    const buffer = Buffer.from(await file.arrayBuffer());
    
    // 解析文档
    const parseResult = await parseDocument(buffer, fileType);
    
    // 创建文档对象
    const document: Document = {
      id: `doc_${Date.now()}`,
      name: documentName,
      fileName: file.name,
      fileType: fileType,
      type: fileType,
      size: file.size,
      content: parseResult.content,
      metadata: parseResult.metadata,
      references: parseResult.references,
      uploadTime: new Date(),
      wordCount: parseResult.metadata.wordCount,
      referenceCount: parseResult.references.length,
      hasReferences: parseResult.metadata.hasReferences
    };
    
    // 存储文档
    documentStore.set(document.id, document);
    
    // 返回结果
    return NextResponse.json({
      success: true,
      document: {
        id: document.id,
        name: document.name,
        fileName: document.fileName,
        fileType: document.fileType,
        uploadTime: document.uploadTime,
        metadata: document.metadata,
        referenceCount: document.referenceCount,
        hasReferences: document.hasReferences,
        preview: document.content.substring(0, 500)
      },
      references: document.references.slice(0, 10),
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

// 获取文档列表
export async function GET() {
  const documents = Array.from(documentStore.values()).map(doc => ({
    id: doc.id,
    name: doc.name,
    fileName: doc.fileName,
    fileType: doc.fileType,
    uploadTime: doc.uploadTime,
    wordCount: doc.metadata.wordCount,
    referenceCount: doc.referenceCount,
    hasReferences: doc.hasReferences
  }));
  
  return NextResponse.json({
    success: true,
    documents
  });
}

// 导出文档存储（供其他API使用）
export { documentStore };
