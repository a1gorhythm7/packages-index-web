import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type Locale = 'en-US' | 'zh-CN';
type Dict = Record<string, string>;

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
};

const dictionaries: Record<Locale, Dict> = {
  'en-US': {
    appTitle: 'Packages Index',
    appSubtitle: 'Explore devices and packages with structured filters.',
    searchPlaceholderDevices: 'Search devices, variants, arch, or CPU…',
    searchPlaceholderPackages: 'Search packages, categories, or descriptions…',
    listByDevice: 'List by Device',
    listByPackages: 'List by Packages',
    devices: 'Devices',
    packages: 'Packages',
    architectures: 'Architectures',
    cpus: 'CPUs',
    categories: 'Categories',
    clearFilters: 'Clear filters',
    results: 'Results',
    loading: 'Loading…',
    noDevices: 'No devices found',
    noPackages: 'No packages found',
    noMatches: 'No matches found',
    adjustFilters: 'Try adjusting your search or filters.',
    variants: 'Variants',
    deviceType: 'Device',
    packageType: 'Package',
    noDescription: 'No description available',
    language: 'Language',
    english: 'English',
    chinese: '中文',
    activeFilters: 'Active filters',
    filterHelp: 'Use filters to narrow the current list.',
    deviceListDescription: '',
    packageListDescription: '',
    backToHome: 'Back to Home',
    back: 'Back',
    supportedPackages: 'Supported Packages',
    supportedDevices: 'Supported Devices',
    notFound: 'Not Found',
    version: 'Version',
    categoryLabel: 'Category',
    descriptionLabel: 'Description',
    details: 'Details',
    id: 'ID',
    manufacturer: 'Manufacturer',
  },
  'zh-CN': {
    appTitle: 'Packages Index',
    appSubtitle: '',
    searchPlaceholderDevices: '搜索设备、变体、架构或 CPU…',
    searchPlaceholderPackages: '搜索包、分类或描述…',
    listByDevice: '按设备浏览',
    listByPackages: '按包浏览',
    devices: '设备',
    packages: '软件包',
    architectures: '架构',
    cpus: 'CPU',
    categories: '分类',
    clearFilters: '清除筛选',
    results: '结果',
    loading: '加载中…',
    noDevices: '未找到设备',
    noPackages: '未找到软件包',
    noMatches: '没有匹配结果',
    adjustFilters: '请调整搜索词或筛选条件。',
    variants: '变体',
    deviceType: '设备',
    packageType: '软件包',
    noDescription: '暂无描述',
    language: '语言',
    english: 'English',
    chinese: '中文',
    activeFilters: '当前筛选',
    filterHelp: '使用筛选条件缩小当前列表。',
    deviceListDescription: '',
    packageListDescription: '',
    backToHome: '返回主页',
    back: '返回',
    supportedPackages: '支持的软件包',
    supportedDevices: '支持的设备',
    notFound: '未找到',
    version: '版本',
    categoryLabel: '分类',
    descriptionLabel: '描述',
    details: '详细信息',
    id: '标识符',
    manufacturer: '制造商',
  },
};

const I18nContext = createContext<I18nContextValue | null>(null);

function detectLocale(): Locale {
  if (typeof window === 'undefined') return 'en-US';
  const stored = window.localStorage.getItem('packages-index-locale');
  if (stored === 'en-US' || stored === 'zh-CN') return stored;
  return window.navigator.language.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(detectLocale);

  useEffect(() => {
    window.localStorage.setItem('packages-index-locale', locale);
    document.documentElement.lang = locale === 'zh-CN' ? 'zh-CN' : 'en';
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => {
    const t = (key: string, params?: Record<string, string | number>) => {
      const raw = dictionaries[locale][key] ?? dictionaries['en-US'][key] ?? key;
      if (!params) return raw;
      return Object.entries(params).reduce((acc, [name, value]) => acc.replaceAll(`{${name}}`, String(value)), raw);
    };

    return {
      locale,
      setLocale: setLocaleState,
      t,
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}

export type { Locale };
