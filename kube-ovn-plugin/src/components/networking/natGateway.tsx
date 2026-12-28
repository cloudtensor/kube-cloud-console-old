import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import Loader from '@kinvolk/headlamp-plugin/lib/CommonComponents/Loader';
import React, { useMemo, useState } from 'react';
import { IGNORED_VALUE, VPC_LABEL } from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { getJsonPathValueStr } from '../../utils/jsonUtil';
import { resAge } from '../common/common';
import { CreateResourceButton, launchCreateResourceDialog } from '../common/CreateResourceDialog';
import { createValidationRules, InputFieldConfig } from '../common/Form';
import { DetailComponentProps } from '../common/Link/Link';
import ResourceListView from '../common/ResourceListView/ResourceListView';
import { DefaultHeaderAction } from '../common/ResourceListView/ResourceTable';
import { CRIListProvider, DataExtractor } from '../common/ResourceProvider';

export function NATRouteTableDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    ['forVpc', '.metadata.name', 'string', 'vpcs.kubeovn.io'],
    ['snatTable', '.metadata.name', 'local-link', SNATTableDisplayComponent, 'snat-'],
    ['dnatTable', '.metadata.name', 'local-link', DNATTableDisplayComponent, 'dnat-'],
  ];
  pushClos(tupleList, cols, t);
  const age = resAge(t);
  return [...cols, age];
}

export function NATTableDisplayComponent(t: any) {
  console.log('NATTableDisplayComponent running...');
  const title = 'NAT Table';
  return (
    <CRIListProvider crdName={'vpcs.kubeovn.io'} labelSelector={VPC_LABEL}>
      {items => {
        // 过滤 items， 选择有 spec.enableExternal 为 true 且 spec.extraExternalSubnets 不为空的 items
        const filteredItems =
          items?.filter(item => {
            const enableExternal = item.jsonData?.spec?.enableExternal === true;
            const hasExternalSubnets =
              item.jsonData?.spec?.extraExternalSubnets &&
              Array.isArray(item.jsonData.spec.extraExternalSubnets) &&
              item.jsonData.spec.extraExternalSubnets.length > 0;
            return enableExternal && hasExternalSubnets;
          }) || [];

        return (
          <ResourceListView
            title={t(title)}
            headerProps={{
              noNamespaceFilter: true,
            }}
            enableRowActions={false}
            enableRowSelection={false}
            data={filteredItems}
            columns={NATRouteTableDisplayCols(t)}
            id="cloud-nat-tables"
          />
        );
      }}
    </CRIListProvider>
  );
}

/*
kind: OvnSnatRule
apiVersion: kubeovn.io/v1
metadata:
  name: snat-for-subnet-in-vpc
spec:
  ovnEip: snat-for-subnet-in-vpc
  vpcSubnet: vpc1-subnet1 # eip 对应整个网段

  ipName: vpc-1-busybox02.vpc1 # eip 对应单个 pod ip

  vpc: vpc1
  v4IpCidr: 192.168.0.0/24 # 与 vpcSubnet 对等
*/

export function SNATTableDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    ['resID', '.metadata.name', 'string', ''],
    ['SNATSubnet', '.spec.vpcSubnet', 'string', ''],
    ['SNATVpc', '.spec.vpc', 'string', ''],
    ['SNATV4IpCidr', '.spec.v4IpCidr', 'string', ''],
  ];
  pushClos(tupleList, cols, t);
  const age = resAge(t);
  return [...cols, age];
}

