/**
 * 引用文献格式转换服务
 */

import { Reference, FormatType, ValidationError } from './types';

/**
 * 各格式参考文献格式化函数
 */

// GB/T 7714-2015 格式（顺序编码制）
export function formatGB2015(ref: Reference): string {
  const parts: string[] = [];
  
  // 作者
  if (ref.authors.length > 0) {
    parts.push(ref.authors.join(', '));
  }
  
  // 年份
  if (ref.year) {
    parts.push(`[${ref.year}]`);
  }
  
  // 标题
  parts.push(ref.title);
  
  // 类型特定信息
  switch (ref.type) {
    case 'article':
      if (ref.journal) {
        parts.push(ref.journal);
        if (ref.volume) parts.push(ref.volume);
        if (ref.issue) parts.push(`(${ref.issue})`);
        if (ref.pages) parts.push(`:${ref.pages}`);
      }
      break;
    case 'book':
      if (ref.publisher) {
        parts.push(ref.publisher);
      }
      if (ref.location) {
        parts.push(`:${ref.location}`);
      }
      break;
    case 'website':
      if (ref.url) {
        parts.push(`[EB/OL]. ${ref.url}`);
      }
      if (ref.accessDate) {
        parts.push(`(访问日期: ${ref.accessDate})`);
      }
      break;
  }
  
  // DOI
  if (ref.doi) {
    parts.push(`DOI: ${ref.doi}`);
  }
  
  return parts.join('. ') + '.';
}

// IEEE 格式
export function formatIEEE(ref: Reference): string {
  const parts: string[] = [];
  
  // 作者
  if (ref.authors.length > 0) {
    parts.push(formatAuthorsIEEE(ref.authors));
  }
  
  // 标题（斜体）
  parts.push(`"${ref.title},"`);
  
  // 类型特定信息
  switch (ref.type) {
    case 'article':
      if (ref.journal) {
        parts.push(`*${ref.journal}*,`);
        if (ref.volume) parts.push(`vol. ${ref.volume},`);
        if (ref.issue) parts.push(`no. ${ref.issue},`);
        if (ref.pages) parts.push(`pp. ${ref.pages},`);
      }
      if (ref.year) parts.push(`${ref.year}.`);
      break;
    case 'book':
      if (ref.publisher) {
        parts.push(`${ref.publisher},`);
      }
      if (ref.year) parts.push(`${ref.year}.`);
      break;
    case 'website':
      if (ref.url) {
        parts.push(`[Online]. Available: ${ref.url}`);
      }
      if (ref.accessDate) {
        parts.push(`[Accessed: ${ref.accessDate}].`);
      }
      break;
  }
  
  // DOI
  if (ref.doi) {
    parts.push(`doi: ${ref.doi}`);
  }
  
  return parts.join(' ');
}

// APA 7 格式
export function formatAPA7(ref: Reference): string {
  const parts: string[] = [];
  
  // 作者 (Last, F. M.)
  if (ref.authors.length > 0) {
    const formattedAuthors = ref.authors.map(a => {
      const parts2 = a.split(' ');
      if (parts2.length >= 2) {
        const lastName = parts2[parts2.length - 1];
        const initials = parts2.slice(0, -1).map(n => n[0] + '.').join(' ');
        return `${lastName}, ${initials}`;
      }
      return a;
    });
    
    if (formattedAuthors.length <= 20) {
      parts.push(formattedAuthors.join(', & '));
    } else {
      parts.push(formattedAuthors.slice(0, 19).join(', ') + ', ... ' + formattedAuthors[formattedAuthors.length - 1]);
    }
  }
  
  // 年份
  if (ref.year) {
    parts.push(`(${ref.year}).`);
  }
  
  // 标题
  switch (ref.type) {
    case 'article':
      parts.push(`${ref.title}.`);
      if (ref.journal) {
        let journalTitle = `*${ref.journal}*`;
        if (ref.volume) {
          journalTitle += `, ${ref.volume}`;
          if (ref.issue) journalTitle += `(${ref.issue})`;
        }
        if (ref.pages) journalTitle += `, ${ref.pages}`;
        parts.push(journalTitle + '.');
      }
      break;
    case 'book':
      parts.push(`*${ref.title}*.`);
      if (ref.publisher) {
        parts.push(ref.publisher + '.');
      }
      break;
    case 'website':
      parts.push(ref.title + '.');
      if (ref.url) {
        parts.push(`Retrieved from ${ref.url}`);
      }
      break;
    default:
      parts.push(ref.title + '.');
  }
  
  // DOI
  if (ref.doi) {
    parts.push(`https://doi.org/${ref.doi}`);
  }
  
  return parts.join(' ');
}

