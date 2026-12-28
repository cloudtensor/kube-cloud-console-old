/*
 * Copyright 2025 The Kubernetes Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { Icon } from '@iconify/react';
import { Activity, useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { useSelectedClusters } from '@kinvolk/headlamp-plugin/lib/k8s';
import React from 'react';
import { EditorDialog2 } from '../cloudEditorDialog';
import { InputFieldConfig } from '../inputeJson';
import { getRoutes, newRoutes, vpcRoutesPath } from '../resources/staticRoute';

// resourceObj?: KubeObject<any>
// export interface ActivityEditorDialogProps {
//   resourceClass: KubeObjectClass;
//   resourceName?: string;
//   resInputFields?: InputFieldConfig[];
//   resRecord?: Record<string, Record<string, string>>;
// }

export interface ActivityEditorDialogProps {
  item: any;
  resourceName?: string;
  resInputFields?: InputFieldConfig[];
  resRecord?: Record<string, Record<string, string>>;
}

export function ActivityEditorDialogOld(props: ActivityEditorDialogProps) {
  const { item, resourceName, resInputFields, resRecord } = props;
  const { t } = useTranslation('kube-ovn-plugin');
  const [errorMessage, setErrorMessage] = React.useState('');
  const clusters = useSelectedClusters();

  // const baseObject = resourceClass.getBaseObject();
  // let activityId = 'create-resource-' + resourceClass.apiName;
  // const name = resourceName ?? baseObject.kind;

  // if (activityId === 'create-resource-pods') {
  //   activityId = 'create-resource-cloud-instance';
  // }

  const activityId = 'create-resource-' + 'route-table-001';

  console.log('CreateResourceButton activityId: ', activityId);

  return Activity.launch({
    id: activityId,
    title: `${t('Create')} ${resourceName}`,
    location: 'full',
    cluster: clusters[0],
    icon: <Icon icon="mdi:plus-circle" />,
    content: (
      <EditorDialog2
        noDialog
        item={item}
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
        getTableListData={getRoutes}
        onSave={vpcRoutesPath}
        newTableItems={newRoutes}
      />
    ),
  });
}

export function ActivityEditorDialog(props: ActivityEditorDialogProps) {
  const { item, resInputFields, resRecord } = props;
  const { t } = useTranslation('kube-ovn-plugin');
  const [errorMessage, setErrorMessage] = React.useState('');

  // const baseObject = resourceClass.getBaseObject();
  // let activityId = 'create-resource-' + resourceClass.apiName;
  // const name = resourceName ?? baseObject.kind;

  // if (activityId === 'create-resource-pods') {
  //   activityId = 'create-resource-cloud-instance';
  // }

  const activityId = 'create-resource-' + 'route-table-001';

  console.log('CreateResourceButton activityId: ', activityId);

  return (
    <EditorDialog2
      noDialog
      item={item}
      open
      setOpen={() => {}}
      onClose={() => {}} //Activity.close(activityId)}
      saveLabel={t('Apply')}
      errorMessage={errorMessage}
      onEditorChanged={() => setErrorMessage('')}
      title={t('Create')}
      aria-label={t('Create')}
      resInputFields={resInputFields}
      resRecord={resRecord}
      getTableListData={getRoutes}
      onSave={vpcRoutesPath}
      newTableItems={newRoutes}
    />
  );
}
