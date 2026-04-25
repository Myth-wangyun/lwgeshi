/**
 * 模板管理API
 */

import { NextRequest, NextResponse } from 'next/server';
import { BUILT_IN_TEMPLATES, Template } from '@/lib/types';

export async function GET() {
  return NextResponse.json({
    success: true,
    templates: BUILT_IN_TEMPLATES.map(template => ({
      id: template.id,
      name: template.name,
      nameZh: template.nameZh,
      code: template.code,
      description: template.description,
      isBuiltIn: template.isBuiltIn
    }))
  });
}

export async function POST(request: NextRequest) {
  try {
    const { templateId } = await request.json();
    
    const template = BUILT_IN_TEMPLATES.find(t => t.id === templateId);
    
    if (!template) {
      return NextResponse.json(
        { success: false, error: '模板不存在' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      template
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: '获取模板失败' },
      { status: 500 }
    );
  }
}
