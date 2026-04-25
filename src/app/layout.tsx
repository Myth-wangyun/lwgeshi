import type { Metadata } from 'next';
import { Inspector } from 'react-dev-inspector';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: '论文格式助手 | Paper Format Assistant',
    template: '%s | 论文格式助手',
  },
  description:
    '专业的网页版论文格式自动整理工具，支持多种学术论文格式（GB/T 7714、IEEE、APA、MLA等），帮助您快速规范化论文格式、管理参考文献。',
  keywords: [
    '论文格式',
    '论文整理',
    '参考文献',
    '格式转换',
    'APA',
    'MLA',
    'IEEE',
    'GB/T 7714',
    '学术论文',
    '论文排版',
  ],
  authors: [{ name: 'Paper Format Assistant' }],
  generator: 'Coze Code',
  openGraph: {
    title: '论文格式助手 | Paper Format Assistant',
    description:
      '专业的网页版论文格式自动整理工具，支持多种学术论文格式',
    locale: 'zh_CN',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isDev = process.env.COZE_PROJECT_ENV === 'DEV';

  return (
    <html lang="zh-CN">
      <body className={`antialiased`}>
        {isDev && <Inspector />}
        {children}
        <Toaster />
      </body>
    </html>
  );
}
