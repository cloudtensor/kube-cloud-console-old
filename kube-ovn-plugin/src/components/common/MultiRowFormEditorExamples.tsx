/**
 * MultiRowFormEditor 使用示例集合
 */

import {
  DuplicateConfig,
  MultiRowFormEditor,
  OutputConfig,
  RowFieldConfig,
} from './MultiRowFormEditor';

// ============================================================================
// 示例 1: 端口列表配置（简单的文本和数字字段）
// ============================================================================
export function PortListExample() {
  // 字段配置
  const fields: RowFieldConfig[] = [
    {
      key: 'protocol',
      type: 'select',
      label: 'Protocol',
      gridXs: 3,
      options: ['TCP', 'UDP', 'SCTP'],
      defaultValue: 'TCP',
      required: true,
    },
    {
      key: 'port',
      type: 'number',
      label: 'Port',
      gridXs: 3,
      placeholder: '80',
      required: true,
      validation: (value: string) => {
        const port = Number(value);
        if (port < 1 || port > 65535) {
          return 'Port must be between 1 and 65535';
        }
        return null;
      },
    },
    {
      key: 'description',
      type: 'text',
      label: 'Description',
      gridXs: 6,
      placeholder: 'Optional description',
    },
  ];

  // 重复检测：基于 protocol + port
  const duplicateConfig: DuplicateConfig = {
    enabled: true,
    fields: ['protocol', 'port'],
  };

  // 输出配置：不需要 id 字段
  const outputConfig: OutputConfig = {
    excludeFields: ['id'],
  };

  return (
    <MultiRowFormEditor
      fields={fields}
      duplicateConfig={duplicateConfig}
      outputConfig={outputConfig}
      behavior={{
        minRows: 1,
        maxRows: 10,
        addButtonText: 'Add Port',
      }}
      title="Add Ports"
      buttonLabel="Ports"
      onConfirm={data => console.log('Port config:', data)}
    />
  );
}

// ============================================================================
// 示例 2: 安全组规则（复杂验证和隐藏字段）
// ============================================================================
export function SecurityGroupRuleExample() {
  const fields: RowFieldConfig[] = [
    {
      key: 'direction',
      type: 'select',
      label: 'Direction',
      gridXs: 2,
      options: ['ingress', 'egress'],
      defaultValue: 'ingress',
      required: true,
    },
    {
      key: 'ethertype',
      type: 'select',
      label: 'Ethertype',
      gridXs: 2,
      options: ['IPv4', 'IPv6'],
      defaultValue: 'IPv4',
      required: true,
    },
    {
      key: 'protocol',
      type: 'select',
      label: 'Protocol',
      gridXs: 2,
      options: ['any', 'tcp', 'udp', 'icmp', 'icmpv6'],
      defaultValue: 'any',
    },
    {
      key: 'portRangeMin',
      type: 'number',
      label: 'Port Min',
      gridXs: 2,
      placeholder: '1',
    },
    {
      key: 'portRangeMax',
      type: 'number',
      label: 'Port Max',
      gridXs: 2,
      placeholder: '65535',
    },
    {
      key: 'remoteIPPrefix',
      type: 'text',
      label: 'Remote IP',
      gridXs: 8,
      placeholder: '192.168.0.0/24 or 0.0.0.0/0',
      validation: (value: string) => {
        const cidrRegex =
          /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)(\/([0-9]|[1-2][0-9]|3[0-2]))$/;
        if (value && !cidrRegex.test(value)) {
          return 'Invalid CIDR format';
        }
        return null;
      },
    },
    // 隐藏字段：远程组 ID（从下拉选择时使用）
    {
      key: 'remoteGroupID',
      type: 'hidden',
      defaultValue: '',
    },
  ];

  // 自定义验证：确保 portMax >= portMin
  const validateRow = (row: any) => {
    const errors: Record<string, string> = {};
    const min = Number(row.portRangeMin);
    const max = Number(row.portRangeMax);

    if (min > 0 && max > 0 && min > max) {
      errors.portRangeMin = 'Port min must be less than or equal to port max';
    }

    return errors;
  };

  const duplicateConfig: DuplicateConfig = {
    enabled: true,
  };

  const outputConfig: OutputConfig = {
    // 字段重命名：将驼峰命名转换为下划线命名
    renameFields: {
      portRangeMin: 'port_range_min',
      portRangeMax: 'port_range_max',
      remoteIPPrefix: 'remote_ip_prefix',
      remoteGroupID: 'remote_group_id',
    },
    excludeFields: ['id'],
  };

  return (
    <MultiRowFormEditor
      fields={fields}
      validateRow={validateRow}
      duplicateConfig={duplicateConfig}
      outputConfig={outputConfig}
      behavior={{
        minRows: 1,
        addButtonText: 'Add Rule',
      }}
      title="Add Security Group Rules"
      buttonLabel="Security Group Rules"
      onConfirm={data => console.log('SG rules:', data)}
    />
  );
}

