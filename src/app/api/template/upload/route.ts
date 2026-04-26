/**
 * 模板文件上传API
 * 支持学校论文格式模板的完整解析
 */

import { NextRequest, NextResponse } from 'next/server';
import { parseDocument, getFileType } from '@/lib/document-parser';
import { TemplateRules } from '@/lib/types';
import { 
  parseSchoolTemplate, 
  generateTemplateReport, 
  ParsedSchoolTemplate 
} from '@/lib/school-template-parser';

// 模板存储
const templateStore = new Map<string, {
  name: string;
  content: string;
  rules: TemplateRules;
  schoolTemplate: ParsedSchoolTemplate;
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
    
    // 使用新的学校模板解析器
    const schoolTemplate = parseSchoolTemplate(parseResult.content, file.name);
    const rules = schoolTemplate.rules;
    
    // 生成模板ID
    const templateId = `custom_${Date.now()}`;
    
    // 存储模板
    templateStore.set(templateId, {
      name: templateName,
      content: parseResult.content,
      rules,
      schoolTemplate,
      uploadTime: new Date()
    });
    
    // 生成完整的分析报告
    const analysisReport = generateTemplateReport(schoolTemplate);
    
    // 提取关键页面信息
    const specialPages = extractSpecialPages(schoolTemplate);
    
    return NextResponse.json({
      success: true,
      templateId,
      template: {
        id: templateId,
        name: templateName,
        fileName: file.name,
        school: schoolTemplate.schoolInfo,
        rules: rules,
        structure: schoolTemplate.structure,
        chapters: schoolTemplate.chapters,
        specialPages,
        analysis: analysisReport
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
 * 提取特殊页面信息
 */
function extractSpecialPages(schoolTemplate: ParsedSchoolTemplate) {
  const pages: Array<{
    name: string;
    required: boolean;
    content: string;
    description: string;
  }> = [];
  
  const { structure, schoolInfo } = schoolTemplate;
  
  // 封面
  if (structure.hasTitlePage) {
    pages.push({
      name: '封面/标题页',
      required: true,
      content: generateTitlePageContent(schoolInfo),
      description: '包含论文题目、学生信息、指导教师等'
    });
  }
  
  // 诚信承诺书
  if (structure.hasCommitmentLetter) {
    pages.push({
      name: '诚信承诺书',
      required: true,
      content: generateCommitmentLetterContent(schoolInfo),
      description: '学生签署的学术诚信承诺'
    });
  }
  
  // 版权授权书
  if (structure.hasCopyrightPage) {
    pages.push({
      name: '版权授权书',
      required: true,
      content: generateCopyrightPageContent(schoolInfo),
      description: '关于学位论文版权使用的授权'
    });
  }
  
  return pages;
}

/**
 * 生成封面内容
 */
function generateTitlePageContent(schoolInfo: any): string {
  return `【封面模板】
学校：${schoolInfo.name || '________________'}
学院：${schoolInfo.college || '________________'}
论文题目：________________
英文题目：________________
学生姓名：________________
学号：________________
专业：________________
班级：________________
指导教师：________________
答辩日期：${schoolInfo.year || '202'}年___月`;
}

/**
 * 生成诚信承诺书内容
 */
function generateCommitmentLetterContent(schoolInfo: any): string {
  return `【诚信承诺书模板】
本人郑重承诺：
本人向学院呈交的论文《________________》，
是在指导教师的指导下，独立进行研究工作所取得的成果。

除文中已经注明引用的内容外，本论文不含任何其他个人或集体
已经发表或撰写过的作品成果。

对本文的研究做出重要贡献的个人和集体，均已在文中以明确方式
标明并致谢。

本人完全意识到本声明的法律结果由本人承担。

年级：________________
专业：________________
班级：________________
承诺人签名：________________
______年______月______日`;
}

/**
 * 生成版权授权书内容
 */
function generateCopyrightPageContent(schoolInfo: any): string {
  return `【版权授权书模板】
本人完全了解${schoolInfo.name || '学校'}有权保留、使用学位论文
纸质版和电子版的规定，即学校有权向国家有关部门或机构送交论文，
允许论文被查阅和借阅等。

本人授权${schoolInfo.name || '学校'}可以公布本学位论文的全部或部分内容，
可编入有关数据库或信息系统进行检索、分析或评价，可以采用影印、
缩印、扫描或拷贝等复制手段保存、汇编本学位论文。

（注：保密的学位论文在解密后适用本授权书。）

学生签名：________________
日期：______年______月______日

指导老师签名：________________
日期：______年______月______日`;
}
