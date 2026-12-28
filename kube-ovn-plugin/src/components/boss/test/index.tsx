import React, { useCallback } from 'react';
import { pushClos } from '../../../utils/displayClos';
import { resAge } from '../../common/common';
import {
  CreateResourceButton,
  launchCreateResourceDialog,
} from '../../common/CreateResourceDialog';
import { createValidationRules, InputFieldConfig } from '../../common/Form';
import ResourceListView from '../../common/ResourceListView/ResourceListView';
import { CRIListProvider } from '../../common/ResourceProvider';

export function TestDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    ['resID', '.metadata.name', 'string', ''],
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
    ['envoyGW', '.spec.parentRefs[0].name', 'string', ''],
    ['sectionName', '.spec.parentRefs[0].sectionName', 'string', ''],
  ];
  pushClos(tupleList, cols, t);

  const age = resAge(t);
  return [...cols, age];
}

export function TestDisplayComponent(t: any) {
  return TestCreateComponentB(t);
}

// 仅仅显示kube obj list 数据
export function TestDisplayComponentA(t: any) {
  const title = 'For Test';

  return (
    <CRIListProvider crdName={'httproutes.gateway.networking.k8s.io'}>
      {items => (
        <ResourceListView
          title={t(title)}
          headerProps={{
            noNamespaceFilter: true,
          }}
          data={items}
          columns={TestDisplayCols(t)}
          noRowDefaultActions // 不显示默认的行操作按钮
          enableRowActions={false} // 不显示行操作按钮
          enableRowSelection={false} // 不显示行选择框
        />
      )}
    </CRIListProvider>
  );
}

export function testInputFields(t: any): InputFieldConfig[] {
  const validationRules = createValidationRules(t);
  const resFields: InputFieldConfig[] = [
    {
      id: '$.metadata.name',
      label: t('Res ID'),
      required: true,
      multiline: true,
      disabled: true,
      defaultValuePrefix: 'vpc-',
      inputWidth: '40%',
      validation: value => {
        const minLength = validationRules.minLength(10)(value);
        if (!minLength.isValid) return minLength;

        const maxLength = validationRules.maxLength(20)(value);
        if (!maxLength.isValid) return maxLength;

        return {
          isValid: /^[a-zA-Z0-9-]+$/.test(value as string),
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
  ];
  return resFields;
}

function testInputPostProcessor(jsonData: Record<string, any>): Record<string, any> {
  jsonData['apiVersion'] = 'gateway.networking.k8s.io/v1';
  jsonData['kind'] = 'HTTPRoute';
  return jsonData;
}

// 增加创建资源按钮
export function TestCreateComponentB(t: any) {
  const title = 'For Test';

  const onClickFn = useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: testInputFields(t),
      postProcessor: testInputPostProcessor,
      showPreview: true,
      maxWidth: 'md',
    });
  }, [t, title]);

  return (
    <CRIListProvider crdName={'httproutes.gateway.networking.k8s.io'}>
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
          columns={TestDisplayCols(t)}
          noRowDefaultActions // 不显示默认的行操作按钮
          enableRowActions={false} // 不显示行操作按钮
          enableRowSelection={false} // 不显示行选择框
        />
      )}
    </CRIListProvider>
  );
}

// 显示
