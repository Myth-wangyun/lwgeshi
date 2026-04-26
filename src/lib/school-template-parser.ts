/**
 * 学校论文模板格式解析器
 * 专门处理中国高校论文格式规范
 */

import { TemplateRules, ParagraphRules, FontRules, PageRules, HeadingStyle } from './types';

// 学校模板结构
export interface SchoolTemplateStructure {
  // 必选页面
  hasTitlePage: boolean;          // 封面/标题页
  hasCommitmentLetter: boolean;    // 诚信承诺书
  hasCopyrightPage: boolean;       // 版权授权书
  hasAbstractChinese: boolean;     // 中文摘要
  hasAbstractEnglish: boolean;     // 英文摘要
  hasContents: boolean;           // 目录
  hasMainBody: boolean;           // 正文
  hasReferences: boolean;         // 参考文献
  hasAcknowledgment: boolean;     // 致谢
  hasAppendix: boolean;            // 附录
  
  // 可选页面
  hasExtraPages: string[];         // 其他页面
}

// 学校信息
export interface SchoolInfo {
  name: string;                    // 学校名称
  college: string;                 // 学院名称
  templateName: string;            // 模板名称
  year: string;                    // 年份
}

// 完整的模板信息
export interface ParsedSchoolTemplate {
  schoolInfo: SchoolInfo;
  structure: SchoolTemplateStructure;
  rules: TemplateRules;
  chapters: ChapterInfo[];
  additionalRequirements: string[];
}

// 章节信息
export interface ChapterInfo {
  number: string;                  // 章节编号
  title: string;                   // 章节标题
  requirements: string;            // 章节要求
  level: number;                   // 标题级别
}

// 默认章节结构（中国高校论文）
export const DEFAULT_CHAPTER_STRUCTURE: ChapterInfo[] = [
  { number: '1', title: '引言/绪论', requirements: '研究背景、意义、目标、内容', level: 1 },
  { number: '2', title: '相关技术/理论基础', requirements: '相关技术介绍、理论基础', level: 1 },
  { number: '3', title: '系统/方法设计', requirements: '系统架构、设计方案、实现方法', level: 1 },
  { number: '4', title: '实现/实验', requirements: '实现过程、实验验证、结果分析', level: 1 },
  { number: '5', title: '总结与展望', requirements: '工作总结、不足与展望', level: 1 },
];

/**
 * 解析学校论文模板
 */
export function parseSchoolTemplate(
  content: string,
  fileName: string
): ParsedSchoolTemplate {
  const lowerContent = content.toLowerCase();
  const lines = content.split('\n');
  
  // 1. 提取学校信息
  const schoolInfo = extractSchoolInfo(content, fileName);
  
  // 2. 识别页面结构
  const structure = identifyPageStructure(content);
  
  // 3. 提取格式规则
  const rules = extractFormatRules(content);
  
  // 4. 识别章节结构
  const chapters = identifyChapters(content);
  
  // 5. 提取其他要求
  const additionalRequirements = extractRequirements(content);
  
  return {
    schoolInfo,
    structure,
    rules,
    chapters,
    additionalRequirements
  };
}

/**
 * 提取学校信息
 */
function extractSchoolInfo(content: string, fileName: string): SchoolInfo {
  const info: SchoolInfo = {
    name: '',
    college: '',
    templateName: '',
    year: ''
  };
  
  // 提取学校名称
  const schoolPatterns = [
    /(?:重庆|北京|上海|广州|深圳|杭州|南京|武汉|成都|西安)[^\n]{0,10}(?:大学|学院|理工大学|工业大学|科技大学|师范大学|邮电大学|交通大学)/,
    /([^\n]+大学|[^\n]+学院)/i
  ];
  
  for (const pattern of schoolPatterns) {
    const match = content.match(pattern);
    if (match) {
      info.name = match[0].trim();
      break;
    }
  }
  
  // 提取学院名称 - 专门针对重庆邮电大学模板格式
  // 格式为：学院名称  集成电路学院（重庆国际半导体学院）
  const collegeMatch = content.match(/学院名称\s*\n?\s*([^\n]+学院[^\n]*)/);
  if (collegeMatch) {
    info.college = collegeMatch[1].trim();
  } else {
    // 通用模式：查找"XX学院"格式
    const collegePattern = /([^\n]*学院[^\n]*)\n学生姓名/;
    const match2 = content.match(collegePattern);
    if (match2) {
      info.college = match2[1].trim();
    } else {
      // 最后一搏：查找所有学院名称
      const allColleges = content.match(/[^\n]+学院（[^）]+）|[^\n]+学院(?!\s*名称)/g);
      if (allColleges) {
        // 优先选择不是"学院名称"的
        const validCollege = allColleges.find(c => !c.includes('学院名称') && c.length > 2);
        if (validCollege) {
          info.college = validCollege.trim();
        }
      }
    }
  }
  
  // 如果学院名被截断，尝试补全
  if (info.college && !info.college.includes('（') && content.includes('（')) {
    const extensionMatch = content.match(/学院（[^）]+）/);
    if (extensionMatch && info.college.endsWith('学院')) {
      info.college = info.college + extensionMatch[0].substring(2);
    }
  }
  
  // 提取年份
  const yearMatch = content.match(/20\d{2}/);
  if (yearMatch) {
    info.year = yearMatch[0];
  }
  
  // 从文件名提取
  const nameFromFile = fileName.match(/20\d{2}/);
  if (nameFromFile && !info.year) {
    info.year = nameFromFile[0];
  }
  
  info.templateName = fileName.replace(/\.[^.]+$/, '');
  
  return info;
}

