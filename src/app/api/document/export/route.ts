/**
 * 文档导出API
 */

import { NextRequest, NextResponse } from 'next/server';

// 创建本地存储（与upload共享）
const documentStore = new Map<string, any>();

// 导出为纯文本（后续可扩展为DOCX/PDF）
export async function POST(request: NextRequest) {
  try {
    const { documentId, format, options } = await request.json();
    
    if (!documentId) {
      return NextResponse.json(
        { success: false, error: '缺少文档ID' },
        { status: 400 }
      );
    }
    
    const document = documentStore.get(documentId);
    
    if (!document) {
      return NextResponse.json(
        { success: false, error: '文档不存在' },
        { status: 404 }
      );
    }
    
    // 根据格式导出
    switch (format) {
      case 'txt':
        return new NextResponse(document.content, {
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Content-Disposition': `attachment; filename="${document.name || 'document'}.txt"`
          }
        });
      
      case 'docx':
        // DOCX导出需要更复杂的处理，这里返回原始内容
        return NextResponse.json({
          success: false,
          error: 'DOCX导出功能开发中，请使用TXT格式导出'
        });
      
      case 'pdf':
        return NextResponse.json({
          success: false,
          error: 'PDF导出功能开发中，请使用TXT格式导出'
        });
      
      default:
        return NextResponse.json({
          success: false,
          error: '不支持的导出格式'
        }, { status: 400 });
    }
    
  } catch (error) {
    console.error('Document export error:', error);
    return NextResponse.json(
      { success: false, error: '导出失败' },
      { status: 500 }
    );
  }
}

// 获取导出支持的格式
export async function GET() {
  return NextResponse.json({
    success: true,
    formats: [
      { id: 'txt', name: '纯文本', description: '导出为TXT文件', available: true },
      { id: 'docx', name: 'Word文档', description: '导出为DOCX文件', available: false },
      { id: 'pdf', name: 'PDF文档', description: '导出为PDF文件', available: false }
    ]
  });
}

// 导出存储引用（供其他模块使用）
export { documentStore };
