import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { MultiRowFormEditor, RowFieldConfig, RowRecord } from '../common/MultiRowFormEditor';

/**
 * SG 规则批量添加按钮组件
 */
export function AddSGRuleButton({ afterConfirm, item, resName }: any) {
  console.log('AddSGRuleButton afterConfirm : ', afterConfirm);

  const { t } = useTranslation('kube-ovn-plugin');

  // IPv4 地址或 CIDR 验证
  const validateIPv4 = (value: string): string | null => {
    if (!value) {
      return null;
    }
    // IPv4 地址: 192.168.1.1 (每个段 0-255)
    // IPv4 CIDR: 192.168.1.0/24 (掩码 0-32)
    const ipv4Regex =
      /^((25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])(\/([0-9]|[1-2][0-9]|3[0-2]))?$/;

    const match = ipv4Regex.exec(value);
    console.log('IPv4 validation:', value, 'match:', match);

    if (!match || match[0] !== value) {
      return t('Must be a valid IPv4 address or CIDR');
    }

    return null;
  };

  // 字段配置
  const fields: RowFieldConfig[] = [
    {
      key: 'ipVersion',
      type: 'hidden',
      defaultValue: 'ipv4',
    },
    {
      key: 'remoteType',
      type: 'hidden',
      defaultValue: 'address',
    },
    {
      key: 'priority',
      type: 'number',
      label: t('Priority'),
      gridXs: 1,
      defaultValue: 1,
      required: true,
      validation: (value: any) => {
        const num = Number(value);
        if (num < 0 || num > 100) {
          return t('Priority must be between 0 and 100');
        }
        return null;
      },
    },
    {
      key: 'protocol',
      type: 'select',
      label: t('Protocol'),
      gridXs: 1.3,
      defaultValue: 'all',
      required: true,
      options: ['all', 'icmp', 'tcp', 'udp'],
    },
    {
      key: 'remoteAddress',
      type: 'text',
      label: t('Remote Address'),
      gridXs: 4.5,
      required: true,
      placeholder: '10.16.0.13 or 10.16.0.0/24',
      validation: validateIPv4,
    },
    {
      key: 'portRangeMin',
      type: 'number',
      label: t('Port Min'),
      gridXs: 1.2,
      defaultValue: 0,
      dynamicDisabled: (row: RowRecord) => {
        // 只有 tcp 和 udp 时才允许设置端口
        return row.protocol !== 'tcp' && row.protocol !== 'udp';
      },
      dynamicHelperText: (row: RowRecord) => {
        if (row.protocol === 'all' || row.protocol === 'icmp') {
          return t('Not applicable for {{ protocol }}', { protocol: row.protocol });
        }
        return null;
      },
      validation: (value: any, row: RowRecord) => {
        // 非 tcp/udp 时不验证
        if (row.protocol !== 'tcp' && row.protocol !== 'udp') {
          return null;
        }
        const num = Number(value);
        if (num < 0 || num > 65535) {
          return t('Port must be between 0 and 65535');
        }
        return null;
      },
    },
    {
      key: 'portRangeMax',
      type: 'number',
      label: t('Port Max'),
      gridXs: 1.2,
      defaultValue: 0,
      dynamicDisabled: (row: RowRecord) => {
        // 只有 tcp 和 udp 时才允许设置端口
        return row.protocol !== 'tcp' && row.protocol !== 'udp';
      },
      dynamicHelperText: (row: RowRecord) => {
        if (row.protocol === 'all' || row.protocol === 'icmp') {
          return t('Not applicable for {{ protocol }}', { protocol: row.protocol });
        }
        return null;
      },
      validation: (value: any, row: RowRecord) => {
        // 非 tcp/udp 时不验证
        if (row.protocol !== 'tcp' && row.protocol !== 'udp') {
          return null;
        }
        const num = Number(value);
        if (num < 0 || num > 65535) {
          return t('Port must be between 0 and 65535');
        }
        // 检查 portRangeMin <= portRangeMax
        const min = Number(row.portRangeMin);
        if (num < min) {
          return t('Port max must be >= port min');
        }
        return null;
      },
    },
    {
      key: 'policy',
      type: 'select',
      label: t('Policy'),
      gridXs: 1.3,
      defaultValue: 'allow',
      required: true,
      options: ['allow', 'deny'],
    },
  ];

  // 行级验证
  const validateRow = (row: RowRecord): Record<string, string> => {
    const errors: Record<string, string> = {};

    // 跨字段验证：portRangeMin <= portRangeMax
    if (row.protocol === 'tcp' || row.protocol === 'udp') {
      const min = Number(row.portRangeMin);
      const max = Number(row.portRangeMax);
      if (min > max && !errors.portRangeMin && !errors.portRangeMax) {
        errors.portRangeMin = t('Port min must be <= port max');
      }
    }

    return errors;
  };

  return (
    <MultiRowFormEditor
      fields={fields}
      title={t('Add {{resName}}', { resName: resName })}
      description={t('Add {{resName}} to control network access.', { resName: resName })}
      buttonLabel={resName}
      buttonIcon="mdi:plus-circle"
      buttonDescription={t('Add {{resName}}', { resName: resName })}
      validateRow={validateRow}
      duplicateConfig={{
        enabled: true,
        fields: ['priority', 'protocol', 'remoteAddress', 'portRangeMin', 'portRangeMax', 'policy'],
      }}
      behavior={{
        minRows: 1,
        maxRows: 50,
        addButtonText: t('Add {{resName}}', { resName: resName }),
      }}
      onConfirm={data => {
        console.log('SG Rules:', data);
        afterConfirm(data);
      }}
    />
  );
}