// ============================================================================
// 示例 3: DNS 记录（多行文本和自定义重复检测）
// ============================================================================
export function DNSRecordExample() {
  const fields: RowFieldConfig[] = [
    {
      key: 'type',
      type: 'select',
      label: 'Record Type',
      gridXs: 2,
      options: ['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'SRV'],
      defaultValue: 'A',
      required: true,
    },
    {
      key: 'name',
      type: 'text',
      label: 'Name',
      gridXs: 3,
      placeholder: 'www',
      required: true,
      validation: (value: string) => {
        if (!/^[a-zA-Z0-9.-]+$/.test(value)) {
          return 'Invalid name format';
        }
        return null;
      },
    },
    {
      key: 'value',
      type: 'text',
      label: 'Value',
      gridXs: 5,
      placeholder: '192.168.1.1',
      required: true,
      multiline: true,
      rows: 2,
    },
    {
      key: 'ttl',
      type: 'number',
      label: 'TTL',
      gridXs: 2,
      placeholder: '3600',
      defaultValue: 3600,
      validation: (value: string) => {
        const ttl = Number(value);
        if (ttl < 60 || ttl > 86400) {
          return 'TTL must be between 60 and 86400';
        }
        return null;
      },
    },
  ];

  // 自定义重复检测逻辑
  const duplicateConfig: DuplicateConfig = {
    enabled: true,
    customCheck: records => {
      const duplicateIds = new Set<string>();
      const recordMap = new Map<string, string[]>();

      records.forEach(record => {
        // 记录类型和名称相同即为重复
        const key = `${record.type}:${record.name}`.toLowerCase();
        if (!recordMap.has(key)) {
          recordMap.set(key, []);
        }
        recordMap.get(key)!.push(record.id);
      });

      recordMap.forEach(ids => {
        if (ids.length > 1) {
          ids.forEach(id => duplicateIds.add(id));
        }
      });

      return duplicateIds;
    },
  };

  return (
    <MultiRowFormEditor
      fields={fields}
      duplicateConfig={duplicateConfig}
      title="Add DNS Records"
      buttonLabel="DNS Records"
      onConfirm={data => console.log('DNS records:', data)}
    />
  );
}

// ============================================================================
// 示例 4: 标签/元数据（简单的键值对）
// ============================================================================
export function LabelsExample() {
  const fields: RowFieldConfig[] = [
    {
      key: 'key',
      type: 'text',
      label: 'Key',
      gridXs: 5,
      placeholder: 'environment',
      required: true,
      validation: (value: string) => {
        // Kubernetes label key 验证
        if (
          !/^[a-z0-9]([-a-z0-9]*[a-z0-9])?(\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*\/([A-Za-z0-9][-A-Za-z0-9_.]*)?[A-Za-z0-9]$/.test(
            value
          )
        ) {
          return 'Invalid label key format';
        }
        return null;
      },
    },
    {
      key: 'value',
      type: 'text',
      label: 'Value',
      gridXs: 5,
      placeholder: 'production',
      required: true,
      validation: (value: string) => {
        if (value.length > 63) {
          return 'Label value must be at most 63 characters';
        }
        return null;
      },
    },
  ];

  // 标签键不能重复
  const duplicateConfig: DuplicateConfig = {
    enabled: true,
    fields: ['key'],
  };

  const outputConfig: OutputConfig = {
    transform: rows => {
      const result: Record<string, string> = {};
      rows.forEach(row => {
        result[row.key] = row.value;
      });
      return [result]; // 返回数组格式保持一致性
    },
  };

  return (
    <MultiRowFormEditor
      fields={fields}
      duplicateConfig={duplicateConfig}
      outputConfig={outputConfig}
      behavior={{
        addButtonText: 'Add Label',
      }}
      title="Add Labels"
      buttonLabel="Labels"
      onConfirm={data => console.log('Labels:', data)}
    />
  );
}

// ============================================================================
// 示例 5: 环境变量（带作用域的多行文本）
// ============================================================================
export function EnvVarsExample() {
  const fields: RowFieldConfig[] = [
    {
      key: 'name',
      type: 'text',
      label: 'Name',
      gridXs: 3,
      placeholder: 'DB_HOST',
      required: true,
    },
    {
      key: 'value',
      type: 'text',
      label: 'Value',
      gridXs: 5,
      placeholder: 'localhost:5432',
      multiline: true,
      rows: 2,
    },
    {
      key: 'secret',
      type: 'text',
      label: 'Secret',
      gridXs: 4,
      placeholder: 'my-secret-name',
      helperText: 'Reference to a secret instead of plain text',
    },
  ];

  // 自定义验证：不能同时设置 value 和 secret
  const validateRow = (row: any) => {
    const errors: Record<string, string> = {};
    if (row.value && row.secret) {
      errors.value = 'Cannot specify both value and secret';
    }
    return errors;
  };

  const outputConfig: OutputConfig = {
    transform: rows => {
      return rows.map(row => {
        if (row.secret) {
          return {
            name: row.name,
            valueFrom: {
              secretKeyRef: {
                name: row.secret,
                key: row.name,
              },
            },
          };
        }
        return {
          name: row.name,
          value: row.value,
        };
      });
    },
  };

  return (
    <MultiRowFormEditor
      fields={fields}
      validateRow={validateRow}
      outputConfig={outputConfig}
      behavior={{
        addButtonText: 'Add Environment Variable',
      }}
      title="Add Environment Variables"
      buttonLabel="Environment Variables"
      onConfirm={data => console.log('Env vars:', data)}
    />
  );
}
