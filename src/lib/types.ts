/**
 * 论文格式整理工具 - 类型定义
 */

// 文档类型
export type DocumentType = 'pdf' | 'docx' | 'txt';

// 文档元数据
export interface DocumentMetadata {
  title?: string;
  author?: string;
  pages?: number;
  wordCount?: number;
  hasReferences?: boolean;
  referenceCount?: number;
  detectedTemplate?: string;
}

// 文档对象
export interface Document {
  id: string;
  name: string;
  fileName?: string;
  fileType?: DocumentType;
  type: DocumentType;
  size: number;
  uploadTime: Date;
  content: string;
  references: Reference[];
  metadata: DocumentMetadata;
  rawFile?: Buffer;
  referenceCount?: number;
  hasReferences?: boolean;
  wordCount?: number;
}

// 引用类型
export type ReferenceType = 'article' | 'book' | 'website' | 'conference' | 'thesis' | 'patent' | 'other';

// 引用格式类型
export type FormatType = 'gb2015' | 'ieee' | 'apa7' | 'mla9' | 'chicago17' | 'harvard';

// 引用对象
export interface Reference {
  id: string;
  type: ReferenceType;
  authors: string[];
  title: string;
  year?: string;
  journal?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  doi?: string;
  url?: string;
  publisher?: string;
  location?: string;
  accessDate?: string;
  edition?: string;
  rawText: string;
  formattedText: Partial<Record<FormatType, string>>;
  position?: {
    start: number;
    end: number;
    page?: number;
  };
}

// 模板段落规则
export interface ParagraphRules {
  lineSpacing: number;
  lineSpacingType: 'multiple' | 'exact' | 'atLeast';
  firstLineIndent: number;
  beforeSpacing: number;
  afterSpacing: number;
  alignment: 'left' | 'center' | 'right' | 'justify';
}

// 模板字体规则
export interface FontRules {
  chineseFont: string;
  englishFont: string;
  fontSize: number;
  fontSizeUnit: 'pt' | 'px';
  bold: boolean;
  italic: boolean;
  fontColor: string;
}

// 模板页面规则
export interface PageRules {
  paperSize: 'A4' | 'Letter';
  margins: {
    top: number;
    bottom: number;
    left: number;
    right: number;
    header: number;
    footer: number;
  };
  orientation: 'portrait' | 'landscape';
}

// 引用格式规则
export interface CitationRules {
  style: 'numeric' | 'author-date' | 'author-title';
  format: FormatType;
  includeBibliography: boolean;
  referenceNumbers: 'superscript' | 'bracketed' | 'plain';
}

// 模板规则
export interface TemplateRules {
  paragraph: ParagraphRules;
  font: FontRules;
  page: PageRules;
  citation: CitationRules;
  headingStyles?: HeadingStyle[];
}

// 标题样式
export interface HeadingStyle {
  level: number;
  text: string;
  fontSize?: number;
  bold?: boolean;
  alignment?: 'left' | 'center' | 'right';
  numbering?: string;
}

// 模板对象
export interface Template {
  id: string;
  name: string;
  nameZh: string;
  code: FormatType;
  description: string;
  isBuiltIn: boolean;
  rules: TemplateRules;
}

// AI指令动作
export type AIActionType = 
  | 'format_paragraph'
  | 'format_font'
  | 'format_page'
  | 'convert_citation'
  | 'sort_references'
  | 'add_reference'
  | 'check_duplicates'
  | 'format_heading'
  | 'apply_template'
  | 'unknown';

// AI指令参数
export interface AIActionParams {
  lineSpacing?: number;
  fontSize?: number;
  fontName?: string;
  alignment?: string;
  format?: FormatType;
  referenceId?: string;
  headingLevel?: number;
  [key: string]: unknown;
}

// AI指令解析结果
export interface AIParsedInstruction {
  action: AIActionType;
  confidence: number;
  params: AIActionParams;
  originalText: string;
  suggestions?: string[];
}

// 导出选项
export interface ExportOptions {
  format: 'docx' | 'pdf';
  includeTitle: boolean;
  includeTableOfContents: boolean;
  includeReferences: boolean;
  templateId?: string;
}

// 处理结果
export interface ProcessResult {
  success: boolean;
  document?: Document;
  message: string;
  changes?: {
    type: string;
    description: string;
  }[];
  errors?: {
    line?: number;
    message: string;
  }[];
}

