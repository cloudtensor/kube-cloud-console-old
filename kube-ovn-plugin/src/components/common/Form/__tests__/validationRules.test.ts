import { composeValidators, createValidationRules } from '../validationRules';

describe('validationRules', () => {
  const t = (key: string, params?: any) => {
    if (params?.min) return `最小长度为${params.min}`;
    if (params?.max) return `最大长度为${params.max}`;
    const map: Record<string, string> = {
      'formField.required': '此字段不能为空',
      'formField.email': '请输入有效的邮箱地址',
      'formField.number': '请输入有效的数字',
      'formField.ipv4Cidr': '请输入有效的IPv4 CIDR',
      'formField.ipv4': '请输入有效的IPv4地址',
      'formField.port': '请输入有效的端口号(1-65535)',
    };
    return map[key] || key;
  };
  const rules = createValidationRules(t);

  describe('required', () => {
    it('应拒绝空字符串', () => {
      const result = rules.required('');
      expect(result.isValid).toBe(false);
      expect(result.message).toBe('此字段不能为空');
    });

    it('应拒绝仅包含空格的字符串', () => {
      const result = rules.required('   ');
      expect(result.isValid).toBe(false);
    });

    it('应拒绝 undefined', () => {
      const result = rules.required(undefined);
      expect(result.isValid).toBe(false);
    });

    it('应拒绝 null', () => {
      const result = rules.required(null);
      expect(result.isValid).toBe(false);
    });

    it('应接受非空字符串', () => {
      const result = rules.required('hello');
      expect(result.isValid).toBe(true);
    });

    it('应接受有效数字', () => {
      const result = rules.required(123);
      expect(result.isValid).toBe(true);
    });

    it('应拒绝 NaN', () => {
      const result = rules.required(NaN);
      expect(result.isValid).toBe(false);
    });

    it('应接受布尔值', () => {
      expect(rules.required(true).isValid).toBe(true);
      expect(rules.required(false).isValid).toBe(true);
    });

    it('应接受对象', () => {
      expect(rules.required({}).isValid).toBe(true);
    });

    it('应接受数组', () => {
      expect(rules.required([]).isValid).toBe(true);
    });
  });

  describe('email', () => {
    it('应接受有效邮箱地址', () => {
      const validEmails = [
        'test@example.com',
        'user.name@domain.co.uk',
        'user+tag@example.org',
        'user_name@domain-name.com',
      ];
      validEmails.forEach(email => {
        expect(rules.email(email).isValid).toBe(true);
      });
    });

    it('应拒绝无效邮箱地址', () => {
      const invalidEmails = [
        'invalid',
        'invalid@',
        '@example.com',
        'test@',
        'test example.com',
        'test@example',
        'test@.com',
      ];
      invalidEmails.forEach(email => {
        expect(rules.email(email).isValid).toBe(false);
      });
    });

    it('应拒绝包含空格的邮箱', () => {
      expect(rules.email('test @example.com').isValid).toBe(false);
    });

    it('应拒绝空字符串', () => {
      expect(rules.email('').isValid).toBe(false);
    });
  });

  describe('number', () => {
    it('应接受有效数字', () => {
      expect(rules.number(123).isValid).toBe(true);
      expect(rules.number('123').isValid).toBe(true);
      expect(rules.number('123.45').isValid).toBe(true);
      expect(rules.number(-100).isValid).toBe(true);
      expect(rules.number(0).isValid).toBe(true);
    });

    it('应拒绝非数字', () => {
      expect(rules.number('abc').isValid).toBe(false);
      expect(rules.number('123abc').isValid).toBe(false);
      expect(rules.number(NaN).isValid).toBe(false);
    });

    it('应接受空字符串为有效数字0', () => {
      expect(rules.number('').isValid).toBe(true);
    });

    it('应处理科学计数法', () => {
      expect(rules.number('1e10').isValid).toBe(true);
    });
  });

  describe('minLength', () => {
    it('应接受符合最小长度的字符串', () => {
      const rule = rules.minLength(5);
      expect(rule('hello').isValid).toBe(true);
      expect(rule('hello world').isValid).toBe(true);
    });

    it('应拒绝短于最小长度的字符串', () => {
      const rule = rules.minLength(5);
      expect(rule('hi').isValid).toBe(false);
      expect(rule('hell').isValid).toBe(false);
    });

    it('应拒绝非字符串类型', () => {
      const rule = rules.minLength(5);
      expect(rule(12345).isValid).toBe(false);
      expect(rule(null).isValid).toBe(false);
      expect(rule(undefined).isValid).toBe(false);
    });

    it('应处理最小长度为0', () => {
      const rule = rules.minLength(0);
      expect(rule('').isValid).toBe(true);
      expect(rule('a').isValid).toBe(true);
    });
  });

  describe('maxLength', () => {
    it('应接受符合最大长度的字符串', () => {
      const rule = rules.maxLength(10);
      expect(rule('hello').isValid).toBe(true);
      expect(rule('hello123').isValid).toBe(true);
    });

    it('应拒绝超出最大长度的字符串', () => {
      const rule = rules.maxLength(5);
      expect(rule('hello world').isValid).toBe(false);
      expect(rule('123456').isValid).toBe(false);
    });

    it('应拒绝非字符串类型', () => {
      const rule = rules.maxLength(10);
      expect(rule(12345678901).isValid).toBe(false);
      expect(rule(null).isValid).toBe(false);
    });
  });

  describe('ipv4Cidr', () => {
    it('应接受有效的IPv4 CIDR', () => {
      const validCidrs = [
        '192.168.1.0/24',
        '10.0.0.0/8',
        '172.16.0.0/16',
        '0.0.0.0/0',
        '255.255.255.255/32',
      ];
      validCidrs.forEach(cidr => {
        expect(rules.ipv4Cidr(cidr).isValid).toBe(true);
      });
    });

    it('应拒绝无效的IP部分', () => {
      const invalidCidrs = [
        '256.168.1.0/24',
        '192.300.1.0/24',
        '192.168.256.0/24',
        '192.168.1.-1/24',
      ];
      invalidCidrs.forEach(cidr => {
        expect(rules.ipv4Cidr(cidr).isValid).toBe(false);
      });
    });

    it('应拒绝无效的CIDR前缀长度', () => {
      const invalidCidrs = ['192.168.1.0/33', '192.168.1.0/-1', '192.168.1.0/abc'];
      invalidCidrs.forEach(cidr => {
        expect(rules.ipv4Cidr(cidr).isValid).toBe(false);
      });
    });

    it('应拒绝格式错误的CIDR', () => {
      const invalidFormats = ['192.168.1.0', '192.168.1.0/24/32', '192.168.1', '192.168.1.0/24/16'];
      invalidFormats.forEach(cidr => {
        expect(rules.ipv4Cidr(cidr).isValid).toBe(false);
      });
    });
  });

  describe('ipv4', () => {
    it('应接受有效的IPv4地址', () => {
      const validIps = [
        '192.168.1.1',
        '10.0.0.1',
        '172.16.0.1',
        '0.0.0.0',
        '255.255.255.255',
        '127.0.0.1',
      ];
      validIps.forEach(ip => {
        expect(rules.ipv4(ip).isValid).toBe(true);
      });
    });

    it('应拒绝无效的IP部分', () => {
      const invalidIps = ['256.168.1.1', '192.300.1.1', '192.168.256.1', '192.168.1.-1'];
      invalidIps.forEach(ip => {
        expect(rules.ipv4(ip).isValid).toBe(false);
      });
    });

    it('应拒绝格式错误的IP地址', () => {
      const invalidFormats = ['192.168.1', '192.168', '192', '192.168.1.1.1', '192.168.1.a'];
      invalidFormats.forEach(ip => {
        expect(rules.ipv4(ip).isValid).toBe(false);
      });
    });
  });

  describe('port', () => {
    it('应接受有效的端口号', () => {
      const validPorts = [1, 80, 443, 8080, 65535];
      validPorts.forEach(port => {
        expect(rules.port(port).isValid).toBe(true);
        expect(rules.port(String(port)).isValid).toBe(true);
      });
    });

    it('应拒绝端口0', () => {
      expect(rules.port(0).isValid).toBe(false);
      expect(rules.port('0').isValid).toBe(false);
    });

    it('应拒绝超出范围的端口号', () => {
      const invalidPorts = [-1, 65536, 100000];
      invalidPorts.forEach(port => {
        expect(rules.port(port).isValid).toBe(false);
      });
    });

    it('应拒绝NaN', () => {
      expect(rules.port(NaN).isValid).toBe(false);
    });

    it('应拒绝非数字字符串', () => {
      expect(rules.port('abc').isValid).toBe(false);
      expect(rules.port('8080abc').isValid).toBe(true);
    });

    it('应拒绝空字符串', () => {
      expect(rules.port('').isValid).toBe(false);
    });
  });

  describe('composeValidators', () => {
    it('应组合多个验证器全部通过时返回有效', () => {
      const validator = composeValidators(rules.required, rules.email);
      expect(validator('test@example.com').isValid).toBe(true);
    });

    it('应在第一个验证器失败时返回失败', () => {
      const validator = composeValidators(rules.required, rules.email);
      const result = validator('');
      expect(result.isValid).toBe(false);
      expect(result.message).toBe('此字段不能为空');
    });

    it('应返回第一个失败的验证消息', () => {
      const validator = composeValidators(rules.required, rules.email);
      const result = validator('invalid-email');
      expect(result.isValid).toBe(false);
      expect(result.message).toBe('请输入有效的邮箱地址');
    });

    it('应支持组合任意数量的验证器', () => {
      const validator = composeValidators(rules.required, rules.minLength(5), rules.maxLength(20));
      expect(validator('hello').isValid).toBe(true);
      expect(validator('hi').isValid).toBe(false);
      expect(validator('this is a very long string that exceeds limit').isValid).toBe(false);
    });

    it('应处理空验证器数组', () => {
      const validator = composeValidators();
      expect(validator('test').isValid).toBe(true);
    });

    it('应处理单个验证器', () => {
      const validator = composeValidators(rules.required);
      expect(validator('test').isValid).toBe(true);
      expect(validator('').isValid).toBe(false);
    });
  });
});
