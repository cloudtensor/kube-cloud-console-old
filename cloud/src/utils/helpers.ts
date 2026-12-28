// 云资源管理插件 - 辅助工具函数

import { ANNOTATIONS, RESOURCE_PREFIXES } from '../constants';

// ============================================
// 资源 ID 生成
// ============================================

export function generateResourceId(type: keyof typeof RESOURCE_PREFIXES): string {
  const prefix = RESOURCE_PREFIXES[type];
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 6);
  return `${prefix}${timestamp}${random}`;
}

// ============================================
// 资源名称处理
// ============================================

export function getResourceDisplayName(resource: { metadata?: { annotations?: Record<string, string>; name?: string } }): string {
  if (!resource?.metadata) return '';
  return resource.metadata.annotations?.[ANNOTATIONS.RESOURCE_NAME] || resource.metadata.name || '';
}

export function getResourceDescription(resource: { metadata?: { annotations?: Record<string, string> } }): string {
  if (!resource?.metadata) return '';
  return resource.metadata.annotations?.[ANNOTATIONS.RESOURCE_DESC] || '';
}

// ============================================
// CIDR 计算
// ============================================

export function calculateAvailableIPs(cidr: string): number {
  const match = cidr.match(/\/(\d+)$/);
  if (!match) return 0;
  const prefix = parseInt(match[1], 10);
  if (prefix < 1 || prefix > 32) return 0;
  return Math.pow(2, 32 - prefix) - 2; // 减去网络地址和广播地址
}

export function getGatewayFromCIDR(cidr: string): string {
  const parts = cidr.split('/');
  if (parts.length !== 2) return '';
  const ipParts = parts[0].split('.');
  if (ipParts.length !== 4) return '';
  ipParts[3] = '1';
  return ipParts.join('.');
}

export function validateCIDR(cidr: string): boolean {
  const pattern = /^(\d{1,3}\.){3}\d{1,3}\/(\d{1,2})$/;
  if (!pattern.test(cidr)) return false;
  const [ip, prefix] = cidr.split('/');
  const prefixNum = parseInt(prefix, 10);
  if (prefixNum < 1 || prefixNum > 32) return false;
  const octets = ip.split('.');
  return octets.every(octet => {
    const num = parseInt(octet, 10);
    return num >= 0 && num <= 255;
  });
}

// ============================================
// IP 地址验证
// ============================================

export function validateIPv4(ip: string): boolean {
  const pattern = /^(\d{1,3}\.){3}\d{1,3}$/;
  if (!pattern.test(ip)) return false;
  const octets = ip.split('.');
  return octets.every(octet => {
    const num = parseInt(octet, 10);
    return num >= 0 && num <= 255;
  });
}

export function validatePort(port: number): boolean {
  return port >= 1 && port <= 65535;
}

// ============================================
// 时间格式化
// ============================================

export function formatDate(timestamp?: string): string {
  if (!timestamp) return '-';
  const date = new Date(timestamp);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDuration(startTime?: string, endTime?: string): string {
  if (!startTime) return '-';
  const start = new Date(startTime).getTime();
  const end = endTime ? new Date(endTime).getTime() : Date.now();
  const diff = end - start;
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  
  if (days > 0) return `${days}天${hours}小时`;
  if (hours > 0) return `${hours}小时`;
  return `${Math.floor(diff / (1000 * 60))}分钟`;
}

// ============================================
// 状态处理
// ============================================

export function getStatusColor(status: string): string {
  const statusMap: Record<string, string> = {
    available: 'success',
    running: 'success',
    active: 'success',
    pending: 'warning',
    creating: 'warning',
    error: 'error',
    failed: 'error',
    deleting: 'default',
    terminated: 'default',
  };
  return statusMap[status.toLowerCase()] || 'default';
}

export function getStatusText(status: string): string {
  const statusMap: Record<string, string> = {
    available: '可用',
    running: '运行中',
    active: '活跃',
    pending: '等待中',
    creating: '创建中',
    error: '错误',
    failed: '失败',
    deleting: '删除中',
    terminated: '已终止',
  };
  return statusMap[status.toLowerCase()] || status;
}

// ============================================
// 数据转换
// ============================================

export function parseLabels(labels?: Record<string, string>): Array<{ key: string; value: string }> {
  if (!labels) return [];
  return Object.entries(labels).map(([key, value]) => ({ key, value }));
}

export function stringifyLabels(labels: Array<{ key: string; value: string }>): Record<string, string> {
  return labels.reduce((acc, { key, value }) => {
    acc[key] = value;
    return acc;
  }, {} as Record<string, string>);
}

// ============================================
// 搜索过滤
// ============================================

export function filterByKeyword<T extends Record<string, unknown>>(
  items: T[],
  keyword: string,
  fields: string[]
): T[] {
  if (!keyword) return items;
  const lowerKeyword = keyword.toLowerCase();
  return items.filter(item =>
    fields.some(field => {
      const value = getNestedValue(item, field);
      return String(value).toLowerCase().includes(lowerKeyword);
    })
  );
}

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce((acc: unknown, key: string) => {
    if (acc && typeof acc === 'object') {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

// ============================================
// 数组操作
// ============================================

export function uniqueBy<T>(array: T[], key: keyof T): T[] {
  const seen = new Set();
  return array.filter(item => {
    const value = item[key];
    if (seen.has(value)) return false;
    seen.add(value);
    return true;
  });
}

export function groupBy<T>(array: T[], key: keyof T): Record<string, T[]> {
  return array.reduce((acc, item) => {
    const value = String(item[key]);
    if (!acc[value]) acc[value] = [];
    acc[value].push(item);
    return acc;
  }, {} as Record<string, T[]>);
}

// ============================================
// 文件处理
// ============================================

export function downloadJSON(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

// ============================================
// 防抖节流
// ============================================

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return function (this: unknown, ...args: Parameters<T>) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

export function throttle<T extends (...args: unknown[]) => unknown>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  return function (this: unknown, ...args: Parameters<T>) {
    if (!inThrottle) {
      fn.apply(this, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

// ============================================
// 深拷贝
// ============================================

export function deepClone<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime()) as unknown as T;
  if (Array.isArray(obj)) return obj.map(item => deepClone(item)) as unknown as T;
  const cloned = {} as T;
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      cloned[key] = deepClone(obj[key]);
    }
  }
  return cloned;
}
