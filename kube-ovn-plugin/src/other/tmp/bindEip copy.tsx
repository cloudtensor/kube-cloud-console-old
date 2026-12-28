import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { clusterAction } from '@kinvolk/headlamp-plugin/lib';
import { ConfirmDialog } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import ActionButton, {
  ButtonStyle,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import Grid from '@mui/material/Grid';
import React, { useCallback, useMemo, useState } from 'react';
import { IGNORED_VALUE } from '../../constants';
import { getJsonPathValue, getJsonPathValueStr } from '../../utils/jsonUtil';
import { CreateResourceButton } from '../common/CreateResourceButton';
import { launchCreateResourceDialog } from '../common/CreateResourceDialog';
import { InputFieldConfig } from '../common/InputForm copy';
import { DataExtractor, DataExtractor2 } from '../common/Provider';
import { RowAction } from '../common/ResourceListView/ResourceTable';
import { CRIListProvider, CRIProvider } from '../common/ResourceProvider';

export const defaultActions: RowAction[] = [
  {
    id: 'BindEIP',
    action: ({ item, closeMenu }) => (
      <BindEipButton item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
  {
    id: 'UnBindEIP',
    action: ({ item, closeMenu }) => (
      <UnBindEipButton item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
  {
    id: 'DeleteBindEIP',
    action: ({ item, closeMenu }) => (
      <DeleteEipButton item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
];

export function BindEipInputFields(t: any): InputFieldConfig[] {
  const resFields: InputFieldConfig[] = [
    // 默认不可配置的字段
    /*
    '$.apiVersion': 'kubeovn.io/v1',
    '$.kind': 'OvnFip',
    spec:
      ovnEip: eip-static
      ipName: vpc-1-busybox01.vpc1  # 注意这里是 ip crd 的名字，具有唯一性
      vpc: vpc1             # 与 ipName 对等
      v4Ip: 192.168.0.2     # 与 ipName 对等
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
      defaultValue: 'OvnFip',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.spec.vpc',
      label: t('VPC Network'),
      required: true,
      defaultValue: '',
      inputType: 'select',
      resKey: 'vpcs',
      type: 'text',
    },
    {
      id: '$.subnet.' + IGNORED_VALUE,
      label: t('Private Network'),
      required: true,
      defaultValue: '',
      inputType: 'select',
      resKey: 'subnets',
      type: 'text',
      byDepends: 'selected-subnet',
    },
    // {
    //   id: '$.spec.v4Ip',
    //   label: 'bind-eip-v4Ip',
    //   required: true,
    //   defaultValue: '',
    //   inputType: 'select',
    //   resKey: 'selected-subnet',
    //   type: 'text',
    //   dependsOn: '$.subnet.' + IGNORED_VALUE,
    // },
    {
      id: '$.spec.ipName',
      label: t('Cloud Servers'),
      required: true,
      defaultValue: '',
      inputType: 'select',
      resKey: 'selected-subnet',
      type: 'text',
      dependsOn: '$.subnet.' + IGNORED_VALUE,
      getMenuItemContent: (k, v) => {
        // 将k按照.分割, 排除最后一个值，如果只有一个值则不排除
        const parts = k.split('.');
        return (parts.length > 1 ? parts.slice(0, -1).join('.') : k) + ' (' + v + ')';
      },
    },
  ];
  return resFields;
}

function EipPrivateIPProvider({ vpcItems, setResRecord, children }) {
  // use*** 获取vpcItems中的subnets
  const subnetNames = useMemo(() => {
    const ret = [];
    vpcItems.map(item => {
      const subnets = getJsonPathValue(item, '.status.subnets');
      // 将list
      if (subnets && subnets.length > 0) {
        ret.push(...subnets.flat());
      }
    });
    console.log('EipPrivateIPProvider subnetNames :', ret);
    return ret;
  }, [vpcItems]);

  React.useEffect(() => {
    // subnetNames 展开
    // const subnetNamesFlat = subnetNames.flat();
    setResRecord(prev => ({
      ...prev,
      ['subnets']: Object.fromEntries(subnetNames.map(name => [name, name])),
    }));
  }, [subnetNames]);

  // 用 subnetNames 构建 labelSelector
  const labelSelector = useMemo(() => {
    return `ovn.kubernetes.io/subnet in (${subnetNames.join(',')})`;
  }, [subnetNames]);

  return (
    <CRIListProvider crdName={'ips.kubeovn.io'} labelSelector={labelSelector}>
      {vpcItems => (
        <DataExtractor2
          items={vpcItems || []}
          setResRecord={setResRecord}
          recordKey={item => getJsonPathValueStr(item, '.spec.subnet')}
          getKeyValue={item => [item.metadata.name, getJsonPathValueStr(item, '.spec.ipAddress')]}
        >
          {children}
        </DataExtractor2>
      )}
    </CRIListProvider>
  );
}

// BindEipButtonProps
export interface BindEipButtonProps {
  item?: KubeObject;
  afterConfirm?: () => void;
  buttonStyle?: ButtonStyle;
}

export function BindEipButton(props: BindEipButtonProps) {
  const { item, afterConfirm, buttonStyle } = props;
  const { t } = useTranslation('kube-ovn-plugin');
  const title = 'Bind EIP';
  const [resRecord, setResRecord] = useState<Record<string, Record<string, string>>>({});

  const eipName = getJsonPathValueStr(item, '.metadata.name');
  // externalSubnet
  const eipExternalSubnet = getJsonPathValueStr(item, '.spec.externalSubnet');

  const listS: InputFieldConfig[] = [
    {
      id: '$.metadata.name',
      label: 'ovnName',
      defaultValue: eipName,
      disabled: true,
      hidden: true,
    },
    {
      id: '$.spec.ovnEip',
      label: 'ovnEip',
      defaultValue: eipName,
      disabled: true,
      hidden: true,
    },
  ];

  const onClickFn = useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: [...BindEipInputFields(t), ...listS],
      showPreview: true,
      resRecord: resRecord,
      afterConfirm: afterConfirm,
    });
  }, [resRecord]);

  const vpcLabelSelector = useMemo(() => {
    return `extraExternalSubnet=${eipExternalSubnet}`;
  }, [eipExternalSubnet]);

  console.log('BindEipButton :', resRecord);

  //if (!item || (item.jsonData.spec.vpc && item.jsonData.spec.v4Ip)) return null;
  if (!item) return null;
  return (
    <CRIListProvider crdName={'vpcs.kubeovn.io'} labelSelector={vpcLabelSelector}>
      {vpcItems => (
        <DataExtractor
          items={vpcItems || []}
          setResRecord={setResRecord}
          recordKey={'vpcs'}
          getKeyValue={item => [item.metadata.name, getJsonPathValueStr(item, '.spec.cidrBlock')]}
        >
          <EipPrivateIPProvider vpcItems={vpcItems} setResRecord={setResRecord}>
            <CreateResourceButton
              resourceClass={null}
              resourceName={t(title)}
              description={t(title)}
              onClickFn={onClickFn}
              buttonStyle={buttonStyle}
              icon={'mdi:link-variant'}
            />
          </EipPrivateIPProvider>
        </DataExtractor>
      )}
    </CRIListProvider>
    // <CreateResourceButton resourceCla={CRClass} resourceName={t(title)} onClickFn={onClickFn} />
  );
}

interface UnBindEipButtonProps {
  item?: KubeObject;
  buttonStyle?: ButtonStyle;
  afterConfirm?: () => void;
}

export function UnBindEipButtonOLD(props: UnBindEipButtonProps) {
  const { item, buttonStyle, afterConfirm } = props;
  const [openAlert, setOpenAlert] = React.useState(false);
  const { t } = useTranslation('kube-ovn-plugin');

  // 从 CRIProvider 获取的 data 对象
  const [data, setData] = React.useState<any>(null);

  const unBindFunc = React.useCallback(() => {
    console.log('UnBindEipButton deleteFunc called with data:', data);
    if (!data) {
      return;
    }

    const callback = data!.delete;
    const itemName = data!.metadata.name;

    callback &&
      clusterAction(callback.bind(data), {
        startMessage: t('Unbinding EIP {{ itemName }}…', { itemName }),
        cancelledMessage: t('Cancelled unbinding of {{ itemName }}.', { itemName }),
        successMessage: t('Unbound EIP {{ itemName }}.', { itemName }),
        errorMessage: t('Error unbinding EIP {{ itemName }}.', { itemName }),
        startUrl: item!.getListLink(),
        errorUrl: item!.getListLink(),
      });
  }, [data, item]);

  // if (!item || !(item.jsonData.spec.vpc && item.jsonData.spec.v4Ip)) {
  if (!item) {
    return null;
  }

  const mainComponent = () => (
    <>
      <ActionButton
        description={t('Unbind EIP')}
        buttonStyle={buttonStyle}
        onClick={() => {
          setOpenAlert(true);
        }}
        icon="mdi:link-variant-off"
      />
      <ConfirmDialog
        open={openAlert}
        title={t('Unbind EIP')}
        description={
          <Grid container direction="column">
            <Grid item>
              {t('Are you sure you want to unbind EIP {{ itemName }}?', {
                itemName: item.metadata.name,
              })}
            </Grid>
          </Grid>
        }
        handleClose={() => setOpenAlert(false)}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Unbind')}
        onConfirm={() => {
          unBindFunc();
          if (afterConfirm) {
            afterConfirm();
          }
        }}
      />
    </>
  );

  // item.jsonData.spec.vpc && item.jsonData.spec.v4Ip
  if (item.jsonData.spec.vpc && item.jsonData.spec.bindV4Ip) {
    console.log('UnBindEipButton item :', item);
    return (
      <CRIProvider crdName={'ovn-fips.kubeovn.io'} criName={item.metadata.name}>
        {fetchedData => {
          // 更新 data 状态
          if (fetchedData) {
            console.log('UnBindEipButton fetchedData :', fetchedData);
            setData(fetchedData);
          }
          return mainComponent();
        }}
      </CRIProvider>
    );
  }

  console.log('UnBindEipButton item 002:', item);

  return mainComponent();
}

export function UnBindEipButton(props: UnBindEipButtonProps) {
  const { item, buttonStyle, afterConfirm } = props;
  const [openAlert, setOpenAlert] = React.useState(false);
  const { t } = useTranslation('kube-ovn-plugin');

  const unBindFunc = React.useCallback(() => {
    console.log('UnBindEipButton deleteFunc called with data:', item);
    if (!item) {
      return;
    }

    const callback = item!.delete;
    const itemName = item!.metadata.name;

    callback &&
      clusterAction(callback.bind(item), {
        callbackArgs: [false, 'unBind'],
        startMessage: t('Unbinding EIP {{ itemName }}…', { itemName }),
        cancelledMessage: t('Cancelled unbinding of {{ itemName }}.', { itemName }),
        successMessage: t('Unbound EIP {{ itemName }}.', { itemName }),
        errorMessage: t('Error unbinding EIP {{ itemName }}.', { itemName }),
        startUrl: item!.getListLink(),
        errorUrl: item!.getListLink(),
      });
  }, [item]);

  if (!item) {
    return null;
  }

  const mainComponent = () => (
    <>
      <ActionButton
        description={t('Unbind EIP')}
        buttonStyle={buttonStyle}
        onClick={() => {
          setOpenAlert(true);
        }}
        icon="mdi:link-variant-off"
      />
      <ConfirmDialog
        open={openAlert}
        title={t('Unbind EIP')}
        description={
          <Grid container direction="column">
            <Grid item>
              {t('Are you sure you want to unbind EIP {{ itemName }}?', {
                itemName: item.metadata.name,
              })}
            </Grid>
          </Grid>
        }
        handleClose={() => setOpenAlert(false)}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Unbind')}
        onConfirm={() => {
          unBindFunc();
          if (afterConfirm) {
            afterConfirm();
          }
        }}
      />
    </>
  );

  return mainComponent();
}

interface DeleteEipButtonProps {
  item?: KubeObject;
  buttonStyle?: ButtonStyle;
  afterConfirm?: () => void;
}

export function DeleteEipButtonOLD(props: DeleteEipButtonProps) {
  const { item, buttonStyle, afterConfirm } = props;
  const [openAlert, setOpenAlert] = React.useState(false);
  const { t } = useTranslation('kube-ovn-plugin');

  // 从 CRIProvider 获取的 data 对象
  const [data, setData] = React.useState<any>(null);

  const deleteBindFunc = React.useCallback(() => {
    console.log('DeleteEipButton deleteFunc called with data:', data);
    if (!data) {
      return;
    }

    const callback = data!.delete;
    const itemName = data!.metadata.name;

    callback &&
      clusterAction(callback.bind(data), {
        startMessage: t('Deleting EIP {{ itemName }}…', { itemName }),
        cancelledMessage: t('Cancelled deleting of {{ itemName }}.', { itemName }),
        successMessage: t('Deleted EIP {{ itemName }}.', { itemName }),
        errorMessage: t('Error deleting EIP {{ itemName }}.', { itemName }),
        startUrl: item!.getListLink(),
        errorUrl: item!.getListLink(),
      });
  }, [data, item]);

  // if (!item || !(item.jsonData.spec.vpc && item.jsonData.spec.v4Ip)) {
  if (!item) {
    return null;
  }

  const mainComponent = () => (
    <>
      <ActionButton
        description={t('Delete EIP')}
        buttonStyle={buttonStyle}
        onClick={() => {
          setOpenAlert(true);
        }}
        icon="mdi:delete-variant"
      />
      <ConfirmDialog
        open={openAlert}
        title={t('Delete EIP')}
        description={
          <Grid container direction="column">
            <Grid item>
              {t('Are you sure you want to delete EIP {{ itemName }}?', {
                itemName: item.metadata.name,
              })}
            </Grid>
          </Grid>
        }
        handleClose={() => setOpenAlert(false)}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Delete')}
        onConfirm={() => {
          deleteBindFunc();
          if (afterConfirm) {
            afterConfirm();
          }
        }}
      />
    </>
  );

  return (
    <CRIProvider crdName={'ovn-eips.kubeovn.io'} criName={item.metadata.name}>
      {fetchedData => {
        // 更新 data 状态
        if (fetchedData) {
          setData(fetchedData);
        }
        return mainComponent();
      }}
    </CRIProvider>
  );
}

export function DeleteEipButton(props: DeleteEipButtonProps) {
  const { item, buttonStyle, afterConfirm } = props;
  const [openAlert, setOpenAlert] = React.useState(false);
  const { t } = useTranslation('kube-ovn-plugin');

  const deleteEipFunc = React.useCallback(() => {
    console.log('DeleteEipButton deleteFunc called with data:', item);
    if (!item) {
      return;
    }

    const callback = item!.delete;
    const itemName = item!.metadata.name;

    callback &&
      clusterAction(callback.bind(item), {
        startMessage: t('Deleting EIP {{ itemName }}…', { itemName }),
        cancelledMessage: t('Cancelled deleting of {{ itemName }}.', { itemName }),
        successMessage: t('Deleted EIP {{ itemName }}.', { itemName }),
        errorMessage: t('Error deleting EIP {{ itemName }}.', { itemName }),
        startUrl: item!.getListLink(),
        errorUrl: item!.getListLink(),
      });
  }, [item]);

  // if (!item || !(item.jsonData.spec.vpc && item.jsonData.spec.v4Ip)) {
  if (!item) {
    return null;
  }

  const mainComponent = () => (
    <>
      <ActionButton
        description={t('Delete EIP')}
        buttonStyle={buttonStyle}
        onClick={() => {
          setOpenAlert(true);
        }}
        icon="mdi:delete-variant"
      />
      <ConfirmDialog
        open={openAlert}
        title={t('Delete EIP')}
        description={
          <Grid container direction="column">
            <Grid item>
              {t('Are you sure you want to delete EIP {{ itemName }}?', {
                itemName: item.metadata.name,
              })}
            </Grid>
          </Grid>
        }
        handleClose={() => setOpenAlert(false)}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Delete')}
        onConfirm={() => {
          deleteEipFunc();
          if (afterConfirm) {
            afterConfirm();
          }
        }}
      />
    </>
  );

  return mainComponent();
}
