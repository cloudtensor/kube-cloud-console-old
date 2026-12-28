import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Mock i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, any>) => {
      if (params && params.min) return `最小长度为${params.min}`;
      if (params && params.max) return `最大长度为${params.max}`;
      const translationMap: Record<string, string> = {
        'formField.required': '此字段不能为空',
        'formField.email': '请输入有效的邮箱地址',
        'formField.number': '请输入有效的数字',
        'formField.minLength': '长度不足',
        'formField.maxLength': '长度超出',
        'formField.ipv4Cidr': '请输入有效的IPv4 CIDR',
        'formField.ipv4': '请输入有效的IPv4地址',
        'formField.port': '请输入有效的端口号(1-65535)',
        'formField.allValid': '表单验证通过',
        'formField.hasErrors': '表单存在错误',
      };
      return translationMap[key] || key;
    },
    i18n: {
      language: 'zh',
      changeLanguage: vi.fn(),
    },
  }),
  initReactI18next: { type: '3rdParty', init: vi.fn() },
}));

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
