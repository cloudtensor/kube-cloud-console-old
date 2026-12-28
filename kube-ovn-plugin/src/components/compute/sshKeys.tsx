import { ResourceListView } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { ResourceClasses } from '@kinvolk/headlamp-plugin/lib/k8s';
import { pushClos } from '../../utils/displayClos';
import { CreateResourceButton, launchCreateResourceDialog } from '../common/CreateResourceDialog';
import { createValidationRules, InputFieldConfig } from '../common/InputForm';
import { ConfigMapListProvider } from '../common/ResourceProvider';

const SKIP_CONFIGMAP = ['kube-root-ca.crt'];
const SSH_KEY_NAMESPACE = 'default';
const SSH_KEY_LABEL = 'cloud.res.type=ssh-key';

export function SSHKeyCols(t: any) {
  const colList = [
    ['resID', '.metadata.name', 'string', 'ConfigMap'],
    ['resName', '.data.resName', 'string', ''],
    ['resDesc', '.data.resDesc', 'string', ''],
    // ['SSHKeyPub', '.data.ssh-pub', 'string', ''],
  ];
  const clos: any[] = [];
  pushClos(colList, clos, t);
  return clos;
}

export function SSHKeyInputFields(t: any): InputFieldConfig[] {
  const validationRules = createValidationRules(t);
  const resFields: InputFieldConfig[] = [
    // 默认不可配置的字段
    /*
    apiVersion: v1
    kind: ConfigMap
    metadata:
      name: img-****
      namespace: cloud-ssh-keys
    */
    {
      id: '$.apiVersion',
      label: 'apiVersion',
      defaultValue: 'v1',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.kind',
      label: 'kind',
      defaultValue: 'ConfigMap',
      disabled: true,
      hidden: true,
    },
    // 'cloud-ssh-keys'
    {
      id: '$.metadata.namespace',
      label: 'namespace',
      defaultValue: 'default',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.metadata.labels.[cloud.res.type]',
      label: 'label-res-type',
      defaultValue: 'ssh-key',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.metadata.name',
      label: t('Res ID'),
      required: true,
      multiline: true,
      disabled: true,
      defaultValue: '',
      defaultValuePrefix: 'kp-',
      validation: value => {
        const minLength = validationRules.minLength(10)(value);
        if (!minLength.isValid) return minLength;

        const maxLength = validationRules.maxLength(20)(value);
        if (!maxLength.isValid) return maxLength;

        return { isValid: /^[a-zA-Z0-9-]+$/.test(value), message: '只能包含字母、数字和中划线' };
      },
      helperText: '10-20个字符，只能包含字母、数字和中划线',
    },
    {
      id: '$.data.resName',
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
      id: '$.data.resDesc',
      label: t('Res Description'),
      required: false,
      defaultValue: '',
      type: 'text',
      multiline: true,
      rows: 3,
      validation: value => {
        if (value.trim().length === 0) return { isValid: true };
        const maxLength = validationRules.maxLength(500)(value);
        if (!maxLength.isValid) return maxLength;
        return { isValid: true };
      },
    },
    {
      id: '$.data.ssh-pub',
      label: t('SSH Keys'),
      required: false,
      defaultValue: '',
      type: 'text',
      multiline: true,
      rows: 10,
      validation: value => {
        if (value.trim().length === 0) return { isValid: true };
        const maxLength = validationRules.maxLength(8000)(value);
        if (!maxLength.isValid) return maxLength;
        return { isValid: true };
      },
    },
  ];
  return resFields;
}

export function SSHKeyList(t: any) {
  const colsToDisplay: any[] = [...SSHKeyCols(t), 'age'];
  const title = 'SSH Keys';

  const onClickFn = () =>
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: SSHKeyInputFields(t),
      showPreview: true,
    });

  return (
    <ConfigMapListProvider namespace={SSH_KEY_NAMESPACE} labelSelector={SSH_KEY_LABEL}>
      {confMapItems => (
        <ResourceListView
          title={t(title)}
          headerProps={{
            noNamespaceFilter: true,
            titleSideActions: [
              <CreateResourceButton
                resourceClass={ResourceClasses.ConfigMap}
                resourceName={t(title)}
                onClickFn={onClickFn}
              />,
            ],
          }}
          data={
            confMapItems
              ? confMapItems.filter(item => !SKIP_CONFIGMAP.includes(item.metadata.name))
              : []
          }
          columns={colsToDisplay}
          id="cloud-ssh-keys"
        />
      )}
    </ConfigMapListProvider>
  );
}
