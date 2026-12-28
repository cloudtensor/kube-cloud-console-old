import { Icon } from '@iconify/react';
import { Activity, clusterAction, useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { apply } from '@kinvolk/headlamp-plugin/lib/ApiProxy';
import { ConfirmDialog } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import ActionButton, {
  ButtonStyle,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import { AuthVisible } from '@kinvolk/headlamp-plugin/lib/CommonComponents/Resource/';
import { KubeObjectClass } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import { KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import { getCluster } from '@kinvolk/headlamp-plugin/lib/Utils';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Switch,
} from '@mui/material';
import { useSnackbar } from 'notistack';
import React, { useEffect, useState } from 'react';
import { mergeJsonFromPaths } from '../../utils/jsonUtil';
// import JsonInputForm, { InputFieldConfig } from './InputForm';
import { InputFieldConfig, JsonInputForm, JsonPostProcessor } from './Form';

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

// 对话框尺寸配置
export interface DialogSize {
  width?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | false;
  height?: string | number; // 如 '80vh', 600, '80%'
}

export interface CreateResourceDialogProps {
  // 资源名称(按钮和对话框标题用)
  resourceName: string;

  // 输入字段配置(必填)
  inputFields: InputFieldConfig[];
  postProcessor?: JsonPostProcessor;

  // 下拉选项数据(可选)
  resRecord?: Record<string, Record<string, string>>;

  // 关闭函数
  onClose: () => void;

  // 是否显示 JSON 预览(默认 true)
  showPreview?: boolean;

  // 额外的 JSON 数据(可选,合并到生成结果中)
  extraJsonData?: Record<string, any>;

  // 集群名称(可选,默认使用当前集群)
  clusterName?: string;

  // 对话框尺寸配置(默认 'md',即宽度 md,高度 80vh)
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | false | DialogSize;

  applyItems?: any[];
  applyFn?: (data: any, clusterName: string) => Promise<any>;
  getMessageFn?: () => Record<string, (item: any, t: any) => string>;

  // 验证函数(可选),对话框打开时调用,返回错误字符串表示不支持该功能
  validateFunction?: (props: any) => string;
  GetResRecord?: React.ComponentType<{ setCheckResRecord: any; children?: React.ReactNode }>;

  // 是否使用 clusterAction 显示通知（默认 true），设为 false 时使用 useSnackbar
  useClusterAction?: boolean;
}
/**
 * 新建资源对话框组件
 */
export function CreateResourceDialog({
  resourceName,
  inputFields,
  postProcessor,
  resRecord,
  onClose,
  showPreview = true,
  extraJsonData,
  clusterName: propsClusterName,
  maxWidth = 'md',
  applyItems,
  applyFn = apply,
  getMessageFn,
  validateFunction,
  GetResRecord,
  useClusterAction = true,
}: CreateResourceDialogProps) {
  const { t } = useTranslation('kube-ovn-plugin');
  const { enqueueSnackbar } = useSnackbar();
  const [previewEnabled, setPreviewEnabled] = useState(showPreview);
  const [canSubmit, setCanSubmit] = useState(false);
  const [currentJsonData, setCurrentJsonData] = useState<string>('');
  const [isApplying, setIsApplying] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [validationError, setValidationError] = useState<string>('');
  const MessageFnRecord = getMessageFn ? getMessageFn() : {};
  const [checkResRecord, setCheckResRecord] = useState<Record<string, Record<string, any>>>({});

  // 对话框打开时调用验证函数
  useEffect(() => {
    if (validateFunction) {
      const error = validateFunction({ checkResRecord: checkResRecord });
      if (error) {
        setValidationError(error);
      }
    }
  }, [validateFunction, checkResRecord]);

  // 解析 maxWidth 配置
  const parseMaxWidth = () => {
    if (typeof maxWidth === 'object' && maxWidth !== null) {
      return {
        width: maxWidth.width ?? 'md',
        height: maxWidth.height ?? '80vh',
      };
    }
    return { width: maxWidth, height: '80vh' };
  };

  const { width: dialogMaxWidth, height: dialogHeight } = parseMaxWidth();

  // 应用函数：创建 K8s 资源
  const applyFunc = async (newItems: KubeObjectInterface[], clusterName: string) => {
    try {
      await Promise.allSettled(newItems.map(newItem => applyFn(newItem, clusterName))).then(
        (values: any) => {
          values.forEach((value: any, index: number) => {
            if (value.status === 'rejected') {
              let msg;
              const kind = newItems[index].kind;
              const name = newItems[index].metadata?.name;
              const apiVersion = newItems[index].apiVersion;
              if (newItems.length === 1) {
                msg = MessageFnRecord?.failedMessage
                  ? MessageFnRecord.failedMessage(newItems, t)
                  : t('Failed to create {{ kind }} {{ name }} ({{ apiVersion }}).', {
                    kind,
                    name,
                    apiVersion,
                  });
              } else {
                msg = MessageFnRecord?.failedMessages
                  ? MessageFnRecord.failedMessages(newItems, t)
                  : t('Failed to create {{ kind }}.', { kind });
              }
              const errorDetail = value.reason?.message || msg;
              setErrorMessage(errorDetail);
              throw new Error(msg);
            }
          });
        }
      );
      onClose();
    } catch (error) {
      setIsApplying(false);
      throw error; // 重新抛出错误，让 clusterAction 处理
    }
  };

  const handleApply = async () => {
    if (!canSubmit || !currentJsonData) {
      return;
    }

    try {
      setIsApplying(true);
      setErrorMessage('');

      // 解析 JSON
      let jsonObj = JSON.parse(currentJsonData);

      // 如果有额外的 JSON 数据，合并到生成的 JSON 中
      if (extraJsonData) {
        const merged = mergeJsonFromPaths([
          { jsonpath: '$', value: jsonObj },
          { jsonpath: '$', value: extraJsonData },
        ]);
        jsonObj = merged;
      }

      // 转换为数组格式（单个资源也放入数组）
      let newItemDefs = Array.isArray(jsonObj) ? jsonObj : [jsonObj];
      if (applyItems && Array.isArray(applyItems) && applyItems.length > 0) {
        newItemDefs = applyItems;
      }

      // 获取集群名称
      const cluster = propsClusterName || getCluster() || '';

      // 准备消息
      const resourceNames = newItemDefs.map(item => item.metadata?.name || 'unknown').join(',');
      const startMessage = MessageFnRecord?.startMessage
        ? MessageFnRecord.startMessage(newItemDefs, t)
        : t('Applying {{ newItemName }}…', { newItemName: resourceNames });
      const successMessage = MessageFnRecord?.successMessage
        ? MessageFnRecord.successMessage(newItemDefs, t)
        : t('Applied {{ newItemName }}.', { newItemName: resourceNames });
      const errorMessage = MessageFnRecord?.errorMessage
        ? MessageFnRecord.errorMessage(newItemDefs, t)
        : t('Failed to apply {{ newItemName }}.', { newItemName: resourceNames });
      const cancelledMessage = MessageFnRecord?.cancelledMessage
        ? MessageFnRecord.cancelledMessage(newItemDefs, t)
        : t('Cancelled applying {{ newItemName }}.', { newItemName: resourceNames });

      if (useClusterAction) {
        // 使用 clusterAction 显示进度
        await clusterAction(() => applyFunc(newItemDefs as KubeObjectInterface[], cluster), {
          startMessage,
          cancelledMessage,
          successMessage,
          errorMessage,
        });
      } else {
        // 使用 useSnackbar 显示通知
        enqueueSnackbar(startMessage, { variant: 'info' });
        try {
          await applyFunc(newItemDefs as KubeObjectInterface[], cluster);
          enqueueSnackbar(successMessage, { variant: 'success' });
        } catch (error) {
          enqueueSnackbar(errorMessage, { variant: 'error' });
          throw error;
        }
      }
    } catch (error) {
      console.error('应用失败:', error);
      setErrorMessage(error instanceof Error ? error.message : '应用失败');
      setIsApplying(false);
    }
  };

  const handleClose = () => {
    onClose();
  };

  const titleIcon = MessageFnRecord?.tiTleIcon ? MessageFnRecord.tiTleIcon(null, t) : '';
  const title = MessageFnRecord?.title
    ? MessageFnRecord.title(null, t)
    : t('Create') + ' ' + resourceName;

  // {GetResRecord && !validationError && <GetResRecord setCheckResRecord={setCheckResRecord} />}
  const Wrapper = GetResRecord && !validationError ? GetResRecord : React.Fragment;

  return (
    <Wrapper setCheckResRecord={GetResRecord && !validationError ? setCheckResRecord : undefined}>
      {!validationError ? (
        <Dialog
          open
          maxWidth={dialogMaxWidth}
          fullWidth
          PaperProps={{ sx: { height: dialogHeight } }}
        >
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {titleIcon && <Icon icon={titleIcon} />}
            {title}
          </DialogTitle>
          <DialogContent
            dividers
            sx={{
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              paddingTop: 2,
              paddingBottom: 1,
              paddingLeft: 2,
              paddingRight: 2,
            }}
          >
            {/* 正常表单内容 */}
            <>
              {errorMessage && (
                <Box sx={{ mb: 2 }}>
                  <Box
                    sx={{
                      p: 2,
                      bgcolor: 'error.dark',
                      color: 'error.contrastText',
                      borderRadius: 1,
                    }}
                  >
                    {errorMessage}
                  </Box>
                </Box>
              )}

              <FormControlLabel
                control={
                  <Switch
                    checked={previewEnabled}
                    onChange={e => setPreviewEnabled(e.target.checked)}
                    color="primary"
                  />
                }
                label={t('Show JSON Preview')}
                sx={{ mb: 1 }}
              />

              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  minHeight: 0,
                  flex: 1,
                  overflow: 'hidden',
                }}
              >
                <JsonInputForm
                  fields={inputFields}
                  postProcessor={postProcessor}
                  resRecord={resRecord}
                  showPreview={previewEnabled}
                  onChange={jsonData => {
                    setCurrentJsonData(jsonData);
                  }}
                  canSubmit={setCanSubmit}
                />
              </Box>
            </>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button
              onClick={handleClose}
              color="secondary"
              variant="contained"
              disabled={isApplying}
            >
              {t('Cancel')}
            </Button>
            <Button
              onClick={handleApply}
              variant="contained"
              color="primary"
              disabled={!canSubmit || isApplying}
              startIcon={isApplying ? <CircularProgress size={20} /> : <Icon icon="mdi:check" />}
            >
              {isApplying ? t('Applying...') : t('Apply')}
            </Button>
          </DialogActions>
        </Dialog>
      ) : (
        <ConfirmDialog
          open={!!validationError}
          title={title}
          handleClose={handleClose}
          onConfirm={handleClose}
          confirmLabel={t('Close')}
          hideCancelButton
          description={
            <Box sx={{ color: 'error.main', fontWeight: 'bold', py: 1, whiteSpace: 'pre-wrap' }}>
              {validationError}
            </Box>
          }
        />
      )}
    </Wrapper>
  );
}

