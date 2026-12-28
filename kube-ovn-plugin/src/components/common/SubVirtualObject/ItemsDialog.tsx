import { clusterAction } from '@kinvolk/headlamp-plugin/lib';
import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { DialogProps } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import Loader from '@kinvolk/headlamp-plugin/lib/CommonComponents/Loader';
import { KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import Typography from '@mui/material/Typography';
import React from 'react';
import ResourceListView from '../../common/ResourceListView/ResourceListView';

type KubeObjectIsh = Partial<KubeObjectInterface>;

export interface ItemsDialogProps extends DialogProps {
  /** The object(s) to edit, or null to make the dialog be in "loading mode". Pass it an empty object if no contents are to be shown when the dialog is first open. */
  item: KubeObjectIsh | object | object[] | string | null;
  /** Called by a component for when the user clicks the save button. When set to "default", internal save logic is applied. */
  onSave?: ((...args: any[]) => void) | 'default' | null;
  allowToHideManagedFields?: boolean;
  /** The label to use for the save button. */
  saveLabel?: string;
  /** The error message to display. */
  errorMessage?: string;
  /** The dialog title. */
  title?: string;
  /** Extra optional actions. */
  // actions?: React.ReactNode[];
  /** Don't render the editor in the dialog */
  noDialog?: boolean;
  getTableListData?: ((item: any, changeDataFn: any) => any[]) | null;
  newTableItems?: (...arg: any[]) => void;
  itemsColumns?: any;
  /** 资源名称 */
  resName?: string;
  /** 添加按钮组件 */
  addButton?: any;
  /** 行操作相关参数 */
  enableRowActions?: boolean;
  enableRowSelection?: boolean;
  noRowDefaultActions?: boolean;
  deleteMultipleButtonProps?: any;
  /** 行操作按钮 */
  actions?: any;
  /** 隐藏并禁用保存按钮 */
  hideSaveButton?: boolean;
}

export function ItemsDialog(props: ItemsDialogProps) {
  const {
    item,
    onSave,
    saveLabel,
    errorMessage,
    getTableListData,
    newTableItems,
    itemsColumns,
    addButton,
    resName,
    enableRowActions = true,
    enableRowSelection = true,
    noRowDefaultActions = false,
    deleteMultipleButtonProps,
    actions,
    hideSaveButton = false,
    ...other
  } = props;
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

  // 根据 resourceVersion 来判断资源是否有变动，其他地方修改了等
  const previousVersionRef = React.useRef(
    isKubeObjectIsh(item) ? item?.metadata?.resourceVersion || '' : ''
  );
  const [error, setError] = React.useState('');

  // 判断是否为类似 k8s 对象
  function isKubeObjectIsh(item: any): item is KubeObjectIsh {
    return item && typeof item === 'object' && !Array.isArray(item) && 'metadata' in item;
  }

  // Update the code when the item changes, but only if the code hasn't been touched.
  React.useEffect(() => {
    // 校验
    if (!item || Object.keys(item || {}).length === 0) {
      return;
    }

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
      if (resourceVersionsDiffer) {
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

  function isReadOnly() {
    return onSave === null;
  }

  async function handleSave() {
    if (typeof onSave === 'function') {
      // const saveFunc = async (newItems: KubeObjectInterface[], clusterName: string) => {
      const saveFunc = async (newItems: KubeObjectInterface[]) => {
        await Promise.allSettled(newItems.map(newItem => onSave(newItem, tableData))).then(
          (values: any) => {
            values.forEach((value: any, index: number) => {
              if (value.status === 'rejected') {
                let msg;
                const kind = newItems[index].kind;
                const name = newItems[index].metadata.name;
                const apiVersion = newItems[index].apiVersion;
                const resStr = '' + kind + ' ' + name + ' (' + apiVersion + ')';
                if (newItems.length === 1) {
                  msg = 'translation|Failed to create ' + resStr + '.';
                } else {
                  msg = 'translation|Failed to create .' + resStr + '.';
                }
                const errorDetail = value.reason?.message || msg;
                setError(errorDetail);
                // throw msg;
                throw new Error(msg);
              }
            });
          }
        );
        // onClose();
      };
      // 使用 Promise 处理 onSave
      // const clusterName = (item as KubeObjectIsh)?.cluster || getCluster() || '';
      clusterAction(() => saveFunc([item as KubeObjectInterface]), {
        startMessage: t('Applying …'),
        cancelledMessage: t('Cancelled applying.'),
        successMessage: t('Applied.'),
        errorMessage: t('Failed to apply.'),
      });
      // onSave!(item, tableData);
    }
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
    if (getItems) {
      console.log('EditorDialog2 ovnMakeEditor ', tableDataRef.current);
      // 动态渲染添加按钮组件
      const AddButtonComponent = addButton as any;

      return (
        <Box height="100%">
          <ResourceListView
            title={resName}
            headerProps={{
              noNamespaceFilter: true,
              titleSideActions: [
                <AddButtonComponent afterConfirm={afterConfirm} resName={resName} />,
              ],
            }}
            data={tableDataRef.current}
            columns={itemsColumns}
            enableRowActions={enableRowActions}
            enableRowSelection={enableRowSelection}
            noRowDefaultActions={noRowDefaultActions}
            deleteMultipleButtonProps={deleteMultipleButtonProps}
            actions={actions}
          />
        </Box>
      );
    }
    return <>缺失组件</>;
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
        {ovnMakeEditor()}
      </DialogContent>
      <DialogActions>
        <div style={{ flex: '1 0 0' }} />
        {errorLabel && <Typography color="error">{errorLabel}</Typography>}
        <div style={{ flex: '1 0 0' }} />
        {!isReadOnly() && !hideSaveButton && (
          <Button
            onClick={handleSave}
            color="primary"
            variant="contained"
            disabled={originalTableDataRef.current === getJsonListData(tableData)}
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

  return content;
}
