// 辅助工具函数测试

import {
  generateResourceId,
  getResourceDisplayName,
  validateCIDR,
  validateIPv4,
  validatePort,
  calculateAvailableIPs,
  getGatewayFromCIDR,
  formatDate,
  getStatusColor,
  getStatusText,
} from '../utils/helpers';
import { RESOURCE_PREFIXES } from '../constants';

describe('helpers', () => {
  describe('generateResourceId', () => {
    it('应生成以正确前缀开头的资源 ID', () => {
      const id = generateResourceId('VPC');
      expect(id.startsWith(RESOURCE_PREFIXES.VPC)).toBe(true);
    });

    it('应生成唯一的资源 ID', () => {
      const id1 = generateResourceId('VPC');
      const id2 = generateResourceId('VPC');
      expect(id1).not.toBe(id2);
    });
  });

  describe('getResourceDisplayName', () => {
    it('应返回注解中的资源名称', () => {
      const resource = {
        metadata: {
          name: 'vpc-abc123',
          annotations: {
            cloudResName: '测试 VPC',
          },
        },
      };
      expect(getResourceDisplayName(resource)).toBe('测试 VPC');
    });

    it('当没有注解时应返回 metadata.name', () => {
      const resource = {
        metadata: {
          name: 'vpc-abc123',
        },
      };
      expect(getResourceDisplayName(resource)).toBe('vpc-abc123');
    });

    it('当资源为空时应返回空字符串', () => {
      expect(getResourceDisplayName({})).toBe('');
      expect(getResourceDisplayName(null as unknown as Record<string, unknown>)).toBe('');
    });
  });

  describe('validateCIDR', () => {
    it('应验证正确的 CIDR', () => {
      expect(validateCIDR('192.168.0.0/16')).toBe(true);
      expect(validateCIDR('10.0.0.0/8')).toBe(true);
      expect(validateCIDR('172.16.0.0/12')).toBe(true);
    });

    it('应拒绝不正确的 CIDR', () => {
      expect(validateCIDR('192.168.0.0')).toBe(false);
      expect(validateCIDR('192.168.0.0/33')).toBe(false);
      expect(validateCIDR('256.168.0.0/16')).toBe(false);
      expect(validateCIDR('invalid')).toBe(false);
    });
  });

  describe('validateIPv4', () => {
    it('应验证正确的 IPv4 地址', () => {
      expect(validateIPv4('192.168.1.1')).toBe(true);
      expect(validateIPv4('10.0.0.1')).toBe(true);
      expect(validateIPv4('255.255.255.255')).toBe(true);
    });

    it('应拒绝不正确的 IPv4 地址', () => {
      expect(validateIPv4('192.168.1')).toBe(false);
      expect(validateIPv4('256.168.1.1')).toBe(false);
      expect(validateIPv4('192.168.1.1.1')).toBe(false);
      expect(validateIPv4('invalid')).toBe(false);
    });
  });

  describe('validatePort', () => {
    it('应验证正确的端口号', () => {
      expect(validatePort(1)).toBe(true);
      expect(validatePort(80)).toBe(true);
      expect(validatePort(443)).toBe(true);
      expect(validatePort(65535)).toBe(true);
    });

    it('应拒绝不正确的端口号', () => {
      expect(validatePort(0)).toBe(false);
      expect(validatePort(65536)).toBe(false);
      expect(validatePort(-1)).toBe(false);
    });
  });

  describe('calculateAvailableIPs', () => {
    it('应计算正确的可用 IP 数量', () => {
      expect(calculateAvailableIPs('192.168.0.0/24')).toBe(254);
      expect(calculateAvailableIPs('192.168.0.0/16')).toBe(65534);
      expect(calculateAvailableIPs('10.0.0.0/8')).toBe(16777214);
    });

    it('应处理无效的 CIDR', () => {
      expect(calculateAvailableIPs('invalid')).toBe(0);
    });
  });

  describe('getGatewayFromCIDR', () => {
    it('应从 CIDR 获取网关地址', () => {
      expect(getGatewayFromCIDR('192.168.0.0/24')).toBe('192.168.0.1');
      expect(getGatewayFromCIDR('10.0.0.0/8')).toBe('10.0.0.1');
    });

    it('应处理无效的 CIDR', () => {
      expect(getGatewayFromCIDR('invalid')).toBe('');
    });
  });

  describe('formatDate', () => {
    it('应格式化时间戳', () => {
      const result = formatDate('2024-01-15T10:30:00Z');
      expect(result).not.toBe('-');
      expect(result).toContain('2024');
    });

    it('应处理空值', () => {
      expect(formatDate('')).toBe('-');
      expect(formatDate(undefined)).toBe('-');
    });
  });

  describe('getStatusColor', () => {
    it('应返回正确的状态颜色', () => {
      expect(getStatusColor('available')).toBe('success');
      expect(getStatusColor('running')).toBe('success');
      expect(getStatusColor('pending')).toBe('warning');
      expect(getStatusColor('error')).toBe('error');
    });

    it('应处理未知状态', () => {
      expect(getStatusColor('unknown')).toBe('default');
    });
  });

  describe('getStatusText', () => {
    it('应返回正确的状态文本', () => {
      expect(getStatusText('available')).toBe('可用');
      expect(getStatusText('running')).toBe('运行中');
      expect(getStatusText('pending')).toBe('等待中');
    });

    it('应返回原始状态文本', () => {
      expect(getStatusText('unknown')).toBe('unknown');
    });
  });
});