// 验证错误
export interface ValidationError {
  type: 'missing_field' | 'invalid_format' | 'duplicate' | 'incomplete';
  referenceId: string;
  field?: string;
  message: string;
  severity: 'error' | 'warning';
}

// 流式响应类型
export interface StreamResponse {
  type: 'progress' | 'content' | 'result' | 'error';
  data: string | ProcessResult;
  timestamp: number;
}

// 内置模板定义
export const BUILT_IN_TEMPLATES: Template[] = [
  {
    id: 'gb2015',
    name: 'GB/T 7714-2015',
    nameZh: '中国国家标准',
    code: 'gb2015',
    description: '中国国家标准《信息与文献 参考文献著录规则》（顺序编码制）',
    isBuiltIn: true,
    rules: {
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
          top: 30,
          bottom: 30,
          left: 28,
          right: 22,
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
      },
      headingStyles: [
        { level: 1, text: '第1章', fontSize: 16, bold: true, alignment: 'center' },
        { level: 2, text: '1.1', fontSize: 14, bold: true, alignment: 'left' },
        { level: 3, text: '1.1.1', fontSize: 13, bold: true, alignment: 'left' }
      ]
    }
  },
  {
    id: 'ieee',
    name: 'IEEE',
    nameZh: 'IEEE格式',
    code: 'ieee',
    description: '电气与电子工程师协会（IEEE）学术论文格式',
    isBuiltIn: true,
    rules: {
      paragraph: {
        lineSpacing: 1,
        lineSpacingType: 'multiple',
        firstLineIndent: 0,
        beforeSpacing: 12,
        afterSpacing: 6,
        alignment: 'justify'
      },
      font: {
        chineseFont: '宋体',
        englishFont: 'Times New Roman',
        fontSize: 10,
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
          left: 19.1,
          right: 19.1,
          header: 15,
          footer: 15
        },
        orientation: 'portrait'
      },
      citation: {
        style: 'numeric',
        format: 'ieee',
        includeBibliography: true,
        referenceNumbers: 'bracketed'
      }
    }
  },
  {
    id: 'apa7',
    name: 'APA 7th Edition',
    nameZh: 'APA第7版',
    code: 'apa7',
    description: '美国心理学会（APA）第7版引用格式',
    isBuiltIn: true,
    rules: {
      paragraph: {
        lineSpacing: 2,
        lineSpacingType: 'multiple',
        firstLineIndent: 0,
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
        paperSize: 'Letter',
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
        style: 'author-date',
        format: 'apa7',
        includeBibliography: true,
        referenceNumbers: 'plain'
      }
    }
  },
  {
    id: 'mla9',
    name: 'MLA 9th Edition',
    nameZh: 'MLA第9版',
    code: 'mla9',
    description: '现代语言协会（MLA）第9版引用格式',
    isBuiltIn: true,
    rules: {
      paragraph: {
        lineSpacing: 1,
        lineSpacingType: 'multiple',
        firstLineIndent: 0,
        beforeSpacing: 0,
        afterSpacing: 12,
        alignment: 'left'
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
        paperSize: 'Letter',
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
        style: 'author-title',
        format: 'mla9',
        includeBibliography: true,
        referenceNumbers: 'plain'
      }
    }
  },
  {
    id: 'chicago17',
    name: 'Chicago 17th Edition',
    nameZh: 'Chicago第17版',
    code: 'chicago17',
    description: '芝加哥大学出版社（Chicago）第17版引用格式',
    isBuiltIn: true,
    rules: {
      paragraph: {
        lineSpacing: 1,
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
        style: 'author-date',
        format: 'chicago17',
        includeBibliography: true,
        referenceNumbers: 'plain'
      }
    }
  },
  {
    id: 'harvard',
    name: 'Harvard',
    nameZh: 'Harvard格式',
    code: 'harvard',
    description: 'Harvard引用格式（澳大利亚/英国常用）',
    isBuiltIn: true,
    rules: {
      paragraph: {
        lineSpacing: 1.5,
        lineSpacingType: 'multiple',
        firstLineIndent: 0,
        beforeSpacing: 0,
        afterSpacing: 0,
        alignment: 'justify'
      },
      font: {
        chineseFont: '宋体',
        englishFont: 'Arial',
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
          left: 30,
          right: 30,
          header: 15,
          footer: 15
        },
        orientation: 'portrait'
      },
      citation: {
        style: 'author-date',
        format: 'harvard',
        includeBibliography: true,
        referenceNumbers: 'plain'
      }
    }
  }
];