// MLA 9 格式
export function formatMLA9(ref: Reference): string {
  const parts: string[] = [];
  
  // 作者
  if (ref.authors.length > 0) {
    if (ref.authors.length === 1) {
      parts.push(ref.authors[0]);
    } else if (ref.authors.length === 2) {
      parts.push(`${ref.authors[0]}, and ${ref.authors[1]}`);
    } else {
      parts.push(`${ref.authors[0]}, et al.`);
    }
  }
  
  // 标题
  switch (ref.type) {
    case 'article':
      parts.push(`"${ref.title}."`);
      if (ref.journal) {
        parts.push(`*${ref.journal}*,`);
        if (ref.volume) {
          parts.push(`vol. ${ref.volume},`);
          if (ref.issue) parts.push(`no. ${ref.issue},`);
        }
        if (ref.year) parts.push(`${ref.year},`);
        if (ref.pages) parts.push(`pp. ${ref.pages}.`);
      }
      break;
    case 'book':
      parts.push(`*${ref.title}*.`);
      if (ref.publisher) {
        parts.push(ref.publisher + ',');
      }
      if (ref.year) parts.push(`${ref.year}.`);
      break;
    default:
      parts.push(ref.title + '.');
  }
  
  return parts.join(' ');
}

// Chicago 17 格式
export function formatChicago17(ref: Reference): string {
  const parts: string[] = [];
  
  // 作者
  if (ref.authors.length > 0) {
    const formattedAuthors = ref.authors.map((a, i) => {
      if (i === 0) {
        const parts2 = a.split(' ');
        if (parts2.length >= 2) {
          return `${parts2[parts2.length - 1]}, ${parts2.slice(0, -1).join(' ')}`;
        }
      }
      return a;
    });
    
    if (formattedAuthors.length <= 10) {
      parts.push(formattedAuthors.join(', and '));
    } else {
      parts.push(formattedAuthors.slice(0, 7).join(', ') + ', et al.');
    }
  }
  
  // 年份
  if (ref.year) {
    parts.push(`(${ref.year}).`);
  }
  
  // 标题
  switch (ref.type) {
    case 'article':
      parts.push(`"${ref.title}."`);
      if (ref.journal) {
        parts.push(`*${ref.journal}*`);
        if (ref.volume) {
          parts.push(`${ref.volume}`);
          if (ref.issue) parts.push(`, no. ${ref.issue}`);
        }
        if (ref.pages) parts.push(`: ${ref.pages}`);
        parts.push('.');
      }
      if (ref.doi) {
        parts.push(`https://doi.org/${ref.doi}`);
      }
      break;
    case 'book':
      parts.push(`*${ref.title}*.`);
      if (ref.location && ref.publisher) {
        parts.push(`${ref.location}: ${ref.publisher},`);
      } else if (ref.publisher) {
        parts.push(`${ref.publisher},`);
      }
      if (ref.year) parts.push(`${ref.year}.`);
      break;
    default:
      parts.push(ref.title + '.');
  }
  
  return parts.join(' ');
}

// Harvard 格式
export function formatHarvard(ref: Reference): string {
  const parts: string[] = [];
  
  // 作者
  if (ref.authors.length > 0) {
    const formattedAuthors = ref.authors.map(a => {
      const parts2 = a.split(' ');
      if (parts2.length >= 2) {
        const lastName = parts2[parts2.length - 1];
        const initials = parts2.slice(0, -1).map(n => n[0] + '.').join(' ');
        return `${lastName}, ${initials}`;
      }
      return a;
    });
    
    if (formattedAuthors.length === 1) {
      parts.push(formattedAuthors[0]);
    } else if (formattedAuthors.length === 2) {
      parts.push(`${formattedAuthors[0]} and ${formattedAuthors[1]}`);
    } else {
      parts.push(`${formattedAuthors[0]} et al.`);
    }
  }
  
  // 年份
  if (ref.year) {
    parts.push(`(${ref.year})`);
  }
  
  // 标题
  switch (ref.type) {
    case 'article':
      parts.push(`${ref.title},`);
      if (ref.journal) {
        parts.push(`*${ref.journal}*,`);
        if (ref.volume) parts.push(`${ref.volume}`);
        if (ref.issue) parts.push(`(${ref.issue})`);
        if (ref.pages) parts.push(`, pp. ${ref.pages}`);
        parts.push('.');
      }
      break;
    case 'book':
      parts.push(`*${ref.title}*,`);
      if (ref.edition) parts.push(`${ref.edition} edn.`);
      if (ref.publisher) parts.push(`${ref.publisher}.`);
      break;
    case 'website':
      parts.push(ref.title);
      if (ref.url) {
        parts.push(`Available at: ${ref.url}`);
      }
      if (ref.accessDate) {
        parts.push(`(Accessed: ${ref.accessDate}).`);
      }
      break;
    default:
      parts.push(ref.title + '.');
  }
  
  // DOI
  if (ref.doi) {
    parts.push(`doi: ${ref.doi}`);
  }
  
  return parts.join(' ');
}