export function SNATTableFields(t: any): InputFieldConfig[] {
  const validationRules = createValidationRules(t);
  const resFields: InputFieldConfig[] = [
    // 默认不可配置的字段
    /*
    '$.apiVersion': 'kubeovn.io/v1',
    '$.kind': 'OvnSnatRule',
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
      defaultValue: 'OvnSnatRule',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.metadata.name',
      label: t('Res ID'),
      required: true,
      multiline: true,
      disabled: true,
      defaultValuePrefix: 'snat-',
      validation: value => {
        const minLength = validationRules.minLength(10)(value);
        if (!minLength.isValid) {
          return minLength;
        }

        const maxLength = validationRules.maxLength(20)(value);
        if (!maxLength.isValid) {
          return maxLength;
        }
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
        if (!minLength.isValid) {
          return minLength;
        }

        const maxLength = validationRules.maxLength(20)(value);
        if (!maxLength.isValid) {
          return maxLength;
        }

        return { isValid: true };
      },
      helperText: '3-20个字符，只能包含字母、数字和中划线',
    },
    {
      id: '$.metadata.labels.vpcLRPEip',
      label: 'snat-lrp-eip',
      defaultValue: '',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.spec.ovnEip',
      label: 'snat-ovn-eip',
      defaultValue: '',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.spec.vpc',
      label: 'snat-vpc',
      required: false,
      defaultValue: '',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.spec.vpcSubnet',
      label: t('SNAT Subnet'),
      required: false,
      defaultValue: '',
      inputType: 'select',
      resKey: 'snat-subnets',
      mutuallyExclusiveWith: '$.spec.v4IpCidr',
    },
    {
      id: '$.spec.v4IpCidr',
      label: t('SNAT V4 CIDR'),
      required: false,
      defaultValue: '',
      inputType: 'text',
      mutuallyExclusiveWith: '$.spec.vpcSubnet',
      // 校验必须为v4网段，或者ip地址
      validation: value => {
        const minLength = validationRules.minLength(7)(value);
        if (!minLength.isValid) return minLength;
        return validationRules.ipv4Cidr(value as string) || validationRules.ipv4(value as string);
      },
    },
  ];
  return resFields;
}

export function SNATTableDisplayComponent(props: DetailComponentProps) {
  const { resource } = props;
  console.log('SNATTableDisplayComponent running...', resource);
  const title = 'SNAT Table';
  const { t, ready: tReady } = useTranslation('kube-ovn-plugin');
  const [resRecord, setResRecord] = useState<Record<string, Record<string, string>>>({});

  // vpc-2e0e496d-eipg-122c7e5e
  const vpcName = resource.metadata.name;
  const enableExternals = resource.jsonData?.spec?.extraExternalSubnets;
  const enableExternal =
    enableExternals && enableExternals.length > 0
      ? enableExternals.flat()[0]
      : 'no-enable-external';
  const vpcEipName = `${vpcName}-${enableExternal}`;
  const labelSelector = 'vpcLRPEip=' + vpcEipName;
  console.log('SNATTableDisplayComponent labelSelector :', labelSelector);

  // cloud-vpc-name
  const vpcLabelSelector = 'cloud-vpc-name=' + vpcName;

  console.log('SNATTableDisplayComponent vpcLabelSelector : ', vpcLabelSelector);

  const inputFields = useMemo(() => {
    // 深度copy inputFields
    const inputFieldsCopy = JSON.parse(JSON.stringify(SNATTableFields(t)));
    // 替代 id: '$.metadata.labels.vpcLRPEip', id: '$.spec.ovnEip', id: '$.spec.vpc', 的值
    inputFieldsCopy.forEach(field => {
      if (field.id === '$.metadata.labels.vpcLRPEip') {
        field.defaultValue = vpcEipName;
      }
      if (field.id === '$.spec.ovnEip') {
        field.defaultValue = vpcEipName;
      }
      if (field.id === '$.spec.vpc') {
        field.defaultValue = vpcName;
      }
    });
    return inputFieldsCopy;
  }, [t, tReady]);

  const onClickFn = React.useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t('SNAT Rule'),
      inputFields: inputFields,
      showPreview: true,
      resRecord: resRecord,
    });
  }, [title, resRecord, inputFields, t, tReady]);

  if (!tReady) {
    return <Loader title={'Loading custom resource definition'} />;
  }

  const mainComponent = (
    <CRIListProvider crdName={'ovn-snat-rules.kubeovn.io'} labelSelector={labelSelector}>
      {(items, CRClass) => (
        <ResourceListView
          title={t(title)}
          headerProps={{
            noNamespaceFilter: true,
            titleSideActions: [
              <CreateResourceButton
                resourceClass={CRClass}
                resourceName={t('SNAT Rule')}
                onClickFn={onClickFn}
              />,
            ],
          }}
          noRowDefaultActions
          actions={[{ id: DefaultHeaderAction.DELETE }]}
          data={items}
          columns={SNATTableDisplayCols(t)}
          id="cloud-snat-tables"
        />
      )}
    </CRIListProvider>
  );

  return (
    <CRIListProvider crdName={'subnets.kubeovn.io'} labelSelector={vpcLabelSelector}>
      {subnetItems => {
        console.log('SNATTableDisplayComponent subnetItems', subnetItems);
        return (
          <DataExtractor
            items={subnetItems || []}
            setResRecord={setResRecord}
            recordKey={'snat-subnets'}
            getKeyValue={item => [item.metadata.name, getJsonPathValueStr(item, '.spec.cidrBlock')]}
          >
            {mainComponent}
          </DataExtractor>
        );
      }}
    </CRIListProvider>
  );
}

/*
kind: OvnDnatRule
apiVersion: kubeovn.io/v1
metadata:
  name: eip-dnat
spec:
  ovnEip: eip-dnat
  ipName: vpc-1-busybox01.vpc1 # 注意这里是 pod ip crd 的名字，具有唯一性
  protocol: tcp
  internalPort: "22"
  externalPort: "22"

  # 给 ip
  vpc: vpc1
  v4Ip: 192.168.0.3

ovn-dnat-rules.kubeovn.io

OvnDnatRule
*/

export function DNATTableDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    ['resID', '.metadata.name', 'string', ''],
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['DNATProtocol', '.spec.protocol', 'string', ''],
    ['DNATInternalPort', '.spec.internalPort', 'string', ''],
    ['DNATexternalPort', '.spec.externalPort', 'string', ''],
    ['DNATVpc', '.spec.vpc', 'string', ''],
    ['DNATV4Ip', '.spec.v4Ip', 'string', ''],
  ];
  pushClos(tupleList, cols, t);
  const age = resAge(t);
  return [...cols, age];
}

