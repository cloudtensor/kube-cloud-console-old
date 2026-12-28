import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { CallbackActionOptions, clusterAction } from '@kinvolk/headlamp-plugin/lib';
import { ActionButton, ButtonStyle } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { ConfirmDialog } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
// import Pod from '@kinvolk/headlamp-plugin/lib/k8s/pod';
import _ from 'lodash';
import React from 'react';
import { useLocation } from 'react-router-dom';
import { INSTANCE_LABEL, SSH_KEY_LABEL } from '../../../constants';

// 函数，根据 item 的 label 生成资源名称
function generateResourceName(item: KubeObject, t: any): string {
  let resKind = item.kind;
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

interface DeleteMultipleButtonProps {
  items?: KubeObject[];
  options?: CallbackActionOptions;
  buttonStyle?: ButtonStyle;
  afterConfirm?: () => void;
}

interface DeleteMultipleButtonDescriptionProps {
  items?: KubeObject[];
}

function DeleteMultipleButtonDescription(props: DeleteMultipleButtonDescriptionProps) {
  const { t } = useTranslation('kube-ovn-plugin');
  // const clusters = uniq(props.items?.map(it => it.cluster));
  // {clusters.length > 0 ? `(cluster: ${item.cluster})` : ''}
  return (
    <p>
      {t('Are you sure you want to delete the following items?')}
      <ul>
        {props.items?.map(item => (
          <li key={item.metadata.uid}>{generateResourceName(item, t)}</li>
        ))}
      </ul>
    </p>
  );
}

export default function DeleteMultipleButton(props: DeleteMultipleButtonProps) {
  const { items, options, afterConfirm, buttonStyle } = props;
  const [openAlert, setOpenAlert] = React.useState(false);
  const { t } = useTranslation('kube-ovn-plugin');
  const location = useLocation();

  const deleteFunc = React.useCallback(
    (items: KubeObject[]) => {
      if (!items || items.length === 0) {
        return;
      }
      const clonedItems = _.cloneDeep(items);
      const itemsLength = clonedItems.length;

      clusterAction(
        async () => {
          await Promise.all(
            items.map(item => {
              // if (item.kind === 'Pod') {
              //   const pod = item as Pod;
              //   return pod.evict();
              // }
              return item.delete();
            })
          );
        },
        {
          startMessage: t('Deleting {{ itemsLength }} items…', { itemsLength }),
          cancelledMessage: t('Cancelled deletion of {{ itemsLength }} items.', { itemsLength }),
          successMessage: t('Deleted {{ itemsLength }} items.', { itemsLength }),
          errorMessage: t('Error deleting {{ itemsLength }} items.', { itemsLength }),
          cancelUrl: location.pathname,
          startUrl: location.pathname,
          errorUrl: location.pathname,
          ...options,
        }
      );
    },
    [options]
  );

  if (!items || items.length === 0) {
    return null;
  }

  return (
    <>
      <ActionButton
        description={t('Delete items')}
        buttonStyle={buttonStyle}
        onClick={() => {
          setOpenAlert(true);
        }}
        icon="mdi:delete"
      />
      <ConfirmDialog
        open={openAlert}
        title={t('Delete items')}
        description={<DeleteMultipleButtonDescription items={items} />}
        handleClose={() => setOpenAlert(false)}
        onConfirm={() => {
          deleteFunc(items);
          if (afterConfirm) {
            afterConfirm();
          }
        }}
      />
    </>
  );
}
