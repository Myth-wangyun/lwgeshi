# 论文格式自动整理工具 - 技术规格说明书

## 1. 项目概述与目标

### 1.1 项目定位
开发一款专业的网页版论文格式自动整理工具，帮助用户快速规范化论文格式、管理参考文献，并支持自然语言指令进行智能调整。

### 1.2 核心价值
- **便捷性**：上传论文，说出需求，即可完成格式整理
- **专业性**：支持多种学术论文格式标准（IEEE、GB/T 7714、APA、MLA、Chicago等）
- **严谨性**：符合学术论文格式规范，确保文献引用的准确性

## 2. 功能模块详细设计

### 2.1 文档上传与管理

#### 2.1.1 支持格式
- **主文档格式**：PDF、DOCX
- **模板格式**：PDF、DOCX、DOC
- **大小限制**：单文件 ≤ 50MB

#### 2.1.2 上传方式
- 拖拽上传
- 点击选择上传
- 批量上传（多个文件）

#### 2.1.3 文件管理
- 文件列表展示（文件名、大小、上传时间）
- 文件预览（文本内容）
- 文件删除
- 文件类型识别

### 2.2 模板系统

#### 2.2.1 内置模板库

| 模板名称 | 代码 | 适用场景 |
|---------|------|---------|
| GB/T 7714-2015 | gb2015 | 中国国家标准（文后参考文献著录规则） |
| IEEE | ieee | 工程、技术、计算机领域 |
| APA 第7版 | apa7 | 心理学、教育学、社会科学 |
| MLA 第9版 | mla9 | 人文、文学、艺术 |
| Chicago 第17版 | chicago17 | 历史、艺术史 |
| Harvard | harvard | 澳大利亚、英国常用 |

#### 2.2.2 模板配置项

**段落格式**：
- 行距（1.0, 1.5, 2.0, 固定值）
- 首行缩进（0, 2字符）
- 段前距、段后距
- 对齐方式（左对齐、居中、右对齐、两端对齐）

**字体格式**：
- 中文字体（宋体、黑体、楷体等）
- 西文字体（Times New Roman、Arial等）
- 字号（5号、小4号、4号等）
- 字体颜色

**页面格式**：
- 页边距（上、下、左、右）
- 纸张大小（A4、Letter）
- 页眉页脚设置
- 页码位置

**引用格式**：
- 文中引用样式（顺序编码制、著者-出版年制）
- 文后参考文献格式
- 脚注/尾注格式

### 2.3 引用文献管理

#### 2.3.1 文献识别与提取
- 自动扫描文档中的引用标记
- 识别多种引用格式
- 提取文献信息（作者、标题、期刊、年份、页码等）
- 处理不完整引用信息

#### 2.3.2 文献格式转换
支持以下格式之间的相互转换：
- GB/T 7714-2015（顺序编码制）
- GB/T 7714-2015（著者-出版年制）
- APA 第7版
- MLA 第9版
- Chicago 第17版
- IEEE
- Harvard

#### 2.3.3 文献管理功能
- 文献列表展示
- 重复引用检测
- 文献编号自动排序
- 文献信息编辑
- 添加新文献
- 删除文献

### 2.4 AI智能指令系统

#### 2.4.1 支持的指令类型

**格式调整指令**：
```
"将行距改为1.5倍"
"所有标题居中"
"正文字号改为小四"
"设置首行缩进2字符"
```

**引用处理指令**：
```
"将所有引用改为APA格式"
"按顺序重新编号文献"
"检查重复引用"
"在第3段后添加引用[5]"
```

**结构整理指令**：
```
"为所有一级标题添加'第X章'"
"统一所有公式格式"
"将表格标题放在表格上方"
```

#### 2.4.2 AI响应机制
- 流式输出（打字机效果）
- 指令解析确认（处理前先确认理解）
- 处理进度展示
- 结果预览与确认

### 2.5 文档导出

#### 2.5.1 导出格式
- DOCX（保留格式，可继续编辑）
- PDF（最终版）

#### 2.5.2 导出选项
- 仅导出正文
- 导出正文+参考文献
- 导出完整文档（含封面、目录）

## 3. 技术架构

### 3.1 前端技术栈
- **框架**：Next.js 16 (App Router)
- **UI组件**：shadcn/ui
- **样式**：Tailwind CSS 4
- **状态管理**：React Hooks + Context

### 3.2 后端架构
- **运行时**：Node.js
- **API**：Next.js API Routes
- **文档解析**：pdf-parse、mammoth（DOCX解析）
- **AI集成**：coze-coding-dev-sdk

