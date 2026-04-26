/**
 * 修复 pdf-parse 测试文件路径问题
 * pdf-parse 库内部硬编码了测试文件路径，这会导致在非测试环境中报错
 */

const fs = require('fs');
const path = require('path');

function fixPdfParse() {
  try {
    // 查找 pdf-parse 的 index.js 文件
    const pdfParsePath = path.join(__dirname, '../node_modules/pdf-parse/index.js');
    
    if (!fs.existsSync(pdfParsePath)) {
      console.log('pdf-parse not found, skipping fix');
      return;
    }
    
    // 读取文件内容
    let content = fs.readFileSync(pdfParsePath, 'utf-8');
    
    // 检查是否已经修复
    if (content.includes('/dev/null') || content.includes('PDF_MOCK_DATA')) {
      console.log('pdf-parse already fixed');
      return;
    }
    
    // 替换测试文件路径为一个简单的空 PDF 数据
    // 这是一个最小有效的 PDF 文件内容
    const mockPdfData = `PDF_MOCK_DATA`;
    
    // 在文件开头添加 mock 数据定义
    const mockDataDef = `
const PDF_MOCK_DATA = Buffer.from('%PDF-1.4\\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\\n3 0 obj<</Type/Page/Parent 2 0 R/Resources<</Font<</F1 4 0 R>>>>/MediaBox[0 0 612 792]>>endobj\\n4 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\\nxref\\n0 5\\n0000000000 65535 f \\n0000000009 00000 n \\n0000000058 00000 n \\n0000000115 00000 n \\n0000000266 00000 n \\ntrailer<</Size 5/Root 1 0 R>>\\nstartxref\\n346\\n%%EOF', 'utf-8');

`;
    
    // 替换测试文件路径引用
    content = content.replace(
      /let PDF_FILE = '.\/test\/data\/05-versions-space\.pdf';/,
      `let PDF_FILE = PDF_MOCK_DATA;`
    );
    
    // 修改读取文件的部分来处理 Buffer
    content = content.replace(
      /let dataBuffer = Fs\.readFileSync\(PDF_FILE\);/,
      `let dataBuffer = Buffer.isBuffer(PDF_FILE) ? PDF_FILE : Fs.readFileSync(PDF_FILE);`
    );
    
    // 写入修复后的文件
    fs.writeFileSync(pdfParsePath, mockDataDef + content);
    
    console.log('pdf-parse has been fixed successfully');
  } catch (error) {
    console.error('Failed to fix pdf-parse:', error.message);
  }
}

fixPdfParse();
