import { ValidationResult, ValidationRule, ValidationRules } from './types';

// Validation Rules Factory
export const createValidationRules = (t: any): ValidationRules => ({
  required: (value: any): ValidationResult => {
    if (value === undefined || value === null) {
      return { isValid: false, message: t('formField.required') };
    }
    if (typeof value === 'string') {
      return {
        isValid: value.trim().length > 0,
        message: t('formField.required'),
      };
    }
    if (typeof value === 'number') {
      return {
        isValid: !isNaN(value),
        message: t('formField.required'),
      };
    }
    return { isValid: true, message: t('formField.required') };
  },

  email: (value: string): ValidationResult => ({
    isValid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    message: t('formField.email'),
  }),

  number: (value: any): ValidationResult => ({
    isValid: !isNaN(Number(value)),
    message: t('formField.number'),
  }),

  minLength:
    (min: number) =>
    (value: any): ValidationResult => {
      if (typeof value !== 'string') {
        return { isValid: false, message: t('formField.minLength', { min }) };
      }
      return {
        isValid: value.length >= min,
        message: t('formField.minLength', { min }),
      };
    },

  maxLength:
    (max: number) =>
    (value: any): ValidationResult => {
      if (typeof value !== 'string') {
        return { isValid: false, message: t('formField.maxLength', { max }) };
      }
      return {
        isValid: value.length <= max,
        message: t('formField.maxLength', { max }),
      };
    },

  ipv4Cidr: (value: string): ValidationResult => {
    const cidrPattern = /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/;
    if (!cidrPattern.test(value)) {
      return { isValid: false, message: t('formField.ipv4Cidr') };
    }
    const [ipPart] = value.split('/');
    const octets = ipPart.split('.');
    for (const octet of octets) {
      const num = parseInt(octet, 10);
      if (num < 0 || num > 255) {
        return { isValid: false, message: t('formField.ipv4Cidr') };
      }
    }
    const prefixLength = parseInt(value.split('/')[1], 10);
    if (prefixLength < 0 || prefixLength > 32) {
      return { isValid: false, message: t('formField.ipv4Cidr') };
    }
    return { isValid: true, message: t('formField.ipv4Cidr') };
  },

  ipv4: (value: string): ValidationResult => {
    const ipv4Pattern = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (!ipv4Pattern.test(value)) {
      return { isValid: false, message: t('formField.ipv4') };
    }
    const octets = value.split('.');
    for (const octet of octets) {
      const num = parseInt(octet, 10);
      if (num < 0 || num > 255) {
        return { isValid: false, message: t('formField.ipv4') };
      }
    }
    return { isValid: true, message: t('formField.ipv4') };
  },

  port: (value: string | number): ValidationResult => {
    const port = typeof value === 'string' ? parseInt(value, 10) : value;
    if (isNaN(port)) {
      return {
        isValid: false,
        message: t('formField.port') || '请输入有效的端口号(1-65535)',
      };
    }
    if (port < 1 || port > 65535) {
      return {
        isValid: false,
        message: t('formField.port') || '端口号必须在1-65535之间',
      };
    }
    return { isValid: true, message: '' };
  },

  hostname: (value: string): ValidationResult => {
    // 空值、未设置或 * 表示匹配所有主机名（不进行筛选）
    if (value === undefined || value === null || value === '' || value === '*') {
      return { isValid: true, message: '' };
    }

    const hostname = value.toString().trim();

    // 检查是否包含端口号（不允许）
    if (hostname.includes(':')) {
      return {
        isValid: false,
        message: t('formField.hostname') || '主机名不能包含端口号',
      };
    }

    // 通配符域名：*.example.com
    if (hostname.startsWith('*.')) {
      const domainPart = hostname.substring(2); // 去掉 *.

      // 通配符后面必须至少有一个域名标签，且总标签数至少为2
      if (domainPart.length === 0) {
        return {
          isValid: false,
          message: t('formField.hostname') || '通配符域名格式无效',
        };
      }

      // 校验域名部分
      const domainPattern = /^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;
      if (!domainPattern.test(domainPart)) {
        return {
          isValid: false,
          message: t('formField.hostname') || '通配符域名格式无效',
        };
      }

      return { isValid: true, message: '' };
    }

    // 精确域名：web.example.com
    const exactDomainPattern = /^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;
    if (!exactDomainPattern.test(hostname)) {
      return {
        isValid: false,
        message: t('formField.hostname') || '域名格式无效',
      };
    }

    return { isValid: true, message: '' };
  },
});

// Compose multiple validators
export const composeValidators = (...validators: ValidationRule[]): ValidationRule => {
  return (value: any): ValidationResult => {
    for (const validator of validators) {
      const result = validator(value);
      if (!result.isValid) return result;
    }
    return { isValid: true };
  };
};
