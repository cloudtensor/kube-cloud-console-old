import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import React, { useCallback, useState } from 'react';
import { SECURITY_GROUP_LABEL } from '../../constants';
import {
  getEgressRules,
  getIngressRules,
  newRules,
  sgEgressRulesPath,
  sgIngressRulesPath,
} from '../../resources/sgRule';
import { pushClos } from '../../utils/displayClos';
import { resAge } from '../common/common';
import { CreateResourceButton, launchCreateResourceDialog } from '../common/CreateResourceDialog';
import { createValidationRules, InputFieldConfig } from '../common/InputForm';
import { ItemsDialog } from '../common/ItemsDialog';
import { DetailComponentProps } from '../common/Link/Link';
import ResourceListView from '../common/ResourceListView/ResourceListView';
import { CRIListProvider, CRIProvider } from '../common/ResourceProvider';
import { AddSGRuleButton } from './AddSGRuleButton';

/*
apiVersion: kubeovn.io/v1
kind: SecurityGroup
metadata:
  name: sg-example
spec:
  allowSameGroupTraffic: true
  egressRules:
  ingressRules:

security-groups.kubeovn.io
*/

export function sgDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    ['resID', '.metadata.name', 'string', 'security-groups.kubeovn.io'],
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
    ['allowSameGroupTraffic', '.spec.allowSameGroupTraffic', 'string', ''],
    ['sgIngressRules', '.metadata.name', 'local-link', SGIngressRulesDisplayComponent, 'ingress-'],
    ['sgEgressRules', '.metadata.name', 'local-link', SGEgressRulesDisplayComponent, 'egress-'],
  ];
  pushClos(tupleList, cols, t);

  const age = resAge(t);
  return [...cols, age];
}

export function sgInputFields(t: any): InputFieldConfig[] {
  const validationRules = createValidationRules(t);
  // 分割 SECURITY_GROUP_LABEL 为 key: value 的格式
  const idx = SECURITY_GROUP_LABEL.indexOf('=');
  const key = SECURITY_GROUP_LABEL.substring(0, idx);
  const value = SECURITY_GROUP_LABEL.substring(idx + 1);
  const label_key = '$.metadata.labels.[' + key + ']';
  const resFields: InputFieldConfig[] = [
    // 默认不可配置的字段
    /*
    '$.apiVersion': 'kubeovn.io/v1',
    '$.kind': 'SecurityGroup',
    */
    {
      id: '$.apiVersion',
      label: 'apiVersion',
      defaultValue: 'kubeovn.io/v1',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.kind',
      label: 'kind',
      defaultValue: 'SecurityGroup',
      disabled: true,
      hidden: true,
    },
    {
      id: label_key,
      label: 'vpc-labels',
      defaultValue: value,
      disabled: true,
      hidden: true,
    },
    // name
    {
      id: '$.metadata.name',
      label: t('Res ID'),
      required: true,
      multiline: true,
      disabled: true,
      defaultValue: '',
      defaultValuePrefix: 'sg-',
      validation: value => {
        const minLength = validationRules.minLength(10)(value);
        if (!minLength.isValid) return minLength;

        const maxLength = validationRules.maxLength(20)(value);
        if (!maxLength.isValid) return maxLength;

        return {
          isValid: /^[a-zA-Z0-9-]+$/.test(value as string),
          message: '只能包含字母、数字和中划线',
        };
      },
      helperText: '10-20个字符，只能包含字母、数字和中划线',
    },
    {
      id: '$.metadata.annotations.cloudResName',
      label: t('Res Name'),
      required: true,
      defaultValue: '',
      multiline: true,
      validation: value => {
        const minLength = validationRules.minLength(3)(value);
        if (!minLength.isValid) return minLength;

        const maxLength = validationRules.maxLength(20)(value);
        if (!maxLength.isValid) return maxLength;

        return { isValid: true };
      },
      helperText: '3-20个字符，只能包含字母、数字和中划线',
    },
    {
      id: '$.metadata.annotations.cloudResDesc',
      label: t('Res Description'),
      required: false,
      defaultValue: '',
      type: 'text',
      multiline: true,
      rows: 3,
      validation: value => {
        if ((value as string).trim().length === 0) return { isValid: true };
        const maxLength = validationRules.maxLength(500)(value);
        if (!maxLength.isValid) return maxLength;
        return { isValid: true };
      },
    },
    {
      id: '$.spec.allowSameGroupTraffic',
      label: t('Allow Same Group Traffic'),
      required: true,
      defaultValue: 'true',
      inputType: 'select',
      resKey: 'allowSameGroupTraffic',
      type: 'boolean',
    },
  ];
  return resFields;
}