/**
 * 识别页面结构
 */
function identifyPageStructure(content: string): SchoolTemplateStructure {
  const structure: SchoolTemplateStructure = {
    hasTitlePage: false,
    hasCommitmentLetter: false,
    hasCopyrightPage: false,
    hasAbstractChinese: false,
    hasAbstractEnglish: false,
    hasContents: false,
    hasMainBody: false,
    hasReferences: false,
    hasAcknowledgment: false,
    hasAppendix: false,
    hasExtraPages: []
  };
  
  const lowerContent = content.toLowerCase();
  
  // 封面/标题页
  if (lowerContent.includes('封面') || 
      lowerContent.includes('标题') ||
      lowerContent.includes('title page') ||
      lowerContent.includes('审定成绩')) {
    structure.hasTitlePage = true;
  }
  
  // 诚信承诺书
  if (lowerContent.includes('诚信承诺书') ||
      lowerContent.includes('承诺书') ||
      lowerContent.includes('郑重承诺')) {
    structure.hasCommitmentLetter = true;
  }
  
  // 版权授权书
  if (lowerContent.includes('版权使用授权书') ||
      lowerContent.includes('版权授权') ||
      lowerContent.includes('学位论文版权')) {
    structure.hasCopyrightPage = true;
  }
  
  // 中文摘要 - 特别针对重庆邮电大学格式
  // 需要原始 content 检查，因为 lowerContent 会把"摘要"变小写后和"abstract"混淆
  const hasChineseAbstract = /[^\x00-\x7F]摘要[^\x00-\x7F]/.test(content) && !/abstract/i.test(content);
  if (hasChineseAbstract || (content.includes('摘要') && content.includes('关键词'))) {
    structure.hasAbstractChinese = true;
  }
  
  // 英文摘要 - 包含II Abstract或英文 Abstract 格式
  if (/\bAbstract\b/i.test(content) || /II\s*Abstract/i.test(content)) {
    structure.hasAbstractEnglish = true;
  }
  
  // 目录
  if (lowerContent.includes('目录') ||
      lowerContent.includes('contents') ||
      lowerContent.includes('table of contents')) {
    structure.hasContents = true;
  }
  
  // 正文
  if (lowerContent.includes('正文') ||
      lowerContent.includes('第1章') ||
      lowerContent.includes('第1节')) {
    structure.hasMainBody = true;
  }
  
  // 参考文献
  if (lowerContent.includes('参考文献') ||
      lowerContent.includes('references') ||
      lowerContent.includes('literature cited')) {
    structure.hasReferences = true;
  }
  
  // 致谢
  if (lowerContent.includes('致谢') ||
      lowerContent.includes('acknowledg') ||
      lowerContent.includes('感谢')) {
    structure.hasAcknowledgment = true;
  }
  
  // 附录
  if (lowerContent.includes('附录') ||
      lowerContent.includes('appendix')) {
    structure.hasAppendix = true;
  }
  
  // 其他页面
  if (lowerContent.includes('外文原文')) {
    structure.hasExtraPages.push('外文原文');
  }
  if (lowerContent.includes('外文译文')) {
    structure.hasExtraPages.push('外文译文');
  }
  
  return structure;
}

/**
 * 提取格式规则
 */