export interface LaunchCreateResourceDialogOptions {
  // 对话框唯一 ID
  id?: string;

  // 资源名称
  resourceName: string;

  // 输入字段配置
  inputFields: InputFieldConfig[];
  postProcessor?: JsonPostProcessor;

  // 下拉选项数据（可选）
  resRecord?: Record<string, Record<string, string>>;

  // 是否显示 JSON 预览（默认 true）
  showPreview?: boolean;

  // 额外的 JSON 数据（可选）
  extraJsonData?: Record<string, any>;

  // 集群名称（可选，默认使用当前集群）
  clusterName?: string;

  // 对话框最大宽度（默认 'lg'）
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | false | DialogSize;

  afterConfirm?: () => void;
  applyFn?: (data: any, clusterName: string) => Promise<any>;
  applyItems?: any[];
  getMessageFn?: () => Record<string, (item: any, t: any) => string>;

  // 验证函数(可选),对话框打开时调用,返回错误字符串表示不支持该功能
  validateFunction?: (props: any) => string;
  // getResRecord 组件
  GetResRecord?: React.ComponentType<{ setCheckResRecord: any; children?: React.ReactNode }>;
}

/**
 * 启动新建资源对话框
 */
export function launchCreateResourceDialog(options: LaunchCreateResourceDialogOptions) {
  const {
    id = `create-resource-dialog-${Date.now()}`,
    resourceName,
    inputFields,
    postProcessor,
    resRecord,
    showPreview = true,
    extraJsonData,
    clusterName,
    maxWidth,
    afterConfirm,
    applyFn = apply,
    applyItems,
    getMessageFn,
    validateFunction,
    GetResRecord,
  } = options;

  Activity.launch({
    id,
    title: `Create ${resourceName}`,
    location: 'full',
    icon: <Icon icon="mdi:plus-circle" />,
    content: (
      <CreateResourceDialog
        resourceName={resourceName}
        inputFields={inputFields}
        postProcessor={postProcessor}
        resRecord={resRecord}
        showPreview={showPreview}
        extraJsonData={extraJsonData}
        clusterName={clusterName}
        maxWidth={maxWidth}
        applyItems={applyItems}
        applyFn={applyFn}
        getMessageFn={getMessageFn}
        validateFunction={validateFunction}
        GetResRecord={GetResRecord}
        onClose={() => {
          if (afterConfirm) afterConfirm();
          Activity.close(id);
        }}
      />
    ),
  });
}
