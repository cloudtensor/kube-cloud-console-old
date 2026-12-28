import { Icon } from '@iconify/react';
import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { CallbackActionOptions, clusterAction } from '@kinvolk/headlamp-plugin/lib';
import { Activity } from '@kinvolk/headlamp-plugin/lib';
import { ActionButton, ButtonStyle } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { ConfirmDialog } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import { getCluster } from '@kinvolk/headlamp-plugin/lib/Utils';
import { Box } from '@mui/material';
import React, { Fragment, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { INSTANCE_LABEL, SSH_KEY_LABEL } from '../../../constants';

// 对话框尺寸配置
export interface DialogSize {
  width?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | false;
  height?: string | number;
}

// 函数，根据 item 的 label 生成资源名称
function generateResourceName(item: KubeObject, t: any): string {
  let resKind = item.kind;

  if (item.kind === 'RouteRule') {
    return '';
  }

  const labels = item.metadata.labels;
  if (labels && labels['cloud.res.type']) {
    const resType = labels['cloud.res.type'];
    if (INSTANCE_LABEL.includes(resType)) {
      resKind = t('Cloud Instance');
    } else if (SSH_KEY_LABEL.includes(resType)) {
      resKind = t('SSH Keys');
    }
  }
  const resName = item.metadata?.annotations?.cloudResName;

  let ret = `${resKind}: ${item.metadata.name}`;
  ret = resName ? `${ret} (${resName})` : ret;
  return ret;
}

export interface DeleteMultipleButtonProps {
  items?: KubeObject[];
  options?: CallbackActionOptions;
  buttonStyle?: ButtonStyle;
  afterConfirm?: () => void;
  deleteFn?: (item: KubeObject, clusterName: string) => Promise<any>;
  getMessageFn?: () => Record<string, (items: KubeObject[], t: any) => string>;
  validateFunction?: (props: { items: KubeObject[]; checkResRecord?: Record<string, any> }) => {
    validItems: KubeObject[];
    invalidItems: Array<{ item: KubeObject; reason: string }>;
  };
  GetResRecord?: React.ComponentType<{ setCheckResRecord: any; children?: React.ReactNode }>;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | false | DialogSize;
  /** 批量删除函数，如果提供则优先使用，且不使用 clusterAction */
  batchDeleteFn?: (items: KubeObject[]) => void;
}

interface DeleteMultipleButtonDescriptionProps {
  items?: KubeObject[];
}

function DeleteMultipleButtonDescription(props: DeleteMultipleButtonDescriptionProps) {
  const { t } = useTranslation('kube-ovn-plugin');
  // const clusters = uniq(props.items?.map(it => it.cluster));
  // {clusters.length > 0 ? `(cluster: ${item.cluster})` : ''}

  const names = props.items?.map(item => generateResourceName(item, t)).filter(Boolean);
  const hasItems = names && names.length > 0;

  return (
    <p>
      {hasItems
        ? t('Are you sure you want to delete the following items?')
        : t('Are you sure you want to delete these items?')}
      {hasItems && (
        <ul>
          {names.map((name, index) => (
            <li key={props.items?.[index]?.metadata.uid}>{name}</li>
          ))}
        </ul>
      )}
    </p>
  );
}

/**
 * 删除多个资源的对话框组件
 */
export function DeleteMultipleDialog({
  items,
  options,
  onClose,
  afterConfirm,
  deleteFn,
  getMessageFn,
  validateFunction,
  GetResRecord,
  // maxWidth is kept for API compatibility but not used in ConfirmDialog
  // eslint-disable-next-line no-unused-vars
  maxWidth,
  batchDeleteFn,
}: {
  items: KubeObject[];
  options?: CallbackActionOptions;
  onClose: () => void;
  afterConfirm?: () => void;
  deleteFn?: (item: KubeObject, clusterName: string) => Promise<any>;
  getMessageFn?: () => Record<string, (items: KubeObject[], t: any) => string>;
  validateFunction?: (props: { items: KubeObject[]; checkResRecord?: Record<string, any> }) => {
    validItems: KubeObject[];
    invalidItems: Array<{ item: KubeObject; reason: string }>;
  };
  GetResRecord?: React.ComponentType<{ setCheckResRecord: any; children?: React.ReactNode }>;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | false | DialogSize;
  batchDeleteFn?: (items: KubeObject[]) => void;
}) {
  const { t } = useTranslation('kube-ovn-plugin');
  const location = useLocation();
  const [checkResRecord, setCheckResRecord] = useState<Record<string, Record<string, any>>>({});
  const [validationResult, setValidationResult] = useState<{
    validItems: KubeObject[];
    invalidItems: Array<{ item: KubeObject; reason: string }>;
  }>({ validItems: items, invalidItems: [] });

  const MessageFnRecord = getMessageFn ? getMessageFn() : {};
  // eslint-disable-next-line no-unused-vars
  const defaultDeleteFn = async (item: KubeObject, _clusterName: string) => item.delete();

  // Wrapper 组件用于 GetResRecord
  const Wrapper = GetResRecord ? GetResRecord : Fragment;

  // 对话框打开时调用验证函数
  useEffect(() => {
    if (validateFunction) {
      const result = validateFunction({ items, checkResRecord });
      setValidationResult(result);
    }
  }, [validateFunction, items, checkResRecord]);

  // 删除函数
  const deleteFunc = React.useCallback(
    async (itemsToDelete: KubeObject[]) => {
      if (!itemsToDelete || itemsToDelete.length === 0) {
        return;
      }
      const itemsLength = itemsToDelete.length;

      // 如果有批量删除函数，优先使用，不使用 clusterAction
      if (batchDeleteFn) {
        batchDeleteFn(itemsToDelete);
        return;
      }

      const cluster = getCluster() || '';

      const messageFn = MessageFnRecord;

      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      void clusterAction(
        async () => {
          await Promise.all(
            itemsToDelete.map(item => {
              const fn = deleteFn || defaultDeleteFn;
              return fn(item, cluster);
            })
          );
        },
        {
          startMessage: messageFn?.startMessage
            ? messageFn.startMessage(itemsToDelete, t)
            : t('Deleting {{ itemsLength }} items…', { itemsLength }),
          cancelledMessage: messageFn?.cancelledMessage
            ? messageFn.cancelledMessage(itemsToDelete, t)
            : t('Cancelled deletion of {{ itemsLength }} items.', { itemsLength }),
          successMessage: messageFn?.successMessage
            ? messageFn.successMessage(itemsToDelete, t)
            : t('Deleted {{ itemsLength }} items.', { itemsLength }),
          errorMessage: messageFn?.errorMessage
            ? messageFn.errorMessage(itemsToDelete, t)
            : t('Error deleting {{ itemsLength }} items.', { itemsLength }),
          cancelUrl: location.pathname,
          startUrl: location.pathname,
          errorUrl: location.pathname,
          ...options,
        }
      );
    },
    [options, deleteFn, MessageFnRecord, t, location.pathname, batchDeleteFn]
  );

  const handleConfirm = () => {
    deleteFunc(validationResult.validItems);
    if (afterConfirm) {
      afterConfirm();
    }
    onClose();
  };

  const title = MessageFnRecord?.title ? MessageFnRecord.title(items, t) : t('Delete items');

  const confirmLabel = MessageFnRecord?.confirmLabel
    ? MessageFnRecord.confirmLabel(items, t)
    : t('Delete');

  const description = MessageFnRecord?.description ? (
    MessageFnRecord.description(items, t)
  ) : (
    <DeleteMultipleButtonDescription items={items} />
  );

  // 如果有验证错误，显示错误信息对话框
  if (validationResult.invalidItems.length > 0) {
    const MAX_DISPLAY_ITEMS = 10;
    const invalidItemNames = validationResult.invalidItems.map(
      ({ item, reason }) => (item.metadata.name || item.metadata.uid) + ': ' + reason
    );

    let displayItems = invalidItemNames;
    if (invalidItemNames.length > MAX_DISPLAY_ITEMS) {
      displayItems = invalidItemNames.slice(0, MAX_DISPLAY_ITEMS);
      displayItems.push(
        t('... and {{count}} more items', {
          count: invalidItemNames.length - MAX_DISPLAY_ITEMS,
        })
      );
    }

    const invalidItemIds = displayItems.join('\n');

    return (
      <Wrapper setCheckResRecord={setCheckResRecord}>
        <ConfirmDialog
          open
          title={title}
          handleClose={onClose}
          onConfirm={onClose}
          confirmLabel={t('Close')}
          hideCancelButton
          PaperProps={{
            sx: {
              minWidth: '400px',
              minHeight: '300px',
            },
          }}
          description={
            <Box sx={{ color: 'error.main', fontWeight: 'bold', py: 1 }}>
              {t('The following resources cannot be deleted:')}
              <Box
                component="pre"
                sx={{
                  whiteSpace: 'pre-wrap',
                  marginTop: 1,
                  fontFamily: 'monospace',
                }}
              >
                {invalidItemIds}
              </Box>
            </Box>
          }
        />
      </Wrapper>
    );
  }

  // 正常删除对话框
  return (
    <Wrapper setCheckResRecord={setCheckResRecord}>
      <ConfirmDialog
        open
        title={title}
        description={description}
        handleClose={onClose}
        onConfirm={handleConfirm}
        confirmLabel={confirmLabel}
      />
    </Wrapper>
  );
}

/**
 * 删除多个资源的按钮组件
 */
export default function DeleteMultipleButton(props: DeleteMultipleButtonProps) {
  const {
    items,
    options,
    afterConfirm,
    buttonStyle,
    deleteFn,
    getMessageFn,
    validateFunction,
    GetResRecord,
    maxWidth,
    batchDeleteFn,
  } = props;
  const { t } = useTranslation('kube-ovn-plugin');

  if (!items || items.length === 0) {
    return null;
  }

  return (
    <ActionButton
      description={t('Delete items')}
      buttonStyle={buttonStyle}
      onClick={() => {
        const id = `delete-multiple-dialog-${Date.now()}`;
        Activity.launch({
          id,
          title: 'Delete Items',
          location: 'full',
          icon: <Icon icon="mdi:delete" />,
          content: (
            <DeleteMultipleDialog
              items={items}
              options={options}
              onClose={() => Activity.close(id)}
              afterConfirm={afterConfirm}
              deleteFn={deleteFn}
              getMessageFn={getMessageFn}
              validateFunction={validateFunction}
              GetResRecord={GetResRecord}
              maxWidth={maxWidth}
              batchDeleteFn={batchDeleteFn}
            />
          ),
        });
      }}
      icon="mdi:delete"
    />
  );
}