function extractFormatRules(content: string): TemplateRules {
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
  
  const lowerContent = content.toLowerCase();
  
  // 行距检测
  if (lowerContent.includes('1.5') && (lowerContent.includes('倍') || lowerContent.includes('行距'))) {
    rules.paragraph.lineSpacing = 1.5;
  } else if (lowerContent.includes('2.0') || lowerContent.includes('两倍')) {
    rules.paragraph.lineSpacing = 2.0;
  } else if (lowerContent.includes('1.0') || lowerContent.includes('单倍')) {
    rules.paragraph.lineSpacing = 1.0;
  }
  
  // 首行缩进
  const indentMatch = content.match(/(?:首行缩进|缩进)[为]?\s*(\d+)\s*字符?/);
  if (indentMatch) {
    rules.paragraph.firstLineIndent = parseInt(indentMatch[1]);
  }
  
  // 对齐方式
  if (lowerContent.includes('居中') && lowerContent.includes('对齐')) {
    rules.paragraph.alignment = 'center';
  } else if (lowerContent.includes('两端对齐') || lowerContent.includes('分散对齐')) {
    rules.paragraph.alignment = 'justify';
  } else if (lowerContent.includes('左对齐')) {
    rules.paragraph.alignment = 'left';
  }
  
  // 中文字体
  if (lowerContent.includes('黑体')) {
    rules.font.chineseFont = '黑体';
  } else if (lowerContent.includes('楷体')) {
    rules.font.chineseFont = '楷体';
  } else if (lowerContent.includes('微软雅黑')) {
    rules.font.chineseFont = '微软雅黑';
  }
  
  // 西文字体
  if (lowerContent.includes('times new roman')) {
    rules.font.englishFont = 'Times New Roman';
  } else if (lowerContent.includes('arial')) {
    rules.font.englishFont = 'Arial';
  }
  
  // 字号检测
  if (lowerContent.includes('三号') || lowerContent.match(/\d+号/)?.includes('3')) {
    rules.font.fontSize = 16;
  } else if (lowerContent.includes('小四') || lowerContent.match(/\d+\.?\d*\s*号/)?.includes('4')) {
    rules.font.fontSize = 14;
  } else if (lowerContent.includes('五号')) {
    rules.font.fontSize = 10.5;
  } else if (lowerContent.match(/\d+\s*号/)) {
    const match = content.match(/(\d+)\s*号/);
    if (match) {
      const size = parseInt(match[1]);
      if (size >= 10 && size <= 22) {
        rules.font.fontSize = size;
      }
    }
  }
  
  // 纸张大小
  if (lowerContent.includes('a4') || lowerContent.includes('A4')) {
    rules.page.paperSize = 'A4';
  } else if (lowerContent.includes('letter')) {
    rules.page.paperSize = 'Letter';
  }
  
  // 页边距
  const marginPatterns = [
    /上[下左右]?\s*[边距]?\s*[为]?\s*(\d+(?:\.\d+)?)\s*mm/,
    /[页]?边距\s*[为]?\s*(\d+(?:\.\d+)?)\s*mm/,
    /(\d+(?:\.\d+)?)\s*mm/,
  ];
  
  for (const pattern of marginPatterns) {
    const match = content.match(pattern);
    if (match) {
      const margin = parseFloat(match[1]);
      if (margin >= 20 && margin <= 40) {
        rules.page.margins.top = margin;
        rules.page.margins.bottom = margin;
        rules.page.margins.left = margin;
        rules.page.margins.right = margin;
        break;
      }
    }
  }
  
  // 引用格式
  if (lowerContent.includes('gb/t') || lowerContent.includes('7714')) {
    rules.citation.format = 'gb2015';
    rules.citation.style = 'numeric';
  } else if (lowerContent.includes('ieee')) {
    rules.citation.format = 'ieee';
  } else if (lowerContent.includes('apa')) {
    rules.citation.format = 'apa7';
    rules.citation.style = 'author-date';
  }
  
  return rules;
}

/**
 * 识别章节结构
 */
function identifyChapters(content: string): ChapterInfo[] {
  const chapters: ChapterInfo[] = [];
  
  // 匹配中文章节标题
  const chapterPatterns = [
    /(?:第)([一二三四五六七八九十\d]+)(?:章|节|部分)([^\n]+)/g,
    /第(\d+)章\s*([^\n]+)/g,
    /(\d+\.\d+\.?\d*)\s*([^\n]+)/g,
  ];
  
  for (const pattern of chapterPatterns) {
    let match;
    while ((match = pattern.exec(content)) !== null) {
      const chapter: ChapterInfo = {
        number: match[1],
        title: match[2].trim(),
        requirements: '',
        level: match[0].includes('章') ? 1 : (match[0].includes('节') ? 2 : 3)
      };
      
      // 查找章节要求
      const afterContent = content.substring(match.index, match.index + 500);
      const reqMatch = afterContent.match(/[【\[(]([^】\]\)]+)[】\]\)]/);
      if (reqMatch) {
        chapter.requirements = reqMatch[1];
      }
      
      // 避免重复
      if (!chapters.some(c => c.number === chapter.number && c.title === chapter.title)) {
        chapters.push(chapter);
      }
    }
  }
  
  // 如果没找到，使用默认结构
  if (chapters.length === 0) {
    return DEFAULT_CHAPTER_STRUCTURE;
  }
  
  return chapters;
}

