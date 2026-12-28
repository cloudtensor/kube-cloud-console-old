import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import {
  BehaviorConfig,
  DuplicateConfig,
  MultiRowFormEditor,
  OutputConfig,
  RowFieldConfig,
} from '../common/MultiRowFormEditor';

/**
 * 使用通用多行表单编辑器的路由添加按钮示例
 */
export function AddRouteButtonNew(props: any) {
  const { afterConfirm, resName } = props;
  const { t } = useTranslation('kube-ovn-plugin');

  // CIDR 验证函数
  const isValidCidr = (cidr: string): boolean => {
    const cidrRegex =
      /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)(\/([0-9]|[1-2][0-9]|3[0-2]))$/;
    return cidrRegex.test(cidr);
  };

  // IP 验证函数
  const isValidIP = (ip: string): boolean => {
    const ipRegex =
      /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    return ipRegex.test(ip);
  };

  // 字段配置
  const fields: RowFieldConfig[] = [
    {
      key: 'policy',
      type: 'select',
      label: t('Route Policy'),
      gridXs: 3,
      options: ['policyDst', 'policySrc'],
      defaultValue: 'policyDst',
      required: true,
    },
    {
      key: 'cidr',
      type: 'text',
      label: t('Route CIDR'),
      gridXs: 3.5,
      placeholder: '192.168.1.0/24',
      required: true,
      validation: (value: string) => {
        if (!isValidCidr(value)) {
          return t('Invalid CIDR format (e.g., 192.168.1.0/24)');
        }
        return null;
      },
    },
    {
      key: 'nextHopIP',
      type: 'text',
      label: t('Route Next Hop IP'),
      gridXs: 3.5,
      placeholder: '192.168.1.1',
      required: true,
      validation: (value: string) => {
        if (!isValidIP(value)) {
          return t('Invalid IP format (e.g., 192.168.1.1)');
        }
        return null;
      },
    },
    // 示例：隐藏字段，组装数据时需要其值
    {
      key: 'hiddenField',
      type: 'hidden',
      defaultValue: 'fixedValue',
    },
  ];

  // 重复检测配置
  const duplicateConfig: DuplicateConfig = {
    enabled: true,
    fields: ['policy', 'cidr', 'nextHopIP'],
  };

  // 输出配置
  const outputConfig: OutputConfig = {
    transform: rows => {
      return rows.map(row => ({
        policy: row.policy,
        cidr: row.cidr,
        nextHopIP: row.nextHopIP,
        // hiddenField 不在输出中，因为设置了 type: 'hidden'
      }));
    },
    excludeFields: ['id'],
  };

  // 行为配置
  const behavior: BehaviorConfig = {
    minRows: 1,
    addButtonText: t('Add Route Rule'),
    confirmButtonText: t('Add'),
    cancelButtonText: t('Cancel'),
  };

  return (
    <MultiRowFormEditor
      fields={fields}
      duplicateConfig={duplicateConfig}
      outputConfig={outputConfig}
      behavior={behavior}
      title={t('Add Route Rule')}
      description={<>{t('Add Route Rule')}</>}
      buttonLabel={resName}
      buttonDescription={t('Add Route Rule')}
      buttonIcon="mdi:plus-circle"
      dialogSize="small"
      onConfirm={data => {
        console.log('Routes to add:', data);
        if (afterConfirm) {
          afterConfirm(data);
        }
      }}
    />
  );
}
