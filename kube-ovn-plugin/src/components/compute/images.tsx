import { ResourceListView } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { ResourceClasses } from '@kinvolk/headlamp-plugin/lib/k8s';
import { IMAG_NAMESPACE, SKIP_CONFIGMAP } from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { CreateResourceButton, launchCreateResourceDialog } from '../common/CreateResourceDialog';
import { createValidationRules, InputFieldConfig } from '../common/InputForm';
import { ConfigMapListProvider } from '../common/ResourceProvider';

export function InstanceImgCols(t: any) {
  const colList = [
    ['resID', '.metadata.name', 'string', 'ConfigMap'],
    ['resName', '.data.resName', 'string', ''],
    ['resDesc', '.data.resDesc', 'string', ''],
    ['cloudInstanceImg', '.data.image', 'string', ''],
  ];
  const clos: any[] = [];
  pushClos(colList, clos, t);
  return clos;
}

export function InstanceImgInputFields(t: any): InputFieldConfig[] {
  const validationRules = createValidationRules(t);
  const resFields: InputFieldConfig[] = [
    // 默认不可配置的字段
    /*
    apiVersion: v1
    kind: ConfigMap
    metadata:
      name: img-****
      namespace: cloud-instance-images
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
    {
      id: '$.metadata.namespace',
      label: 'namespace',
      defaultValue: 'cloud-instance-images',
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
      defaultValuePrefix: 'img-',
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
      id: '$.data.image',
      label: t('Images'),
      required: true,
      defaultValue: '',
      inputType: 'select',
      type: 'text',
      rows: 1,
      validation: value => {
        const minLength = validationRules.minLength(1)(value);
        if (!minLength.isValid) return minLength;

        const maxLength = validationRules.maxLength(500)(value);
        if (!maxLength.isValid) return maxLength;

        return { isValid: true };
      },
    },
  ];
  return resFields;
}

export function InstanceImagesList(t: any) {
  const colsToDisplay: any[] = [...InstanceImgCols(t), 'age'];
  const title = 'Images';

  const onClickFn = () =>
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: InstanceImgInputFields(t),
      showPreview: true,
    });

  return (
    <ConfigMapListProvider namespace={IMAG_NAMESPACE}>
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
          id="cloud-instance-images"
        />
      )}
    </ConfigMapListProvider>
  );
}