### 3.3 API设计

#### 3.3.1 文档处理API

```
POST /api/document/upload
- 功能：上传文档
- 输入：multipart/form-data (file, type)
- 输出：{ success, documentId, metadata }

POST /api/document/parse
- 功能：解析文档内容
- 输入：{ documentId, type }
- 输出：{ content, references, metadata }

POST /api/document/export
- 功能：导出文档
- 输入：{ documentId, format, options }
- 输出：文件流
```

#### 3.3.2 模板API

```
GET /api/templates
- 功能：获取模板列表
- 输出：{ templates: [...] }

GET /api/templates/:id
- 功能：获取模板详情
- 输出：{ template }

POST /api/templates/parse
- 功能：解析自定义模板
- 输入：{ templateId }
- 输出：{ rules: {...} }
```

#### 3.3.3 引用管理API

```
POST /api/references/extract
- 功能：提取文献引用
- 输入：{ documentId }
- 输出：{ references: [...] }

POST /api/references/convert
- 功能：转换引用格式
- 输入：{ references, fromFormat, toFormat }
- 输出：{ references }

POST /api/references/validate
- 功能：验证引用规范性
- 输入：{ references }
- 输出：{ valid, errors: [...] }
```

#### 3.3.4 AI指令API

```
POST /api/ai/parse-instruction
- 功能：解析自然语言指令
- 输入：{ instruction, context }
- 输出：{ action, params }

POST /api/ai/execute
- 功能：执行AI处理指令
- 输入：{ documentId, action, params }
- 输出：流式响应 (SSE)
```

## 4. 用户界面设计

### 4.1 页面结构

**首页/上传页**：
- 拖拽上传区域
- 支持格式说明
- 最近处理记录

**文档编辑页**：
- 左侧：文档预览/编辑区
- 右侧：工具面板（模板、引用、AI指令）
- 底部：状态栏

**模板管理页**：
- 模板列表
- 模板预览
- 自定义模板上传

**导出设置页**：
- 导出格式选择
- 导出选项配置
- 预览确认

### 4.2 交互设计原则
- 渐进式披露（避免信息过载）
- 实时预览（所见即所得）
- 操作确认（避免误操作）
- 错误提示（明确、友好）

## 5. 数据模型

### 5.1 Document
```typescript
interface Document {
  id: string;
  name: string;
  type: 'pdf' | 'docx';
  size: number;
  uploadTime: Date;
  content: string;
  references: Reference[];
  metadata: DocumentMetadata;
}
```

### 5.2 Reference
```typescript
interface Reference {
  id: string;
  type: 'article' | 'book' | 'website' | 'conference' | 'other';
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
  rawText: string;
  formattedText: Record<FormatType, string>;
}
```

### 5.3 Template
```typescript
interface Template {
  id: string;
  name: string;
  code: string;
  description: string;
  isBuiltIn: boolean;
  rules: TemplateRules;
}
```

### 5.4 TemplateRules
```typescript
interface TemplateRules {
  paragraph: {
    lineSpacing: number;
    firstLineIndent: number;
    alignment: 'left' | 'center' | 'right' | 'justify';
  };
  font: {
    chineseFont: string;
    englishFont: string;
    fontSize: string;
    fontColor: string;
  };
  page: {
    paperSize: 'A4' | 'Letter';
    margins: {
      top: number;
      bottom: number;
      left: number;
      right: number;
    };
  };
  citation: {
    style: 'numeric' | 'author-date' | 'author-title';
    format: FormatType;
  };
}
```

## 6. 安全与隐私

### 6.1 数据安全
- 文件上传后即时处理，不永久存储
- 处理完成后自动清理临时文件
- 用户数据不与其他用户共享

### 6.2 隐私声明
- 明确告知用户数据处理方式
- 不收集与处理无关的个人信息
- 支持数据删除请求

## 7. 错误处理

### 7.1 文件处理错误
- 文件格式不支持：提示支持格式列表
- 文件损坏：提示重新上传
- 文件过大：提示大小限制

### 7.2 AI处理错误
- 指令解析失败：提示重新描述
- 处理超时：提供重试选项
- 服务异常：友好提示并提供备选方案

## 8. 性能目标

- 文档上传：≤ 5s（10MB文件）
- 文档解析：≤ 10s（50页PDF）
- 引用提取：≤ 3s
- AI指令响应：首字符 ≤ 500ms
- 导出生成：≤ 15s（完整文档）

## 9. 浏览器兼容性
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- 不支持 IE 11
