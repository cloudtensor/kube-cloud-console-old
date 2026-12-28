import { Icon } from '@iconify/react';
import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { Activity } from '@kinvolk/headlamp-plugin/lib';
import ActionButton, {
  ButtonStyle,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import { AuthVisible } from '@kinvolk/headlamp-plugin/lib/CommonComponents/Resource/';
import { useSelectedClusters } from '@kinvolk/headlamp-plugin/lib/k8s';
import { KubeObjectClass } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import React from 'react';
import EditorDialog from '../EditorDialog';
import { InputFieldConfig } from './InputForm';

// resourceObj?: KubeObject<any>
export interface CreateResourceButtonProps {
  resourceName: string;
  resourceClass?: KubeObjectClass;
  onClickFn: () => void;
  needAuth?: boolean;
  buttonStyle?: ButtonStyle;
  icon?: string;
  description?: string;
}

export function CreateResourceButton(props: CreateResourceButtonProps) {
  const { resourceClass, resourceName, needAuth, onClickFn, icon, buttonStyle, description } =
    props;
  const { t } = useTranslation('kube-ovn-plugin');

  const buttenComponent = (
    <ActionButton
      color="primary"
      description={description || `${t('Create')} ${resourceName}`}
      icon={icon || 'mdi:plus-circle'}
      onClick={onClickFn}
      {...(buttonStyle ? { buttonStyle } : {})}
    />
  );

  return needAuth && resourceClass ? (
    <AuthVisible item={resourceClass} authVerb="create">
      {buttenComponent}
    </AuthVisible>
  ) : (
    buttenComponent
  );
}

// 为 launchEditorDialog 定义参数 interface
export interface ActivityEditorDialogProps {
  resourceName: string;
  resourceClass: KubeObjectClass;
  resInputFields?: InputFieldConfig[];
  resRecord?: Record<string, Record<string, string>>;
  resID?: string;
}

export function launchEditorDialog(props: ActivityEditorDialogProps) {
  const { t } = useTranslation('kube-ovn-plugin');
  const { resourceName, resourceClass, resInputFields, resRecord, resID } = props;
  const baseObject = resourceClass.getBaseObject();
  const clusters = useSelectedClusters();
  const [errorMessage, setErrorMessage] = React.useState('');
  const activityId = 'create-resource-' + resID || resourceClass.apiName;

  Activity.launch({
    id: activityId,
    title: `${t('Create')} ${resourceName}`,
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
}
