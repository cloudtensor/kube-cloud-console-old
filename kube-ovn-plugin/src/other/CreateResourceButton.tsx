import { Icon } from '@iconify/react';
import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { Activity } from '@kinvolk/headlamp-plugin/lib';
import ActionButton from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import { AuthVisible } from '@kinvolk/headlamp-plugin/lib/CommonComponents/Resource/';
import { useSelectedClusters } from '@kinvolk/headlamp-plugin/lib/k8s';
import { KubeObjectClass } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import React from 'react';
import EditorDialog from '../cloudEditorDialog';
import { InputFieldConfig } from '../inputeJson';

// resourceObj?: KubeObject<any>
export interface CreateResourceButtonProps {
  resourceClass: KubeObjectClass;
  resourceName?: string;
  resInputFields?: InputFieldConfig[];
  onClickFn: () => void;

  resRecord?: Record<string, Record<string, string>>;
  needAuth?: boolean;
}

export function CreateResourceButton(props: CreateResourceButtonProps) {
  const { resourceClass, resourceName, resInputFields, resRecord, needAuth } = props;
  const { t } = useTranslation('kube-ovn-plugin');
  const [errorMessage, setErrorMessage] = React.useState('');
  const clusters = useSelectedClusters();

  const baseObject = resourceClass.getBaseObject();
  let activityId = 'create-resource-' + resourceClass.apiName;
  const name = resourceName ?? baseObject.kind;

  if (activityId === 'create-resource-pods') {
    activityId = 'create-resource-cloud-instance';
  }

  console.log('CreateResourceButton activityId: ', activityId);

  const buttenComponent = (
    <ActionButton
      color="primary"
      description={`${t('Create')} ${name}`}
      icon={'mdi:plus-circle'}
      onClick={() => {
        Activity.launch({
          id: activityId,
          title: `${t('Create')} ${name}`,
          location: 'full',
          cluster: clusters[0],
          icon: <Icon icon="mdi:plus-circle" />,
          content: (
            <EditorDialog
              noDialog
              item={baseObject}
              open
              setOpen={() => {}}
              onClose={() => Activity.close(activityId)}
              saveLabel={t('Apply')}
              errorMessage={errorMessage}
              onEditorChanged={() => setErrorMessage('')}
              title={t('Create')}
              aria-label={t('Create')}
              resInputFields={resInputFields}
              resRecord={resRecord}
            />
          ),
        });
      }}
    />
  );

  return needAuth ? (
    <AuthVisible item={resourceClass} authVerb="create">
      {buttenComponent}
    </AuthVisible>
  ) : (
    buttenComponent
  );
}
