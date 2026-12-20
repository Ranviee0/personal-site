import type { Locale } from './i18n';

export const siteConfig = {
  name: 'Astro Narrow',
  shortName: 'Astro Narrow',
  description: 'A content-focused Astro theme inspired by Hugo Narrow.',
  author: {
    name: "Ranviee's Personal Site",
    title: {
      th: 'ตอนนี้มีงานประจำเป็น Dev ให้กับบริษัทแห่งหนึ่งในกรุงเทพ แต่ถ้าผมว่างก็จะมาทำคลิป YouTube บ้าง นั่นล่ะคือเหตุผลว่าทำไมคลิปถึงออกประมาณ 6 เดือนครั้ง'
    },
    description: {
      th: 'เว็บไซต์นี้ผมจะเอาไว้เก็บ Blog เป็นหลัก'
    },
    avatar: '/images/avatar.png',
    social: [
      { name: 'GitHub', url: 'https://github.com/Ranviee0/', icon: 'simple-icons:github' },
      { name: 'YouTube', url: 'https://www.youtube.com/@ranviee', icon: 'lucide:youtube' }
    ]
  },
  contentWidth: '56rem',
  ui: {
    dock: {
      enabled: true
    },
    toc: {
      // Keep the TOC panel open when the dock sits beside the article.
      // `ASTRO_TOC_PIN` overrides it at build time; a visitor's own pin toggle
      // wins from then on. Entries opt out with `toc: false` frontmatter.
      defaultPin: false
    }
  },
  // Items are either a registered route id ('posts' | 'projects' | 'archives')
  // or an inline link. Inline links accept internal paths and external URLs:
  // { label: 'Astro', href: 'https://astro.build/', icon: 'lucide:rocket' }
  // { label: { th: 'เกี่ยวกับ' }, href: '/about/' }
  nav: ['posts', 'projects', 'archives'],
  home: {
    recentPosts: {
      enabled: true,
      limit: 3
    }
  },
  list: {
    pageSize: 10
  },
  comments: {
    enabled: false,
    provider: 'giscus',
    giscus: {
      repo: '',
      repoId: '',
      category: '',
      categoryId: '',
      mapping: 'pathname',
      strict: '0',
      reactionsEnabled: '1',
      emitMetadata: '0',
      inputPosition: 'bottom',
      theme: 'preferred_color_scheme'
    }
  },
  analytics: {
    enabled: false,
    provider: 'umami',
    umami: {
      src: '',
      websiteId: '',
      domains: ''
    }
  },
  gallery: {
    enabled: true,
    defaultLayout: 'justified',
    gap: 10,
    targetRowHeight: 220,
    lastRowBehavior: 'center',
    columnWidth: 220,
    columns: 'auto'
  },
  lightbox: {
    enabled: true
  },
  post: {
    relatedCount: 3,
    license: {
      enabled: true,
      name: 'CC BY-NC-SA 4.0',
      url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
      // Shown after the linked license name, per locale.
      description: {
        th: 'งานนี้เผยแพร่ภายใต้สัญญาอนุญาตครีเอทีฟคอมมอนส์ แสดงที่มา-ไม่ใช้เพื่อการค้า-อนุญาตแบบเดียวกัน 4.0 สากล'
      }
    }
  }
} satisfies {
  name: string;
  shortName: string;
  description: string;
  author: {
    name: string;
    title: Record<Locale, string>;
    description: Record<Locale, string>;
    avatar: string;
    social: Array<{ name: string; url: string; icon: string }>;
  };
  contentWidth: `${number}rem`;
  ui: {
    dock: {
      enabled: boolean;
    };
    toc: {
      defaultPin: boolean;
    };
  };
  nav: Array<string | { label: string | Record<Locale, string>; href: string; icon?: string }>;
  home: {
    recentPosts: { enabled: boolean; limit: number };
  };
  list: {
    pageSize: number;
  };
  comments: Record<string, any>;
  analytics: Record<string, any>;
  gallery: Record<string, any>;
  lightbox: Record<string, any>;
  post: Record<string, any>;
};
