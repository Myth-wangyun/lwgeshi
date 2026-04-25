/**
 * 模块类型声明
 */

// pdf-parse模块声明
declare module 'pdf-parse' {
  interface PDFInfo {
    Title?: string;
    Author?: string;
    Subject?: string;
    Keywords?: string;
    Creator?: string;
    Producer?: string;
    CreationDate?: string;
    ModDate?: string;
  }

  interface PDFData {
    numpages: number;
    numrender: number;
    info: PDFInfo;
    metadata: any;
    text: string;
    version: string;
  }

  interface PDFOptions {
    pagerender?: (pageData: any) => string;
    max?: number;
    version?: string;
  }

  function pdf(dataBuffer: Buffer, options?: PDFOptions): Promise<PDFData>;
  export = pdf;
}

// mammoth模块声明
declare module 'mammoth' {
  interface TextractionResult {
    messages: { type: string; message: string }[];
    value: string;
  }

  interface Mammoth {
    extractRawText(options: { buffer: Buffer }): Promise<TextractionResult>;
  }

  const mammoth: Mammoth;
  export = mammoth;
}