export function sgDisplayComponent(t: any) {
  const title = 'Security Groups';
  const [resRecord, setResRecord] = useState<Record<string, Record<string, string>>>({
    allowSameGroupTraffic: { true: t('TRUE'), false: t('FALSE') },
  });

  const onClickFn = useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: sgInputFields(t),
      showPreview: true,
      resRecord: resRecord,
    });
  }, [t, title, resRecord]);

  return (
    <CRIListProvider crdName={'security-groups.kubeovn.io'} labelSelector={SECURITY_GROUP_LABEL}>
      {(items, CRClass) => (
        <ResourceListView
          title={t(title)}
          headerProps={{
            noNamespaceFilter: true,
            titleSideActions: [
              <CreateResourceButton
                resourceClass={CRClass}
                resourceName={t(title)}
                onClickFn={onClickFn}
              />,
            ],
          }}
          data={items}
          columns={sgDisplayCols(t)}
        />
      )}
    </CRIListProvider>
  );
}

/*
- ipVersion: ipv4
    policy: allow
    priority: 1
    protocol: all
    remoteAddress: 10.16.0.13 # 10.16.0.0/16 配置网段
    remoteType: address
*/
export function sgRuleDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    ['sgPriority', '.spec.priority', 'string', ''],
    ['sgProtocol', '.spec.protocol', 'string', ''],
    ['sgAddress', '.spec.remoteAddress', 'string', ''],
    ['sgPolicy', '.spec.policy', 'string', ''],
    ['sgPortRangeMin', '.spec.portRangeMin', 'string', ''],
    ['sgPortRangeMax', '.spec.portRangeMax', 'string', ''],
    ['sgStatus', '.spec.status', 'string', ''],
  ];
  pushClos(tupleList, cols, t);
  return cols;
}

export function SGIngressRulesDisplayComponent(props: DetailComponentProps) {
  const { name } = props;
  const realName = name;
  const { t } = useTranslation('kube-ovn-plugin');

  console.log('routeTableDetailDisplayComponent running...', props, realName);
  return (
    <CRIProvider crdName={'security-groups.kubeovn.io'} criName={realName}>
      {item => {
        console.log('routeTableDetailDisplayComponent item: ', item);
        return (
          <ItemsDialog
            noDialog
            item={item}
            open
            saveLabel={t('Apply')}
            title={t('Create')}
            aria-label={t('Create')}
            getTableListData={getIngressRules}
            onSave={sgIngressRulesPath}
            newTableItems={newRules}
            itemsColumns={sgRuleDisplayCols(t)}
            addButton={AddSGRuleButton}
            resName={t('SG Ingress Rules')}
          />
        );
      }}
    </CRIProvider>
  );
}

export function SGEgressRulesDisplayComponent(props: DetailComponentProps) {
  const { name } = props;
  const realName = name;
  const { t } = useTranslation('kube-ovn-plugin');

  console.log('routeTableDetailDisplayComponent running...', props, realName);
  return (
    <CRIProvider crdName={'security-groups.kubeovn.io'} criName={realName}>
      {item => {
        console.log('routeTableDetailDisplayComponent item: ', item);
        return (
          <ItemsDialog
            noDialog
            item={item}
            open
            saveLabel={t('Apply')}
            title={t('Create')}
            aria-label={t('Create')}
            getTableListData={getEgressRules}
            onSave={sgEgressRulesPath}
            newTableItems={newRules}
            itemsColumns={sgRuleDisplayCols(t)}
            addButton={AddSGRuleButton}
            resName={t('SG Egress Rules')}
          />
        );
      }}
    </CRIProvider>
  );
}