/**
 * 提取其他要求
 */
function extractRequirements(content: string): string[] {
  const requirements: string[] = [];
  
  const requirementPatterns = [
    /(?:\d+\.\s*)?(?:要求|注意|说明)[：:]\s*([^\n]+)/gi,
    /【([^\]]+)】/g,
    /\[([^\]]+)\]/g,
  ];
  
  for (const pattern of requirementPatterns) {
    let match;
    while ((match = pattern.exec(content)) !== null) {
      const req = match[1].trim();
      if (req.length > 5 && req.length < 200 && !requirements.includes(req)) {
        requirements.push(req);
      }
    }
  }
  
  // 特定要求检测
  const specificRequirements = [
    { pattern: /不少于\s*(\d+)\s*页/, text: '论文正文不少于{0}页' },
    { pattern: /(\d+)\s*-\s*\d+\s*号/, text: '使用{0}字号' },
    { pattern: /查重/, text: '需要论文查重' },
    { pattern: /诚信承诺/, text: '需要签署诚信承诺书' },
    { pattern: /版权授权/, text: '需要版权授权书' },
  ];
  
  for (const req of specificRequirements) {
    const match = content.match(req.pattern);
    if (match) {
      const text = req.text.replace('{0}', match[1] || '');
      if (!requirements.includes(text)) {
        requirements.push(text);
      }
    }
  }
  
  return requirements;
}

/**
 * 生成完整的分析报告
 */
export function generateTemplateReport(template: ParsedSchoolTemplate): string {
  const parts: string[] = [];
  
  parts.push(`📋 模板分析报告\n`);
  parts.push(`═══════════════════════════════\n`);
  
  // 学校信息
  if (template.schoolInfo.name) {
    parts.push(`🏫 学校：${template.schoolInfo.name}`);
  }
  if (template.schoolInfo.college) {
    parts.push(`🏛️ 学院：${template.schoolInfo.college}`);
  }
  if (template.schoolInfo.year) {
    parts.push(`📅 年份：${template.schoolInfo.year}`);
  }
  
  parts.push(`\n📄 论文结构\n`);
  parts.push(`───────────────────────────────────`);
  
  const structure = template.structure;
  const pages = [
    { key: 'hasTitlePage', name: '封面/标题页' },
    { key: 'hasCommitmentLetter', name: '诚信承诺书' },
    { key: 'hasCopyrightPage', name: '版权授权书' },
    { key: 'hasAbstractChinese', name: '中文摘要' },
    { key: 'hasAbstractEnglish', name: '英文摘要' },
    { key: 'hasContents', name: '目录' },
    { key: 'hasMainBody', name: '正文' },
    { key: 'hasReferences', name: '参考文献' },
    { key: 'hasAcknowledgment', name: '致谢' },
    { key: 'hasAppendix', name: '附录' },
  ];
  
  for (const page of pages) {
    const has = structure[page.key as keyof SchoolTemplateStructure];
    parts.push(`  ${has ? '✓' : '○'} ${page.name}`);
  }
  
  // 格式规范
  parts.push(`\n📐 格式规范\n`);
  parts.push(`───────────────────────────────────`);
  const rules = template.rules;
  parts.push(`  字体：${rules.font.chineseFont} / ${rules.font.englishFont}`);
  parts.push(`  字号：${rules.font.fontSize}pt`);
  parts.push(`  行距：${rules.paragraph.lineSpacing}倍`);
  parts.push(`  首行缩进：${rules.paragraph.firstLineIndent}字符`);
  parts.push(`  对齐：${getAlignmentText(rules.paragraph.alignment)}`);
  parts.push(`  纸张：${rules.page.paperSize}`);
  parts.push(`  引用格式：${rules.citation.format.toUpperCase()}`);
  
  // 章节结构
  if (template.chapters.length > 0) {
    parts.push(`\n📑 章节结构\n`);
    parts.push(`───────────────────────────────────`);
    for (const chapter of template.chapters.slice(0, 10)) {
      parts.push(`  ${chapter.number}. ${chapter.title}`);
      if (chapter.requirements) {
        parts.push(`     → ${chapter.requirements}`);
      }
    }
  }
  
  // 特殊要求
  if (template.additionalRequirements.length > 0) {
    parts.push(`\n⚠️ 特殊要求\n`);
    parts.push(`───────────────────────────────────`);
    for (const req of template.additionalRequirements.slice(0, 10)) {
      parts.push(`  • ${req}`);
    }
  }
  
  parts.push(`\n═══════════════════════════════`);
  parts.push(`\n💡 使用提示：对AI说"按照模板调整格式"来应用这些规范`);
  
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
