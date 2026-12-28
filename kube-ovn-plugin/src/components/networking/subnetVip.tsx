import React, { useCallback, useMemo } from 'react';
import {
  IGNORED_VALUE,
  SUBANET_VPC_LABEL_KEY,
  SUBNET_RES_LABEL_KEY,
  VIP_LABEL,
  VPC_LABEL,
  VPC_RES_LABEL_KEY,
} from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { getJsonPathValueStr } from '../../utils/jsonUtil';
import { resAge } from '../common/common';
import { CreateResourceButton, launchCreateResourceDialog } from '../common/CreateResourceDialog';
import { createValidationRules, InputFieldConfig } from '../common/Form';
import ResourceListView from '../common/ResourceListView/ResourceListView';
import { CRIListProvider, DataExtractor } from '../common/ResourceProvider';

/*
vips.kubeovn.io
kind: Vip


Subnet string `json:"subnet"`
V4ip string `json:"v4ip"`
MacAddress string `json:"macAddress"`
*/

export function subnetVipDisplayCols(t: any, noIDs?: string[], addClos?: []) {
  // const cols: ResourceTableColumn<KubeObject<KubeCRD>>[] = [];
  const cols = [];
  let tupleList = [
    ['resID', '.metadata.name', 'string', ''],
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
    ['Vip Subnet', '.spec.subnet', 'string', ''],
    ['Vip V4ip', '.spec.v4ip', 'string', ''],
    ['Vip MacAddress', '.spec.macAddress', 'string', ''],
  ];
  if (noIDs && noIDs.length > 0) {
    tupleList = tupleList.filter(item => !noIDs.includes(item[0]));
  }
  if (addClos && addClos.length > 0) {
    tupleList = tupleList.concat(addClos);
  }
  pushClos(tupleList, cols, t);
  const age = resAge(t);
  return [...cols, age];
}

export function subnetVipInputFields(t: any): InputFieldConfig[] {
  const VPCDataProvider: React.FC<{
    setResRecord: (data: Record<string, any>) => void;
    children?: React.ReactNode;
  }> = ({ setResRecord, children }) => {
    return (
      <CRIListProvider crdName="vpcs.kubeovn.io" labelSelector={VPC_LABEL} noLoader>
        {vpcs => {
          console.log('FetchDataProvider vpcs : ', vpcs);
          return (
            <DataExtractor
              items={vpcs || []}
              setResRecord={setResRecord}
              recordKey="vpcs"
              getKeyValue={item => [
                item.metadata.name,
                getJsonPathValueStr(item, '.metadata.annotations.cloudResName') +
                ' | ' +
                getJsonPathValueStr(item, '.metadata.annotations.cloudVpcNetworkCidrs'),
              ]}
            >
              {children}
            </DataExtractor>
          );
        }}
      </CRIListProvider>
    );
  };

  const SubnetDataProvider: React.FC<{
    setResRecord: (data: Record<string, any>) => void;
    dependValue?: string;
    children?: React.ReactNode;
  }> = ({ setResRecord, dependValue, children }) => {
    const labelSelector = SUBANET_VPC_LABEL_KEY + '=' + dependValue;
    console.log('FetchDataProvider SubnetDataProvider : ', labelSelector);
    return (
      <CRIListProvider crdName="subnets.kubeovn.io" labelSelector={labelSelector} noLoader>
        {subnets => (
          <DataExtractor
            items={subnets || []}
            setResRecord={setResRecord}
            recordKey={dependValue}
            getKeyValue={item => [
              item.metadata.name,
              getJsonPathValueStr(item, '.metadata.annotations.cloudResName') +
              ' | ' +
              getJsonPathValueStr(item, '.spec.cidrBlock'),
            ]}
          >
            {children}
          </DataExtractor>
        )}
      </CRIListProvider>
    );
  };

  const validationRules = createValidationRules(t);
  const idx = VIP_LABEL.indexOf('=');
  const key = VIP_LABEL.substring(0, idx);
  const value = VIP_LABEL.substring(idx + 1);
  const label_key = '$.metadata.labels.[' + key + ']';
  const resFields: InputFieldConfig[] = [
    // 默认不可配置的字段
    /*
    '$.apiVersion': 'kubeovn.io/v1',
    '$.kind': 'Vpc',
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
      defaultValue: 'Vip',
      disabled: true,
      hidden: true,
    },
    {
      id: label_key,
      label: 'vip-label',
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
      defaultValuePrefix: 'vip-',
      validation: value => {
        const minLength = validationRules.minLength(10)(value);
        if (!minLength.isValid) return minLength;

        const maxLength = validationRules.maxLength(20)(value);
        if (!maxLength.isValid) return maxLength;
        const valueString = value as string;
        return {
          isValid: /^[a-zA-Z0-9-]+$/.test(valueString),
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
      id: '$.spec.vpc.' + IGNORED_VALUE,
      label: t('VPC Network'),
      required: true,
      defaultValue: '',
      inputType: 'selectFetch',
      FetchDataProvider: VPCDataProvider,
      resKey: 'vpcs',
      type: 'text',
      withValues: {
        ['$.metadata.labels.[' + VPC_RES_LABEL_KEY + ']']: '$thisValue',
      },
    },
    {
      id: '$.spec.subnet',
      label: t('Private Network'),
      required: true,
      defaultValue: '',
      inputType: 'selectFetch',
      FetchDataProvider: SubnetDataProvider,
      resKey: 'subnets',
      type: 'text',
      dependsOn: '$.spec.vpc.' + IGNORED_VALUE,
      withValues: {
        ['$.metadata.labels.[' + SUBNET_RES_LABEL_KEY + ']']: '$thisValue',
      },
    },
  ];
  return resFields;
}

export function SubnetVipDisplayComponent(props: { t: any, subnetName?: string }) {
  const { t, subnetName } = props;
  const title = 'Subnet VIP';

  const columns = useMemo(() => {
    return subnetVipDisplayCols(t);
  }, [t]);

  const onClickFn = useCallback(() => {
    let inputFields = subnetVipInputFields(t);

    if (subnetName) {
      inputFields = inputFields.filter(field =>
        field.id !== '$.spec.vpc.' + IGNORED_VALUE &&
        field.id !== '$.spec.subnet'
      );

      const subnetField: InputFieldConfig = {
        id: '$.spec.subnet',
        label: t('Private Network'),
        required: true,
        defaultValue: subnetName,
        disabled: true,
        type: 'text',
      };

      inputFields.unshift(subnetField);
    }

    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: inputFields,
      showPreview: false,
    });
  }, [t, title, subnetName]);

  let labelSelectorStr = VIP_LABEL
  if (subnetName && subnetName !== '') {
    labelSelectorStr += `,ovn.kubernetes.io/subnet=${subnetName}`
  }

  return (
    <CRIListProvider crdName={'vips.kubeovn.io'} labelSelector={labelSelectorStr}>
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
          columns={columns}
          id="cloud-vpc-subnets"
        />
      )}
    </CRIListProvider>
  );
}
