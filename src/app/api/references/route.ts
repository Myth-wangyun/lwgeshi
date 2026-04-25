/**
 * 引用文献管理API
 */

import { NextRequest, NextResponse } from 'next/server';
import { validateReferences, findDuplicateReferences, formatReference, formatAllReferences } from '@/lib/citation-formatter';
import { Reference, FormatType } from '@/lib/types';

// 引用存储（临时，生产环境应使用数据库）
const referenceStore = new Map<string, Reference[]>();

export async function POST(request: NextRequest) {
  try {
    const { action, references, format, documentId } = await request.json();
    
    switch (action) {
      case 'validate':
        const validationErrors = validateReferences(references);
        return NextResponse.json({
          success: true,
          errors: validationErrors,
          hasErrors: validationErrors.some(e => e.severity === 'error'),
          hasWarnings: validationErrors.some(e => e.severity === 'warning')
        });
        
      case 'convert':
        if (!format) {
          return NextResponse.json(
            { success: false, error: '未指定目标格式' },
            { status: 400 }
          );
        }
        const convertedRefs = formatAllReferences(references, format as FormatType);
        
        // 如果提供了documentId，则更新存储
        if (documentId) {
          referenceStore.set(documentId, convertedRefs);
        }
        
        return NextResponse.json({
          success: true,
          references: convertedRefs
        });
        
      case 'format':
        if (!format) {
          return NextResponse.json(
            { success: false, error: '未指定格式' },
            { status: 400 }
          );
        }
        const formattedRefs = references.map((ref: Reference) => ({
          ...ref,
          formattedText: {
            ...ref.formattedText,
            [format]: formatReference(ref, format as FormatType)
          }
        }));
        return NextResponse.json({
          success: true,
          references: formattedRefs
        });
        
      case 'checkDuplicates':
        const duplicates = findDuplicateReferences(references);
        return NextResponse.json({
          success: true,
          duplicates,
          hasExactDuplicates: duplicates.exactDuplicates.length > 0,
          hasSimilarReferences: duplicates.similarReferences.length > 0
        });
        
      case 'sort':
        const { sortBy } = await request.json();
        const sortedRefs = sortReferences(references, sortBy);
        return NextResponse.json({
          success: true,
          references: sortedRefs
        });
        
      default:
        return NextResponse.json(
          { success: false, error: '未知的操作类型' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Reference management error:', error);
    return NextResponse.json(
      { success: false, error: '引用管理失败' },
      { status: 500 }
    );
  }
}

/**
 * 排序参考文献
 */
function sortReferences(references: Reference[], sortBy: string): Reference[] {
  const sorted = [...references];
  
  switch (sortBy) {
    case 'author':
      sorted.sort((a, b) => {
        const authorA = a.authors[0] || '';
        const authorB = b.authors[0] || '';
        return authorA.localeCompare(authorB, 'zh-CN');
      });
      break;
      
    case 'year':
      sorted.sort((a, b) => {
        const yearA = parseInt(a.year || '0');
        const yearB = parseInt(b.year || '0');
        return yearB - yearA;
      });
      break;
      
    case 'title':
      sorted.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'));
      break;
      
    case 'appearance':
      // 按原文档中的出现顺序排序（需要position信息）
      sorted.sort((a, b) => {
        const posA = a.position?.start || 0;
        const posB = b.position?.start || 0;
        return posA - posB;
      });
      break;
      
    case 'order':
    default:
      // 保持原有顺序
      break;
  }
  
  // 重新编号
  return sorted.map((ref, index) => ({
    ...ref,
    id: `ref_${index + 1}`
  }));
}