export function DNATTableFields(t: any): InputFieldConfig[] {
  const validationRules = createValidationRules(t);
  const resFields: InputFieldConfig[] = [
    // 默认不可配置的字段
    /*
    '$.apiVersion': 'kubeovn.io/v1',
    '$.kind': 'OvnDnatRule',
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
      defaultValue: 'OvnDnatRule',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.metadata.name',
      label: t('Res ID'),
      required: true,
      multiline: true,
      disabled: true,
      defaultValuePrefix: 'dnat-',
      inputWidth: '40%',
      validation: value => {
        const minLength = validationRules.minLength(10)(value);
        if (!minLength.isValid) {
          return minLength;
        }

        const maxLength = validationRules.maxLength(20)(value);
        if (!maxLength.isValid) {
          return maxLength;
        }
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
        if (!minLength.isValid) {
          return minLength;
        }

        const maxLength = validationRules.maxLength(20)(value);
        if (!maxLength.isValid) {
          return maxLength;
        }

        return { isValid: true };
      },
      helperText: '3-20个字符，只能包含字母、数字和中划线',
    },
    {
      id: '$.metadata.labels.vpcLRPEip',
      label: 'dnat-lrp-eip',
      defaultValue: '',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.spec.ovnEip',
      label: 'dnat-ovn-eip',
      defaultValue: '',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.spec.vpc',
      label: 'dnat-vpc',
      required: false,
      defaultValue: '',
      disabled: true,
      hidden: true,
    },
    // 'dnat-protocol'
    {
      id: '$.spec.vpcSubnet.' + IGNORED_VALUE,
      label: t('DNAT Subnet'),
      required: false,
      defaultValue: '',
      inputType: 'select',
      resKey: 'dnat-subnets',
    },
    {
      id: '$.spec.v4Ip',
      label: t('DNAT V4 IP'),
      required: true,
      defaultValue: '',
      inputType: 'text',
      // 校验必须为v4网段，或者ip地址
      validation: value => {
        const minLength = validationRules.minLength(7)(value);
        if (!minLength.isValid) return minLength;
        return validationRules.ipv4(value as string);
      },
    },
    {
      id: '$.spec.protocol',
      label: t('DNAT protocol'),
      required: true,
      defaultValue: 'tcp',
      inputWidth: '40%',
      inputType: 'select',
      resKey: 'dnat-protocol',
    },
    {
      id: '$.spec.internalPort',
      label: t('DNAT internal port'),
      required: true,
      defaultValue: '',
      inputType: 'text',
      // 校验必须为v4网段，或者ip地址
      validation: value => {
        return validationRules.port(value as string);
      },
    },
    {
      id: '$.spec.externalPort',
      label: t('DNAT external port'),
      required: true,
      defaultValue: '',
      inputType: 'text',
      // 校验必须为v4网段，或者ip地址
      validation: value => {
        return validationRules.port(value as number);
      },
    },
  ];
  return resFields;
}

export function DNATTableDisplayComponent(props: DetailComponentProps) {
  const { resource } = props;
  console.log('DNATTableDisplayComponent running...', resource);
  const title = 'DNAT Table';
  const { t, ready: tReady } = useTranslation('kube-ovn-plugin');
  const [resRecord, setResRecord] = useState<Record<string, Record<string, string>>>({
    'dnat-protocol': { tcp: 'TCP', udp: 'UDP' },
  });

  // vpc-2e0e496d-eipg-122c7e5e
  const vpcName = resource.metadata.name;
  const enableExternals = resource.jsonData?.spec?.extraExternalSubnets;
  const enableExternal =
    enableExternals && enableExternals.length > 0
      ? enableExternals.flat()[0]
      : 'no-enable-external';
  const vpcEipName = `${vpcName}-${enableExternal}`;
  const labelSelector = 'vpcLRPEip=' + vpcEipName;
  console.log('DNATTableDisplayComponent labelSelector :', labelSelector);

  // cloud-vpc-name
  const vpcLabelSelector = 'cloud-vpc-name=' + vpcName;

  console.log('DNATTableDisplayComponent vpcLabelSelector : ', vpcLabelSelector);

  // 深度copy inputFields
  const inputFields = JSON.parse(JSON.stringify(DNATTableFields(t)));
  // 替代 id: '$.metadata.labels.vpcLRPEip', id: '$.spec.ovnEip', id: '$.spec.vpc', 的值
  inputFields.forEach(field => {
    if (field.id === '$.metadata.labels.vpcLRPEip') {
      field.defaultValue = vpcEipName;
    }
    if (field.id === '$.spec.ovnEip') {
      field.defaultValue = vpcEipName;
    }
    if (field.id === '$.spec.vpc') {
      field.defaultValue = vpcName;
    }
  });

  const onClickFn = React.useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t('DNAT Rule'),
      inputFields: inputFields,
      showPreview: true,
      resRecord: resRecord,
    });
  }, [title, resRecord, inputFields, t]);

  if (!tReady) {
    return <Loader title={'Loading custom resource definition'} />;
  }

  const mainComponent = (
    <CRIListProvider crdName={'ovn-dnat-rules.kubeovn.io'} labelSelector={labelSelector}>
      {(items, CRClass) => (
        <ResourceListView
          title={t(title)}
          headerProps={{
            noNamespaceFilter: true,
            titleSideActions: [
              <CreateResourceButton
                resourceClass={CRClass}
                resourceName={t('DNAT Rule')}
                onClickFn={onClickFn}
              />,
            ],
          }}
          noRowDefaultActions
          actions={[{ id: DefaultHeaderAction.DELETE }]}
          data={items}
          columns={DNATTableDisplayCols(t)}
          id="cloud-snat-tables"
        />
      )}
    </CRIListProvider>
  );

  return (
    <CRIListProvider crdName={'subnets.kubeovn.io'} labelSelector={vpcLabelSelector}>
      {subnetItems => {
        console.log('DNATTableDisplayComponent subnetItems', subnetItems);
        return (
          <DataExtractor
            items={subnetItems || []}
            setResRecord={setResRecord}
            recordKey={'dnat-subnets'}
            getKeyValue={item => [item.metadata.name, getJsonPathValueStr(item, '.spec.cidrBlock')]}
          >
            {mainComponent}
          </DataExtractor>
        );
      }}
    </CRIListProvider>
  );
}
