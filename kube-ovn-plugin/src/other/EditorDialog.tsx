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

// import '../../../i18n/config';
import { clusterAction } from '@kinvolk/headlamp-plugin/lib';
import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { apply } from '@kinvolk/headlamp-plugin/lib/ApiProxy';
import { Dialog, DialogProps } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { ResourceListView } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import Loader from '@kinvolk/headlamp-plugin/lib/CommonComponents/Loader';
import Tabs from '@kinvolk/headlamp-plugin/lib/CommonComponents/Tabs';
import { KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import { getCluster } from '@kinvolk/headlamp-plugin/lib/Utils';
import { useId } from '@kinvolk/headlamp-plugin/lib/Utils';
import Editor from '@monaco-editor/react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import Typography from '@mui/material/Typography';
import * as yaml from 'js-yaml';
import _ from 'lodash';
import React from 'react';
// import { AddButton } from './components/AddRouteButton';
import { AddButton } from './components/AddRouteButtonNew';
import JsonInputForm from './inputeJson';
import { InputFieldConfig } from './inputeJson';
import { routeTableDetailDisplayCols } from './resources/ovnVpc';
// import { KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/Utils';
// import SimpleEditor from '@kinvolk/headlamp-plugin/lib/CommonComponents/Resource/SimpleEditor';
//import DocsViewer from '@kinvolk/headlamp-plugin/lib/CommonComponents/Resource/DocsViewer';
// import UploadDialog from '@kinvolk/headlamp-plugin/lib/CommonComponents/Resource/UploadDialog';
// <JsonInputForm fields={vpcFields} />

/*
import {
  EventStatus,
  HeadlampEventType,
  useEventCallback,
} from '../../../redux/headlampEventSlice';
import { AppDispatch } from '../../../redux/stores/store';
import { useCurrentAppTheme } from '../../App/themeSlice';
import { useLocalStorageState } from '../../globalSearch/useLocalStorageState';
*/

// import { Dialog, DialogProps } from '../Dialog';
// import Loader from '../Loader';
// import Tabs from '../Tabs';
// import DocsViewer from './DocsViewer';
// import SimpleEditor from './SimpleEditor';
// import { UploadDialog } from './UploadDialog';

type KubeObjectIsh = Partial<KubeObjectInterface>;

export interface EditorDialogProps extends DialogProps {
  /** The object(s) to edit, or null to make the dialog be in "loading mode". Pass it an empty object if no contents are to be shown when the dialog is first open. */
  item: KubeObjectIsh | object | object[] | string | null;
  /** Called when the dialog is closed. */
  onClose: () => void;
  /** Called by a component for when the user clicks the save button. When set to "default", internal save logic is applied. */
  onSave?: ((...args: any[]) => void) | 'default' | null;
  /** Called when the editor's contents change. */
  onEditorChanged?: ((newValue: string) => void) | null;
  /** The function to open the dialog. */
  setOpen?: (open: boolean) => void;
  allowToHideManagedFields?: boolean;
  /** The label to use for the save button. */
  saveLabel?: string;
  /** The error message to display. */
  errorMessage?: string;
  /** The dialog title. */
  title?: string;
  /** Extra optional actions. */
  actions?: React.ReactNode[];
  /** Don't render the editor in the dialog */
  noDialog?: boolean;
  resInputFields?: InputFieldConfig[];
  resRecord?: Record<string, Record<string, string>>;
  getTableListData?: ((item: any, changeDataFn: any) => any[]) | null;
  newTableItems?: (...arg: any[]) => void;
}

export default function EditorDialog(props: EditorDialogProps) {
  const {
    item,
    onClose,
    onSave = 'default',
    onEditorChanged,
    setOpen,
    saveLabel,
    errorMessage,
    allowToHideManagedFields,
    title,
    resInputFields,
    resRecord,
    actions = [],
    ...other
  } = props;
  const editorOptions = {
    selectOnLineNumbers: true,
    readOnly: isReadOnly(),
    automaticLayout: true,
  };
  console.log('EditorDialog item: ', item);
  const { t } = useTranslation('kube-ovn-plugin');
  // item 资源的 yaml 模板，需要转成 string
  const initialCode = typeof item === 'string' ? item : yaml.dump(item || {});
  const originalCodeRef = React.useRef({ code: initialCode, format: item ? 'yaml' : '' });
  const [code, setCode] = React.useState(originalCodeRef.current);
  const codeRef = React.useRef(code);

  const lastCodeCheckHandler = React.useRef(0);
  const previousVersionRef = React.useRef(
    isKubeObjectIsh(item) ? item?.metadata?.resourceVersion || '' : ''
  );
  const [error, setError] = React.useState('');
  const [docSpecs, setDocSpecs] = React.useState<
    KubeObjectInterface | KubeObjectInterface[] | null
  >([]);

  // input form 的状态，是否被修改过
  const [inputSubmitBool, setInputSubmitBool] = React.useState(false);
  const inputCanSubmit = (canSubmit: boolean) => {
    setInputSubmitBool(canSubmit);
  };

  // ken TODO
  /*
  // 创建资源事件派发器，类似消息队列？
  const dispatchCreateEvent = useEventCallback(HeadlampEventType.CREATE_RESOURCE);
  const dispatch: AppDispatch = useDispatch();
  */
  // const dispatch = useDispatch();

  function isKubeObjectIsh(item: any): item is KubeObjectIsh {
    return item && typeof item === 'object' && !Array.isArray(item) && 'metadata' in item;
  }

  // Update the code when the item changes, but only if the code hasn't been touched.
  React.useEffect(() => {
    const clonedItem = _.cloneDeep(item);
    if (!item || Object.keys(item || {}).length === 0) {
      const defaultCode = '# Enter your YAML or JSON here';
      originalCodeRef.current = { code: defaultCode, format: 'yaml' };
      setCode({ code: defaultCode, format: 'yaml' });
      return;
    }

    // if (allowToHideManagedFields && hideManagedFields) {
    //   if (isKubeObjectIsh(clonedItem) && clonedItem.metadata) {
    //     delete clonedItem.metadata.managedFields;
    //   }
    // }

    // 如果需要的话隐藏一些字段
    // Determine the format (YAML or JSON) and serialize to string
    const format = looksLikeJson(originalCodeRef.current.code) ? 'json' : 'yaml';
    const itemCode = format === 'json' ? JSON.stringify(clonedItem) : yaml.dump(clonedItem);

    // Update the code if the item representation has changed
    if (itemCode !== originalCodeRef.current.code) {
      originalCodeRef.current = { code: itemCode, format };
      setCode({ code: itemCode, format });
    }
    // 版本相关的
    // Additional handling for Kubernetes objects
    if (isKubeObjectIsh(item) && item.metadata) {
      const resourceVersionsDiffer =
        (previousVersionRef.current || '') !== (item.metadata!.resourceVersion || '');
      // Only change if the code hasn't been touched.
      // We use the codeRef in this effect instead of the code, because we need to access the current
      // state of the code but we don't want to trigger a re-render when we set the code here.
      if (resourceVersionsDiffer || codeRef.current.code === originalCodeRef.current.code) {
        // Prevent updating to the same code, which would lead to an infinite loop.
        if (codeRef.current.code !== itemCode) {
          setCode({ code: itemCode, format: originalCodeRef.current.format });
        }

        if (resourceVersionsDiffer && !!item.metadata!.resourceVersion) {
          previousVersionRef.current = item.metadata!.resourceVersion;
        }
      }
    }
  }, [item]);

  React.useEffect(() => {
    codeRef.current = code;
  }, [code]);

  function isReadOnly() {
    return onSave === null;
  }

  function looksLikeJson(code: string) {
    const trimmedCode = code.trimLeft();
    const firstChar = !!trimmedCode ? trimmedCode[0] : '';
    if (['{', '['].includes(firstChar)) {
      return true;
    }
    return false;
  }

  function onChange(value: string | undefined): void {
    // Clear any ongoing attempts to check the code.
    window.clearTimeout(lastCodeCheckHandler.current);

    // Only check the code for errors after the user has stopped typing for a moment.
    lastCodeCheckHandler.current = window.setTimeout(() => {
      const { error: err, format } = getObjectsFromCode({
        code: value || '',
        format: originalCodeRef.current.format,
      });
      if (code.format !== format) {
        setCode(currentCode => ({ code: currentCode.code || '', format }));
      }

      if (error !== (err?.message || '')) {
        setError(err?.message || '');
      }
    }, 500); // ms

    setCode(currentCode => ({ code: value as string, format: currentCode.format }));

    if (onEditorChanged) {
      onEditorChanged(value as string);
    }
  }

  // 获取配置， 格式化成 json 或 yaml， 以及错误信息
  function getObjectsFromCode(codeInfo: typeof originalCodeRef.current): {
    obj: KubeObjectInterface[] | null;
    format: string;
    error: Error | null;
  } {
    const { code, format } = codeInfo;
    const res: { obj: KubeObjectInterface[] | null; format: string; error: Error | null } = {
      obj: null,
      format,
      error: null,
    };

    if (!format || (!res.obj && looksLikeJson(code))) {
      res.format = 'json';
      try {
        let helperArr = [];
        const parsedCode = JSON.parse(code);
        if (!Array.isArray(parsedCode)) {
          helperArr.push(parsedCode);
        } else {
          helperArr = parsedCode;
        }
        res.obj = helperArr;
        return res;
      } catch (e) {
        res.error = new Error((e as Error).message || 'Invalid JSON');
      }
    }

    if (!res.obj) {
      res.format = 'yaml';
      try {
        res.obj = yaml.loadAll(code) as KubeObjectInterface[];
        res.obj = res.obj.filter(obj => !!obj);
        return res;
      } catch (e) {
        res.error = new Error((e as Error).message || 'Invalid YAML');
      }
    }

    if (!!res.obj) {
      res.error = null;
    }

    return res;
  }

  // 说明文档
  function handleTabChange(tabIndex: number) {
    // Check if the docs tab has been selected.
    if (tabIndex !== 1) {
      return;
    }
    return;

    const { obj: codeObjs } = getObjectsFromCode(code);
    setDocSpecs(codeObjs);
  }

  // 恢复成原有模板配置
  function onUndo() {
    setCode(originalCodeRef.current);
  }

  const applyFunc = async (newItems: KubeObjectInterface[], clusterName: string) => {
    await Promise.allSettled(newItems.map(newItem => apply(newItem, clusterName))).then(
      (values: any) => {
        values.forEach((value: any, index: number) => {
          if (value.status === 'rejected') {
            let msg;
            const kind = newItems[index].kind;
            const name = newItems[index].metadata.name;
            const apiVersion = newItems[index].apiVersion;
            if (newItems.length === 1) {
              msg = 'translation|Failed to create .';
            } else {
              msg = 'translation|Failed to create .';
            }
            const errorDetail = value.reason?.message || msg;
            setError(errorDetail);
            setOpen?.(true);
            // throw msg;
            throw new Error(msg);
          }
        });
      }
    );
    onClose();
  };

  // 应用按钮 ---- applyFunc
  async function handleSave() {
    // 查看inputSubmitBool是否为 true， 如果不是则说明表单没有正确填写， 不允许提交
    if (!inputSubmitBool) {
      setError('Please fill in the form correctly before submitting.');
      return;
    }

    // Verify the YAML even means anything before trying to use it.
    const { obj, format, error } = getObjectsFromCode(code);
    if (!!error) {
      setError('Error parsing the code: ');
      return;
    }

    if (format !== code.format) {
      setCode(currentCode => ({ code: currentCode.code, format }));
    }

    if (!getObjectsFromCode(code)) {
      setError("Error parsing the code. Please verify it's valid YAML or JSON!");
      return;
    }

    const newItemDefs = obj!;

    if (typeof onSave === 'string' && onSave === 'default') {
      const resourceNames = newItemDefs.map(newItemDef => newItemDef.metadata.name);
      const clusterName = (item as KubeObjectIsh)?.cluster || getCluster() || '';
      // const clusterName = (item as KubeObjectIsh)?.cluster || 'kubernetes-admin@kubernetes';
      clusterAction(() => applyFunc(newItemDefs, clusterName), {
        startMessage: 'translation|Applying …',
        cancelledMessage: 'translation|Cancelled applying .',
        successMessage: 'translation|Applied .',
        errorMessage: 'translation|Failed to apply .',
      });
      // dispatch(
      //   clusterAction(() => applyFunc(newItemDefs, clusterName), {
      //     startMessage: 'translation|Applying …',
      //     cancelledMessage: 'translation|Cancelled applying .',
      //     successMessage: 'translation|Applied .',
      //     errorMessage: 'translation|Failed to apply .',
      //   })
      // );

      // dispatch(
      //   clusterAction(() => applyFunc(newItemDefs, clusterName), {
      //     startMessage: t('translation|Applying {{ newItemName }}…', {
      //       newItemName: resourceNames.join(','),
      //     }),
      //     cancelledMessage: t('translation|Cancelled applying {{ newItemName }}.', {
      //       newItemName: resourceNames.join(','),
      //     }),
      //     successMessage: t('translation|Applied {{ newItemName }}.', {
      //       newItemName: resourceNames.join(','),
      //     }),
      //     errorMessage: t('translation|Failed to apply {{ newItemName }}.', {
      //       newItemName: resourceNames.join(','),
      //     }),
      //   })
      // );

      // dispatchCreateEvent({
      //   status: EventStatus.CONFIRMED,
      // });
    } else if (typeof onSave === 'function') {
      onSave!(obj);
    }
  }

  // 编辑器 ？
  function makeEditor() {
    const language = originalCodeRef.current.format || 'yaml';
    return (
      <Box height="100%">
        <Editor
          language={language}
          // theme={theme.base === 'dark' ? 'vs-dark' : 'light'}
          theme="light"
          value={code.code}
          options={editorOptions}
          onChange={onChange}
          height="100%"
        />
      </Box>
    );
  }

  // 多个 input
  // 创建 vpc
  // name  description  vpc-net
  function ovnMakeEditor() {
    if (!resInputFields) {
      return makeEditor();
    }
    const language = originalCodeRef.current.format || 'yaml';
    return (
      <Box height="100%">
        <JsonInputForm
          fields={resInputFields}
          onChange={onChange}
          canSubmit={inputCanSubmit}
          resRecord={resRecord}
        />
      </Box>
    );
  }

  const errorLabel = error || errorMessage;
  // let dialogTitle = title;
  let dialogTitle = 'test001';
  if (!dialogTitle && item) {
    const itemName = (isKubeObjectIsh(item) && item.metadata?.name) || 'New Object';
    dialogTitle = isReadOnly()
      ? 'translation|View: {{ itemName }}'
      : 'translation|Edit: {{ itemName }}';
  }

  const dialogTitleId = useId('editor-dialog-title-');

  /*
  {
    label: 'translation|Editor',
    component: makeEditor(),
  },
  {!isReadOnly() && (
    <ConfirmButton
      disabled={originalCodeRef.current.code === code.code}
      color="secondary"
      variant="contained"
      aria-label={'translation|Undo'}
      onConfirm={onUndo}
      confirmTitle={'translation|Are you sure?'}
      confirmDescription={'This will discard your changes in the editor. Do you want to proceed?'}
      // @todo: aria-controls should point to the textarea id
    >
      {'translation|Undo Changes'}
    </ConfirmButton>
  )}
  */
  const content = !item ? (
    <Loader title={'Loading editor'} />
  ) : (
    <React.Fragment>
      <DialogContent
        sx={{
          height: '80%',
          overflowY: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Tabs
          onTabChanged={handleTabChange}
          ariaLabel={'translation|Editor'}
          tabs={[
            {
              label: '创建VPC',
              component: ovnMakeEditor(),
            },
          ]}
        />
      </DialogContent>
      <DialogActions>
        <div style={{ flex: '1 0 0' }} />
        {errorLabel && <Typography color="error">{errorLabel}</Typography>}
        <div style={{ flex: '1 0 0' }} />
        <Button onClick={onClose} color="secondary" variant="contained">
          {t('Close')}
        </Button>
        {!isReadOnly() && (
          <Button
            onClick={handleSave}
            color="primary"
            variant="contained"
            disabled={originalCodeRef.current.code === code.code || !!error}
            // @todo: aria-controls should point to the textarea id
            // 如果没变或者有错则禁用
          >
            {saveLabel || t('Apply')}
          </Button>
        )}
      </DialogActions>
    </React.Fragment>
  );

  if (!other.open && !other.keepMounted) {
    return null;
  }

  if (other.noDialog) {
    return content;
  }

  return (
    <Dialog
      title={dialogTitle}
      aria-busy={!item}
      maxWidth="lg"
      scroll="paper"
      fullWidth
      withFullScreen
      onClose={onClose}
      {...other}
      aria-labelledby={dialogTitleId}
      titleProps={{
        id: dialogTitleId,
      }}
    >
      {content}
    </Dialog>
  );
}

export function ViewDialog(props: Omit<EditorDialogProps, 'onSave'>) {
  return <EditorDialog {...props} onSave={null} />;
}

export function EditorDialog2(props: EditorDialogProps) {
  const {
    item,
    onClose,
    onSave,
    onEditorChanged,
    setOpen,
    saveLabel,
    errorMessage,
    resInputFields,
    resRecord,
    getTableListData,
    newTableItems,
    ...other
  } = props;
  const editorOptions = {
    selectOnLineNumbers: true,
    readOnly: isReadOnly(),
    automaticLayout: true,
  };
  console.log('EditorDialog2 props: ', props);

  const getJsonListData = items => {
    const jsonList = items.map(item => item.jsonData);
    return JSON.stringify(jsonList);
  };

  let getItems = null;
  if (getTableListData) {
    getItems = i => {
      return getTableListData(i, setTableData);
    };
  }

  const [tableData, setTableData] = React.useState([]);
  const tableDataRef = React.useRef(tableData);
  const originalTableDataRef = React.useRef(getJsonListData([]));
  tableDataRef.current = tableData;

  const { t } = useTranslation('kube-ovn-plugin');
  // item 资源的 yaml 模板，需要转成 string
  const initialCode = typeof item === 'string' ? item : yaml.dump(item || {});
  const originalCodeRef = React.useRef({ code: initialCode, format: item ? 'yaml' : '' });
  const [code, setCode] = React.useState(originalCodeRef.current);
  const codeRef = React.useRef(code);

  const lastCodeCheckHandler = React.useRef(0);
  // 根据 resourceVersion 来判断资源是否有变动，其他地方修改了等
  const previousVersionRef = React.useRef(
    isKubeObjectIsh(item) ? item?.metadata?.resourceVersion || '' : ''
  );
  const [error, setError] = React.useState('');

  // 新加的: input form 的状态，是否被修改过
  const [inputSubmitBool, setInputSubmitBool] = React.useState(false);
  const inputCanSubmit = (canSubmit: boolean) => {
    setInputSubmitBool(canSubmit);
  };

  // 判断是否为类似 k8s 对象
  function isKubeObjectIsh(item: any): item is KubeObjectIsh {
    return item && typeof item === 'object' && !Array.isArray(item) && 'metadata' in item;
  }

  // Update the code when the item changes, but only if the code hasn't been touched.
  React.useEffect(() => {
    const clonedItem = _.cloneDeep(item);

    // 校验
    if (!item || Object.keys(item || {}).length === 0) {
      const defaultCode = '# Enter your YAML or JSON here';
      originalCodeRef.current = { code: defaultCode, format: 'yaml' };
      setCode({ code: defaultCode, format: 'yaml' });
      return;
    }

    // 如果需要的话隐藏一些字段
    // Determine the format (YAML or JSON) and serialize to string
    const format = looksLikeJson(originalCodeRef.current.code) ? 'json' : 'yaml';
    const itemCode = format === 'json' ? JSON.stringify(clonedItem) : yaml.dump(clonedItem);

    let tableData = [];

    if (getItems) {
      tableData = getItems(item);
      const tableDataJson = JSON.stringify(tableData.map(routeItem => routeItem.jsonData));
      const tableDataRefJson = JSON.stringify(
        tableDataRef.current.map(routeItem => routeItem.jsonData)
      );
      console.log(
        'EditorDialog2 getTableListData: useEffect 001',
        tableDataJson,
        tableDataRefJson,
        tableDataJson === tableDataRefJson
      );
      if (tableDataJson !== tableDataRefJson) {
        tableDataRef.current = tableData;
        if (originalTableDataRef.current !== getJsonListData(tableData)) {
          originalTableDataRef.current = getJsonListData(tableData);
        }
        setTableData(tableData);
      }
    }

    // Update the code if the item representation has changed
    // 开头只处理 yaml， 这里处理 json ？
    if (itemCode !== originalCodeRef.current.code) {
      originalCodeRef.current = { code: itemCode, format };
      setCode({ code: itemCode, format });
    }
    // 版本相关的
    // Additional handling for Kubernetes objects
    // 根据 resourceVersion 判断差异
    if (isKubeObjectIsh(item) && item.metadata) {
      const resourceVersionsDiffer =
        (previousVersionRef.current || '') !== (item.metadata!.resourceVersion || '');
      // Only change if the code hasn't been touched.
      // We use the codeRef in this effect instead of the code, because we need to access the current
      // state of the code but we don't want to trigger a re-render when we set the code here.
      // resourceVersion 变了或者（originalCodeRef 上面已经赋值成最新的了， 判断与最新的内容一样？）
      if (resourceVersionsDiffer || codeRef.current.code === originalCodeRef.current.code) {
        // Prevent updating to the same code, which would lead to an infinite loop.
        // 如果 code 不一样，则设置 code
        if (codeRef.current.code !== itemCode) {
          setCode({ code: itemCode, format: originalCodeRef.current.format });
        }

        if (getItems) {
          const tableDataJson = JSON.stringify(tableData.map(routeItem => routeItem.jsonData));
          if (
            tableDataJson !==
            JSON.stringify(tableDataRef.current.map(routeItem => routeItem.jsonData))
          ) {
            tableDataRef.current = tableData;
            originalTableDataRef.current = getJsonListData(tableData);
            setTableData(tableData);
          }
        }

        if (resourceVersionsDiffer && !!item.metadata!.resourceVersion) {
          previousVersionRef.current = item.metadata!.resourceVersion;
        }
      }
    }
  }, [item]);

  React.useEffect(() => {
    codeRef.current = code;
  }, [code]);

  function isReadOnly() {
    return onSave === null;
  }

  function looksLikeJson(code: string) {
    const trimmedCode = code.trimLeft();
    const firstChar = !!trimmedCode ? trimmedCode[0] : '';
    if (['{', '['].includes(firstChar)) {
      return true;
    }
    return false;
  }

  function onChange(value: string | undefined): void {
    // Clear any ongoing attempts to check the code.
    window.clearTimeout(lastCodeCheckHandler.current);

    // Only check the code for errors after the user has stopped typing for a moment.
    lastCodeCheckHandler.current = window.setTimeout(() => {
      const { error: err, format } = getObjectsFromCode({
        code: value || '',
        format: originalCodeRef.current.format,
      });
      if (code.format !== format) {
        setCode(currentCode => ({ code: currentCode.code || '', format }));
      }

      if (error !== (err?.message || '')) {
        setError(err?.message || '');
      }
    }, 500); // ms

    setCode(currentCode => ({ code: value as string, format: currentCode.format }));

    if (onEditorChanged) {
      onEditorChanged(value as string);
    }
  }

  // 获取配置， 格式化成 json 或 yaml， 以及错误信息
  function getObjectsFromCode(codeInfo: typeof originalCodeRef.current): {
    obj: KubeObjectInterface[] | null;
    format: string;
    error: Error | null;
  } {
    const { code, format } = codeInfo;
    const res: { obj: KubeObjectInterface[] | null; format: string; error: Error | null } = {
      obj: null,
      format,
      error: null,
    };

    if (!format || (!res.obj && looksLikeJson(code))) {
      res.format = 'json';
      try {
        let helperArr = [];
        const parsedCode = JSON.parse(code);
        if (!Array.isArray(parsedCode)) {
          helperArr.push(parsedCode);
        } else {
          helperArr = parsedCode;
        }
        res.obj = helperArr;
        return res;
      } catch (e) {
        res.error = new Error((e as Error).message || 'Invalid JSON');
      }
    }

    if (!res.obj) {
      res.format = 'yaml';
      try {
        res.obj = yaml.loadAll(code) as KubeObjectInterface[];
        res.obj = res.obj.filter(obj => !!obj);
        return res;
      } catch (e) {
        res.error = new Error((e as Error).message || 'Invalid YAML');
      }
    }

    if (!!res.obj) {
      res.error = null;
    }

    return res;
  }

  // 说明文档
  function handleTabChange(tabIndex: number) {
    // Check if the docs tab has been selected.
    if (tabIndex !== 1) {
      return;
    }
    return;
  }

  const applyFunc = async (newItems: KubeObjectInterface[], clusterName: string) => {
    await Promise.allSettled(newItems.map(newItem => apply(newItem, clusterName))).then(
      (values: any) => {
        values.forEach((value: any, index: number) => {
          if (value.status === 'rejected') {
            let msg;
            const kind = newItems[index].kind;
            const name = newItems[index].metadata.name;
            const apiVersion = newItems[index].apiVersion;
            if (newItems.length === 1) {
              msg = 'translation|Failed to create .';
            } else {
              msg = 'translation|Failed to create .';
            }
            const errorDetail = value.reason?.message || msg;
            setError(errorDetail);
            setOpen?.(true);
            // throw msg;
            throw new Error(msg);
          }
        });
      }
    );
    onClose();
  };

  // 应用按钮 ---- applyFunc
  async function handleSave() {
    let newItemDefs = null;
    if (!getItems) {
      // 查看inputSubmitBool是否为 true， 如果不是则说明表单没有正确填写， 不允许提交
      if (!inputSubmitBool) {
        setError('Please fill in the form correctly before submitting.');
        return;
      }

      // Verify the YAML even means anything before trying to use it.
      const { obj, format, error } = getObjectsFromCode(code);
      if (!!error) {
        setError('Error parsing the code: ');
        return;
      }

      if (format !== code.format) {
        setCode(currentCode => ({ code: currentCode.code, format }));
      }

      if (!getObjectsFromCode(code)) {
        setError("Error parsing the code. Please verify it's valid YAML or JSON!");
        return;
      }
      newItemDefs = obj!;
    }

    if (typeof onSave === 'string' && onSave === 'default') {
      // const resourceNames = newItemDefs.map(newItemDef => newItemDef.metadata.name);
      const clusterName = (item as KubeObjectIsh)?.cluster || getCluster() || '';
      // const clusterName = (item as KubeObjectIsh)?.cluster || 'kubernetes-admin@kubernetes';
      clusterAction(() => applyFunc(newItemDefs, clusterName), {
        startMessage: 'translation|Applying …',
        cancelledMessage: 'translation|Cancelled applying .',
        successMessage: 'translation|Applied .',
        errorMessage: 'translation|Failed to apply .',
      });
    } else if (typeof onSave === 'function') {
      const saveFunc = async (newItems: KubeObjectInterface[], clusterName: string) => {
        await Promise.allSettled(newItems.map(newItem => onSave(newItem, tableData))).then(
          (values: any) => {
            values.forEach((value: any, index: number) => {
              if (value.status === 'rejected') {
                let msg;
                const kind = newItems[index].kind;
                const name = newItems[index].metadata.name;
                const apiVersion = newItems[index].apiVersion;
                if (newItems.length === 1) {
                  msg = 'translation|Failed to create .';
                } else {
                  msg = 'translation|Failed to create .';
                }
                const errorDetail = value.reason?.message || msg;
                setError(errorDetail);
                setOpen?.(true);
                // throw msg;
                throw new Error(msg);
              }
            });
          }
        );
        // onClose();
      };
      // 使用 Promise 处理 onSave
      const clusterName = (item as KubeObjectIsh)?.cluster || getCluster() || '';
      clusterAction(() => saveFunc([item as KubeObjectInterface], clusterName), {
        startMessage: 'translation|Applying …',
        cancelledMessage: 'translation|Cancelled applying .',
        successMessage: 'translation|Applied .',
        errorMessage: 'translation|Failed to apply .',
      });
      // onSave!(item, tableData);
    }
  }

  // 编辑器 ？
  function makeEditor() {
    const language = originalCodeRef.current.format || 'yaml';
    return (
      <Box height="100%">
        <Editor
          language={language}
          // theme={theme.base === 'dark' ? 'vs-dark' : 'light'}
          theme="light"
          value={code.code}
          options={editorOptions}
          onChange={onChange}
          height="100%"
        />
      </Box>
    );
  }
  const afterConfirm = routeList => {
    if (newTableItems) {
      console.log('afterConfirm routeList', routeList);
      newTableItems(item, routeList, setTableData, tableData.length);
    }
  };

  // 多个 input
  // 创建 vpc
  // name  description  vpc-net
  function ovnMakeEditor() {
    if (resInputFields && resInputFields.length > 0) {
      return (
        <Box height="100%">
          <JsonInputForm
            fields={resInputFields}
            onChange={onChange}
            canSubmit={inputCanSubmit}
            resRecord={resRecord}
          />
        </Box>
      );
    }
    if (getItems) {
      console.log('EditorDialog2 ovnMakeEditor ', tableDataRef.current);
      return (
        <Box height="100%">
          <ResourceListView
            title={'test routes'}
            headerProps={{
              noNamespaceFilter: true,
              titleSideActions: [
                <AddButton resName={'test route 001'} afterConfirm={afterConfirm} />,
              ],
            }}
            data={tableDataRef.current}
            columns={routeTableDetailDisplayCols(t)}
          />
        </Box>
      );
    }
    return makeEditor();
  }

  const errorLabel = error || errorMessage;
  // let dialogTitle = title;
  let dialogTitle = 'test001';
  if (!dialogTitle && item) {
    // const itemName = (isKubeObjectIsh(item) && item.metadata?.name) || 'New Object';
    dialogTitle = isReadOnly()
      ? 'translation|View: {{ itemName }}'
      : 'translation|Edit: {{ itemName }}';
  }

  const dialogTitleId = useId('editor-dialog-title-');

  const content = !item ? (
    <Loader title={'Loading editor'} />
  ) : (
    <React.Fragment>
      <DialogContent
        sx={{
          height: '80%',
          overflowY: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Tabs
          onTabChanged={handleTabChange}
          ariaLabel={'translation|Editor'}
          tabs={[
            {
              label: '创建VPC',
              component: ovnMakeEditor(),
            },
          ]}
        />
      </DialogContent>
      <DialogActions>
        <div style={{ flex: '1 0 0' }} />
        {errorLabel && <Typography color="error">{errorLabel}</Typography>}
        <div style={{ flex: '1 0 0' }} />
        <Button onClick={onClose} color="secondary" variant="contained">
          {t('Close')}
        </Button>
        {!isReadOnly() && (
          <Button
            onClick={handleSave}
            color="primary"
            variant="contained"
            disabled={
              getItems
                ? originalTableDataRef.current === getJsonListData(tableData)
                : originalCodeRef.current.code === code.code || !!error
            }
            // @todo: aria-controls should point to the textarea id
            // 如果没变或者有错则禁用
          >
            {saveLabel || t('Apply')}
          </Button>
        )}
      </DialogActions>
    </React.Fragment>
  );

  if (!other.open && !other.keepMounted) {
    return null;
  }

  if (other.noDialog) {
    return content;
  }

  return (
    <Dialog
      title={dialogTitle}
      aria-busy={!item}
      maxWidth="lg"
      scroll="paper"
      fullWidth
      withFullScreen
      onClose={onClose}
      {...other}
      aria-labelledby={dialogTitleId}
      titleProps={{
        id: dialogTitleId,
      }}
    >
      {content}
    </Dialog>
  );
}
