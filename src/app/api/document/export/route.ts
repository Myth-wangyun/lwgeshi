/**
 * 文档导出API
 */

import { NextRequest, NextResponse } from 'next/server';
import { Document } from '@/lib/types';
import { getDocumentStore } from '../upload/route';

// 导出为纯文本（后续可扩展为DOCX/PDF）
export async function POST(request: NextRequest) {
  try {
    const { documentId, format, options } = await request.json();
    
    if (!documentId) {
      return NextResponse.json(
        { success: false, error: '文档ID不能为空' },
        { status: 400 }
      );
    }
    
    // 获取文档
    const documentStore = getDocumentStore();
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
        return exportAsText(document, options);
      case 'docx':
        return exportAsDocx(document, options);
      case 'pdf':
        return exportAsPdf(document, options);
      default:
        return exportAsText(document, options);
    }
    
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json(
      { success: false, error: '导出失败' },
      { status: 500 }
    );
  }
}

/**
 * 导出为纯文本
 */
function exportAsText(document: Document, options?: any) {
  let content = document.content;
  
  // 添加参考文献
  if (options?.includeReferences && document.references.length > 0) {
    content += '\n\n参考文献：\n';
    document.references.forEach((ref, index) => {
      const formattedRef = ref.formattedText?.gb2015 || ref.rawText;
      content += `[${index + 1}] ${formattedRef}\n`;
    });
  }
  
  const encoder = new TextEncoder();
  const bytes = encoder.encode(content);
  
  return new Response(bytes, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="${document.name.replace(/\.[^.]+$/, '')}_formatted.txt"`,
      'Content-Length': bytes.length.toString()
    }
  });
}

/**
 * 导出为DOCX（生成简单格式）
 */
function exportAsDocx(document: Document, options?: any) {
  // 简单的HTML格式，实际应用中应使用docx库生成真正的DOCX
  const htmlContent = generateHTMLContent(document, options);
  const encoder = new TextEncoder();
  const bytes = encoder.encode(htmlContent);
  
  return new Response(bytes, {
    headers: {
      'Content-Type': 'application/msword; charset=utf-8',
      'Content-Disposition': `attachment; filename="${document.name.replace(/\.[^.]+$/, '')}_formatted.doc"`,
      'Content-Length': bytes.length.toString()
    }
  });
}

/**
 * 导出为PDF（生成HTML供浏览器打印）
 */
function exportAsPdf(document: Document, options?: any) {
  const htmlContent = generateHTMLContent(document, options);
  const encoder = new TextEncoder();
  const bytes = encoder.encode(htmlContent);
  
  return new Response(bytes, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Disposition': `attachment; filename="${document.name.replace(/\.[^.]+$/, '')}_formatted.html"`,
      'Content-Length': bytes.length.toString()
    }
  });
}

/**
 * 生成HTML内容
 */
function generateHTMLContent(document: Document, options?: any): string {
  const refStyle = `
    .reference { margin-left: 2em; text-indent: -2em; margin-bottom: 0.5em; }
    body { font-family: "Times New Roman", "宋体", serif; font-size: 12pt; line-height: 1.5; }
    h1 { font-size: 16pt; font-weight: bold; text-align: center; }
    h2 { font-size: 14pt; font-weight: bold; }
    h3 { font-size: 13pt; font-weight: bold; }
  `;
  
  let referencesHTML = '';
  if (options?.includeReferences && document.references.length > 0) {
    referencesHTML = `
      <h2>参考文献</h2>
      ${document.references.map((ref, index) => {
        const formattedRef = ref.formattedText?.gb2015 || ref.rawText;
        return `<p class="reference">[${index + 1}] ${escapeHtml(formattedRef)}</p>`;
      }).join('\n')}
    `;
  }
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(document.name)}</title>
  <style>${refStyle}</style>
</head>
<body>
  <pre>${escapeHtml(document.content)}</pre>
  ${referencesHTML}
</body>
</html>
  `.trim();
}

/**
 * HTML转义
 */
function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}