// 格式化作者（IEEE风格）
function formatAuthorsIEEE(authors: string[]): string {
  if (authors.length === 1) {
    return authors[0];
  } else if (authors.length === 2) {
    return `${authors[0]} and ${authors[1]}`;
  } else {
    return `${authors[0]}, et al.`;
  }
}

// 根据格式类型格式化引用
export function formatReference(ref: Reference, format: FormatType): string {
  switch (format) {
    case 'gb2015':
      return formatGB2015(ref);
    case 'ieee':
      return formatIEEE(ref);
    case 'apa7':
      return formatAPA7(ref);
    case 'mla9':
      return formatMLA9(ref);
    case 'chicago17':
      return formatChicago17(ref);
    case 'harvard':
      return formatHarvard(ref);
    default:
      return ref.rawText;
  }
}

// 批量格式化引用
export function formatAllReferences(references: Reference[], format: FormatType): Reference[] {
  return references.map(ref => ({
    ...ref,
    formattedText: {
      ...ref.formattedText,
      [format]: formatReference(ref, format)
    }
  }));
}

// 验证参考文献
export function validateReferences(references: Reference[]): ValidationError[] {
  const errors: ValidationError[] = [];
  const seenRaw = new Map<string, number>();
  
  references.forEach((ref, index) => {
    // 检查重复引用
    if (ref.rawText) {
      const existing = seenRaw.get(ref.rawText);
      if (existing !== undefined) {
        errors.push({
          type: 'duplicate',
          referenceId: ref.id,
          message: `发现重复引用：第${existing + 1}条与第${index + 1}条内容相同`,
          severity: 'warning'
        });
      } else {
        seenRaw.set(ref.rawText, index);
      }
    }
    
    // 检查必填字段
    if (ref.type !== 'website' && ref.type !== 'other') {
      if (!ref.title || ref.title.length < 3) {
        errors.push({
          type: 'incomplete',
          referenceId: ref.id,
          field: 'title',
          message: `第${index + 1}条参考文献标题缺失或不完整`,
          severity: 'error'
        });
      }
      
      if (ref.type === 'article' && !ref.journal) {
        errors.push({
          type: 'missing_field',
          referenceId: ref.id,
          field: 'journal',
          message: `第${index + 1}条期刊文章缺少期刊名称`,
          severity: 'error'
        });
      }
    }
    
    // 检查年份格式
    if (ref.year && !/^(19|20)\d{2}[a-z]?$/.test(ref.year)) {
      errors.push({
        type: 'invalid_format',
        referenceId: ref.id,
        field: 'year',
        message: `第${index + 1}条参考文献年份格式可能不正确：${ref.year}`,
        severity: 'warning'
      });
    }
    
    // 检查DOI格式
    if (ref.doi && !/^10\.\d{4,}/.test(ref.doi)) {
      errors.push({
        type: 'invalid_format',
        referenceId: ref.id,
        field: 'doi',
        message: `第${index + 1}条参考文献DOI格式可能不正确`,
        severity: 'warning'
      });
    }
  });
  
  return errors;
}

// 检测重复引用
export function findDuplicateReferences(references: Reference[]): {
  exactDuplicates: { indices: number[]; ref: Reference }[];
  similarReferences: { indices: number[]; reason: string }[];
} {
  const exactDuplicates: { indices: number[]; ref: Reference }[] = [];
  const similarReferences: { indices: number[]; reason: string }[] = [];
  
  const seenTitles = new Map<string, number[]>();
  const seenAuthors = new Map<string, number[]>();
  
  references.forEach((ref, index) => {
    // 按标题去重
    const titleKey = ref.title.toLowerCase().replace(/[^\w\s]/g, '');
    if (titleKey.length > 10) {
      const existing = seenTitles.get(titleKey);
      if (existing) {
        existing.push(index);
      } else {
        seenTitles.set(titleKey, [index]);
      }
    }
    
    // 按作者去重
    if (ref.authors.length > 0) {
      const authorKey = ref.authors.sort().join('|');
      const existing = seenAuthors.get(authorKey);
      if (existing) {
        existing.push(index);
      } else {
        seenAuthors.set(authorKey, [index]);
      }
    }
  });
  
  // 收集精确重复
  seenTitles.forEach((indices, _key) => {
    if (indices.length > 1) {
      exactDuplicates.push({
        indices,
        ref: references[indices[0]]
      });
    }
  });
  
  // 收集相似引用
  seenAuthors.forEach((indices, _key) => {
    if (indices.length > 1) {
      const refs = indices.map(i => references[i]);
      const titles = [...new Set(refs.map(r => r.title))];
      if (titles.length > 1) {
        similarReferences.push({
          indices,
          reason: '作者相同但标题不同，可能存在引用问题'
        });
      }
    }
  });
  
  return { exactDuplicates, similarReferences };
}
