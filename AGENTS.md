# 论文格式自动整理工具 - 项目文档

## 1. 项目概述

**项目名称**: 论文格式助手 (Paper Format Assistant)

**项目描述**: 一款专业的网页版论文格式自动整理工具，帮助用户快速规范化论文格式、管理参考文献，并支持自然语言指令进行智能调整。

**核心价值**:
- **便捷性**: 上传论文，说出需求，即可完成格式整理
- **专业性**: 支持多种学术论文格式标准（IEEE、GB/T 7714、APA、MLA、Chicago等）
- **严谨性**: 符合学术论文格式规范，确保文献引用的准确性

## 2. 技术栈

- **框架**: Next.js 16 (App Router)
- **核心**: React 19
- **语言**: TypeScript 5
- **UI组件**: shadcn/ui (基于 Radix UI)
- **样式**: Tailwind CSS 4
- **AI集成**: coze-coding-dev-sdk

## 3. 目录结构

```
/workspace/projects/
├── src/
│   ├── app/                    # 页面路由与API
│   │   ├── api/
│   │   │   ├── document/
│   │   │   │   ├── upload/     # 文档上传API
│   │   │   │   └── export/     # 文档导出API
│   │   │   ├── templates/       # 模板管理API
│   │   │   ├── references/     # 引用管理API
│   │   │   └── ai/
│   │   │       └── instruction/ # AI指令处理API
│   │   ├── layout.tsx
│   │   └── page.tsx            # 主页面
│   ├── components/             # UI组件
│   │   ├── file-upload.tsx    # 文件上传组件
│   │   ├── document-preview.tsx # 文档预览组件
│   │   ├── ai-instruction-input.tsx # AI指令输入组件
│   │   ├── reference-list.tsx  # 引用列表组件
│   │   ├── template-selector.tsx # 模板选择组件
│   │   └── export-settings.tsx # 导出设置组件
│   ├── hooks/                 # 自定义Hooks
│   │   └── usePaperFormatter.ts # 论文格式工具状态管理
│   ├── lib/                   # 工具库
│   │   ├── types.ts           # 类型定义
│   │   ├── document-parser.ts # 文档解析服务
│   │   ├── citation-formatter.ts # 引用格式转换
│   │   └── ai-instruction.ts  # AI指令解析
│   └── types/                 # 类型声明
│       └── modules.d.ts       # 模块类型声明
├── SPEC.md                    # 技术规格说明书
└── package.json               # 项目依赖
```

## 4. 功能模块

### 4.1 文档上传与管理

- 支持格式: PDF、DOCX、DOC、TXT
- 文件大小限制: 50MB
- 拖拽上传/点击上传
- 自动解析文档内容
- 自动检测参考文献

### 4.2 模板系统

内置模板:
- **GB/T 7714-2015**: 中国国家标准（文后参考文献著录规则）
- **IEEE**: 工程、技术、计算机领域
- **APA 第7版**: 心理学、教育学、社会科学
- **MLA 第9版**: 人文、文学、艺术
- **Chicago 第17版**: 历史、艺术史
- **Harvard**: 澳大利亚、英国常用

模板配置项:
- 段落格式（行距、首行缩进、对齐方式）
- 字体格式（字体、字号、颜色）
- 页面格式（页边距、纸张大小）

### 4.3 引用文献管理

- 参考文献自动识别和提取
- 多格式转换（GB/T、IEEE、APA、MLA、Chicago、Harvard）
- 重复引用检测
- 文献编号自动排序
- 文献信息编辑

### 4.4 AI智能指令

支持的指令类型:
- 格式调整指令（行距、缩进、对齐）
- 引用处理指令（格式转换、排序、检查重复）
- 结构整理指令（标题格式、公式格式）

### 4.5 文档导出

- DOCX（保留格式，可继续编辑）
- PDF（最终版）
- TXT（纯文本）

## 5. API接口

### 5.1 文档上传
```
POST /api/document/upload
- 功能: 上传文档
- 输入: multipart/form-data (file)
- 输出: { success, documentId, document, warnings }
```

### 5.2 模板列表
```
GET /api/templates
- 功能: 获取模板列表
- 输出: { success, templates }
```

### 5.3 引用管理
```
POST /api/references
- 功能: 引用管理操作
- 输入: { action, references, format }
- 支持操作: validate, convert, format, checkDuplicates, sort
```

### 5.4 AI指令
```
POST /api/ai/instruction
- 功能: AI指令处理（流式响应）
- 输入: { instruction, context, references }
- 输出: SSE流式响应
```

### 5.5 文档导出
```
POST /api/document/export
- 功能: 导出文档
- 输入: { documentId, format, options }
- 输出: 文件流
```

## 6. 开发命令

```bash
# 安装依赖
pnpm install

# 开发环境
pnpm dev

# 构建生产版本
pnpm build

# 启动生产环境
pnpm start

# 类型检查
pnpm ts-check

# 代码检查
pnpm lint
```

## 7. 注意事项

### 7.1 前端Hydration问题防范
- 严禁在JSX渲染逻辑中直接使用 `typeof window`、`Date.now()`、`Math.random()` 等动态数据
- 必须使用 `'use client'` 并配合 `useEffect` + `useState`
- 严禁非法HTML嵌套（如 `<p>` 嵌套 `<div>`）

### 7.2 API使用规范
- AI能力必须使用 `coze-coding-dev-sdk`，禁止直接调用其他AI服务
- 文档解析使用 `pdf-parse` 和 `mammoth` 库
- 所有集成服务必须使用官方SDK或API

### 7.3 类型安全
- 禁止隐式 `any` 和 `as any`
- 函数参数、返回值、解构项必须标注类型
- 禁止引用未声明标识符

## 8. 常见问题

### 8.1 如何处理大文件？
- 文件大小限制为50MB
- 大文件会分块处理
- 建议分章节处理超长文档

### 8.2 如何添加新的引用格式？
在 `src/lib/types.ts` 中添加新的格式类型，并在 `citation-formatter.ts` 中实现格式化函数。

### 8.3 如何自定义模板？
可以修改 `src/lib/types.ts` 中的 `BUILT_IN_TEMPLATES` 数组，或在UI中动态创建自定义模板。

## 9. 部署

本项目部署在 Coze Coding 平台上，访问地址由环境变量 `COZE_PROJECT_DOMAIN_DEFAULT` 提供。

服务端口固定为 5000。
