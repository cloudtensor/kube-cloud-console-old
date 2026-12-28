import { arrayMove } from '@dnd-kit/sortable';
import { clusterAction } from '@kinvolk/headlamp-plugin/lib';
import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { DialogProps } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import Loader from '@kinvolk/headlamp-plugin/lib/CommonComponents/Loader';
import { KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ItemsDialog } from './ItemsDialog';

type KubeObjectIsh = Partial<KubeObjectInterface>;

export interface SubObjectConfig {
  /** 子对象唯一标识 */
  key: string;
  /** 子对象显示名称 */
  label: string;
  /** 获取子对象列表的方法 */
  getTableListData: (item: any, changeDataFn: any) => any[];
  /** 批量新建子对象的方法 */
  newTableItems: (...arg: any[]) => void;
  /** 列配置 */
  itemsColumns: any;
  /** 添加按钮组件 */
  addButton: any;
  /** 行操作按钮 */
  actions?: any[];
  /** 批量删除配置 */
  deleteMultipleButtonProps?: any;
}

export interface MultiLevelItemsDialogProps extends DialogProps {
  /** 父对象 */
  item: KubeObjectIsh | object | object[] | string | null;
  /** 保存回调 */
  onSave?: ((...args: any[]) => void) | 'default' | null;
  /** 保存按钮标签 */
  saveLabel?: string;
  /** 错误消息 */
  errorMessage?: string;
  /** 对话框标题 */
  title?: string;
  /** 不渲染 Dialog(嵌入使用) */
  noDialog?: boolean;
  /** 获取一级子对象(Rule)列表的方法 */
  getRuleListData: (item: any, changeDataFn: any) => any[];
  /** 批量新建 Rule 的方法 */
  newRules?: (...arg: any[]) => void;
  /** Rule 列配置 */
  ruleColumns?: any;
  /** Rule 添加按钮 */
  addRuleButton?: any;
  /** Rule 行操作按钮 */
  ruleActions?: any[];
  /** Rule 批量删除配置 */
  deleteMultipleRuleButtonProps?: any;
  /** Rule 资源名称 */
  ruleResName?: string;
  /** Rule 排序回调 */
  onReorder?: (oldIndex: number, newIndex: number) => void;
  /** 二级子对象配置(matches/backendRefs) */
  subObjectConfigs: SubObjectConfig[];
  /** 是否有未保存修改的回调 */
  onHasChanges?: (hasChanges: boolean) => void;
}

/**
 * 状态标签组件
 */
function StatusChip({ status }: { status: string }) {
  const { t } = useTranslation('kube-ovn-plugin');

  const colorMap: Record<string, 'success' | 'warning' | 'error' | 'default'> = {
    available: 'default',
    new: 'success',
    modified: 'warning',
    deleted: 'error',
  };

  return (
    <Typography
      variant="caption"
      sx={{
        px: 1,
        py: 0.5,
        borderRadius: 1,
        bgcolor: colorMap[status] || 'default',
        color: 'white',
        ml: 1,
      }}
    >
      {t(status)}
    </Typography>
  );
}

/**
 * 排序按钮组件
 */
function ReorderButtons({
  index,
  totalLength,
  onMoveUp,
  onMoveDown,
  disabled,
}: {
  index: number;
  totalLength: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  disabled: boolean;
}) {
  const { t } = useTranslation('kube-ovn-plugin');

  const isFirst = index === 0;
  const isLast = index === totalLength - 1;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', mr: 1 }}>
      <Box
        component="button"
        onClick={onMoveUp}
        disabled={disabled || isFirst}
        title={isFirst ? t('Already at top') : t('Move up')}
        sx={{
          p: 0.25,
          border: 'none',
          bgcolor: 'transparent',
          cursor: disabled || isFirst ? 'not-allowed' : 'pointer',
          opacity: disabled || isFirst ? 0.3 : 0.7,
          '&:hover': { opacity: disabled || isFirst ? 0.3 : 1 },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z" />
        </svg>
      </Box>
      <Box
        component="button"
        onClick={onMoveDown}
        disabled={disabled || isLast}
        title={isLast ? t('Already at bottom') : t('Move down')}
        sx={{
          p: 0.25,
          border: 'none',
          bgcolor: 'transparent',
          cursor: disabled || isLast ? 'not-allowed' : 'pointer',
          opacity: disabled || isLast ? 0.3 : 0.7,
          '&:hover': { opacity: disabled || isLast ? 0.3 : 1 },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z" />
        </svg>
      </Box>
    </Box>
  );
}

/**
 * 可排序的 Rule 列表项组件
 */
function SortableRuleItem({
  rule,
  index,
  totalLength,
  selectedRuleIndex,
  onSelectRule,
  ruleActions,
  handleDeleteRule,
  onMoveUp,
  onMoveDown,
  isReadOnly,
  handleRestoreRule,
}: {
  rule: any;
  index: number;
  totalLength: number;
  selectedRuleIndex: number | null;
  onSelectRule: (index: number) => void;
  ruleActions?: any[];
  handleDeleteRule?: (index: number) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  isReadOnly: () => boolean;
  handleRestoreRule?: (index: number) => void;
}) {
  const { t } = useTranslation('kube-ovn-plugin');

  const status = rule.jsonData?.spec?.status || 'available';
  const isSelected = selectedRuleIndex === index;
  const RuleActionComponent = ruleActions?.[0] as any;

  return (
    <Box
      sx={{
        bgcolor: isSelected ? 'action.selected' : 'transparent',
        display: 'flex',
        alignItems: 'center',
        py: 1,
        px: 2,
        cursor: 'default',
        '&:hover': {
          bgcolor: isSelected ? 'action.selected' : 'action.hover',
          '& .rule-delete-button': {
            opacity: 1,
          },
          '& .rule-restore-button': {
            opacity: 1,
          },
        },
      }}
    >
      {/* 排序按钮：只在非只读模式下显示 */}
      {!isReadOnly() && status !== 'deleted' && (
        <ReorderButtons
          index={index}
          totalLength={totalLength}
          onMoveUp={() => onMoveUp?.()}
          onMoveDown={() => onMoveDown?.()}
          disabled={isReadOnly()}
        />
      )}
      {/* 点击区域 */}
      <Box
        onClick={() => onSelectRule(index)}
        sx={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: status === 'deleted' ? 'default' : 'pointer',
          opacity: status === 'deleted' ? 0.5 : 1,
        }}
      >
        <Typography variant="body2">{t('Rule {{index}}', { index: index + 1 })}</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <StatusChip status={status} />
          {/* 删除按钮：默认隐藏，悬停时显示 */}
          {!isReadOnly() && RuleActionComponent && status !== 'deleted' && (
            <Box
              sx={{
                ml: 1,
                opacity: 0,
                transition: 'opacity 0.2s ease-in-out',
                '& .MuiIconButton-root': {
                  color: 'error.main',
                },
              }}
              className="rule-delete-button"
            >
              <RuleActionComponent item={rule} index={index} onDelete={handleDeleteRule} />
            </Box>
          )}
          {/* 恢复按钮：删除状态才显示，默认隐藏，悬停时显示 */}
          {!isReadOnly() && status === 'deleted' && (
            <Box
              sx={{
                ml: 1,
                opacity: 0,
                transition: 'opacity 0.2s ease-in-out',
              }}
              className="rule-restore-button"
            >
              <Box
                component="button"
                onClick={e => {
                  e.stopPropagation();
                  handleRestoreRule?.(index);
                }}
                title={t('Restore')}
                sx={{
                  p: 0.5,
                  border: 'none',
                  bgcolor: 'transparent',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'success.main',
                  '&:hover': {
                    color: 'success.dark',
                  },
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z" />
                </svg>
              </Box>
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}

/**
 * 删除确认对话框组件
 */
function DeleteConfirmDialog({
  open,
  onClose,
  onConfirm,
  ruleIndex,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  ruleIndex: number;
}) {
  const { t } = useTranslation('kube-ovn-plugin');

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{t('Confirm Delete')}</DialogTitle>
      <DialogContent>
        <Typography variant="body1">
          {t('Are you sure you want to delete Rule {{index}}?', { index: ruleIndex + 1 })}
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('Cancel')}</Button>
        <Button onClick={onConfirm} color="error" variant="contained">
          {t('Delete')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/**
 * 左侧 Rule 列表组件
 */
function RuleList({
  rules,
  selectedRuleIndex,
  onSelectRule,
  ruleActions,
  addRuleButton,
  handleNewRules,
  handleDeleteRule,
  handleReorder,
  isReadOnly,
  handleRestoreRule,
}: {
  rules: any[];
  selectedRuleIndex: number | null;
  onSelectRule: (index: number) => void;
  ruleActions?: any[];
  addRuleButton?: any;
  handleNewRules?: (ruleList: any[]) => void;
  handleDeleteRule?: (index: number) => void;
  handleReorder?: (oldIndex: number, newIndex: number) => void;
  isReadOnly: () => boolean;
  handleRestoreRule?: (index: number) => void;
}) {
  const { t } = useTranslation('kube-ovn-plugin');

  // 删除确认对话框状态
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pendingDeleteIndex, setPendingDeleteIndex] = useState<number | null>(null);

  // 动态渲染添加按钮组件
  const AddButtonComponent = addRuleButton as any;

  // 新增移动函数
  const handleMoveUp = useCallback(
    (index: number) => {
      if (index > 0) {
        handleReorder?.(index, index - 1);
      }
    },
    [handleReorder]
  );

  const handleMoveDown = useCallback(
    (index: number) => {
      if (index < rules.length - 1) {
        handleReorder?.(index, index + 1);
      }
    },
    [handleReorder, rules.length]
  );

  // 显示删除确认对话框
  const handleDeleteClick = useCallback((index: number) => {
    setPendingDeleteIndex(index);
    setDeleteDialogOpen(true);
  }, []);

  // 确认删除
  const handleConfirmDelete = useCallback(() => {
    if (pendingDeleteIndex !== null) {
      handleDeleteRule?.(pendingDeleteIndex);
    }
    setDeleteDialogOpen(false);
    setPendingDeleteIndex(null);
  }, [pendingDeleteIndex, handleDeleteRule]);

  // 关闭对话框
  const handleCloseDialog = useCallback(() => {
    setDeleteDialogOpen(false);
    setPendingDeleteIndex(null);
  }, []);

  // 恢复 Rule
  const handleRestoreClick = useCallback(
    (index: number) => {
      handleRestoreRule?.(index);
    },
    [handleRestoreRule]
  );

  // 列表头部
  const header = (
    <Box
      sx={{
        p: 2,
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <Typography variant="subtitle1" fontWeight="bold">
        {t('Rules')}
      </Typography>
      {addRuleButton && !isReadOnly() && (
        <AddButtonComponent
          afterConfirm={(ruleList: any[]) => handleNewRules?.(ruleList)}
          resName="Rules"
        />
      )}
    </Box>
  );

  return (
    <>
      <Box
        sx={{
          width: 280,
          borderRight: 1,
          borderColor: 'divider',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
        }}
      >
        {header}
        <Box
          sx={{
            flex: 1,
            overflowY: 'auto',
            minHeight: 0,
          }}
        >
          {rules.map((rule, index) => (
            <SortableRuleItem
              key={index}
              rule={rule}
              index={index}
              totalLength={rules.length}
              selectedRuleIndex={selectedRuleIndex}
              onSelectRule={onSelectRule}
              ruleActions={ruleActions}
              handleDeleteRule={handleDeleteClick}
              onMoveUp={() => handleMoveUp(index)}
              onMoveDown={() => handleMoveDown(index)}
              isReadOnly={isReadOnly}
              handleRestoreRule={handleRestoreClick}
            />
          ))}
        </Box>
      </Box>
      {/* 删除确认对话框 */}
      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onClose={handleCloseDialog}
        onConfirm={handleConfirmDelete}
        ruleIndex={pendingDeleteIndex ?? 0}
      />
    </>
  );
}

/**
 * 多级子对象 Dialog 组件
 * 用于处理两层嵌套的子对象结构,如 HTTPRoute.rules[matches/backendRefs]
 */
export function MultiLevelItemsDialog(props: MultiLevelItemsDialogProps) {
  const {
    item,
    onSave,
    saveLabel,
    getRuleListData,
    newRules,
    addRuleButton,
    ruleActions,
    subObjectConfigs,
    noDialog = false,
    open,
    onClose,
    onHasChanges,
    ...other
  } = props;

  const { t } = useTranslation('kube-ovn-plugin');

  const [ruleListData, setRuleListData] = useState<any[]>([]);
  const [selectedRuleIndex, setSelectedRuleIndex] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState(0);

  const ruleDataRef = React.useRef(ruleListData);
  ruleDataRef.current = ruleListData;

  const selectedRule = selectedRuleIndex !== null ? ruleListData[selectedRuleIndex] : null;

  // 更新 Rule 列表数据
  useEffect(() => {
    if (!item || Object.keys(item || {}).length === 0) {
      return;
    }

    if (getRuleListData) {
      const rules = getRuleListData(item, setRuleListData);
      if (rules && rules.length > 0) {
        setRuleListData(rules);
        // 默认选中第一个非 deleted 的 rule
        const firstAvailableRule = rules.find(r => r.jsonData?.spec?.status !== 'deleted');
        if (firstAvailableRule) {
          setSelectedRuleIndex(rules.indexOf(firstAvailableRule));
        }
      }
    }
  }, [item, getRuleListData]);

  // 处理 Rule 选择
  const handleSelectRule = useCallback((index: number) => {
    setSelectedRuleIndex(index);
    setActiveTab(0); // 切换 Rule 时重置到第一个 Tab
  }, []);

  // 处理 Tab 切换
  const handleTabChange = useCallback((_event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  }, []);

  // 处理保存
  const handleSave = useCallback(async () => {
    if (typeof onSave === 'function') {
      const saveFunc = async () => {
        await onSave(item, ruleListData);

        // 应用成功后，重置所有状态为 available
        setRuleListData(prev =>
          prev.map(rule => ({
            ...rule,
            jsonData: {
              ...rule.jsonData,
              spec: {
                ...rule.jsonData.spec,
                status: 'available',
              },
            },
          }))
        );
      };

      clusterAction(() => saveFunc(), {
        startMessage: t('Applying …'),
        cancelledMessage: t('Cancelled applying.'),
        successMessage: t('Applied.'),
        errorMessage: t('Failed to apply.'),
      });
    }
  }, [onSave, item, ruleListData, t]);

  // 创建 Rule 子对象的 changeDataFn
  const createRuleChangeDataFn = useCallback(
    (subObjectKey: string) => {
      return (updater: (prev: any[]) => any[]) => {
        if (!selectedRule) return;

        // 更新子对象数据
        selectedRule[subObjectKey] = updater(selectedRule[subObjectKey] || []);

        // 只在状态是 available 时才标记为 modified
        // 已删除后恢复的（modified）或新建的（new）不需要再次改变状态
        if (selectedRule.jsonData?.spec?.status === 'available') {
          selectedRule.jsonData.spec.status = 'modified';
        }

        // 更新 Rule 列表（创建新的对象引用以触发重新渲染）
        setRuleListData(prev =>
          prev.map((rule, idx) => {
            if (idx === selectedRuleIndex) {
              // 创建新的对象引用，确保 React 能检测到变化
              return {
                ...rule,
                [subObjectKey]: selectedRule[subObjectKey],
                jsonData: {
                  ...rule.jsonData,
                  spec: {
                    ...rule.jsonData.spec,
                    status: selectedRule.jsonData.spec.status,
                  },
                },
              };
            }
            return rule;
          })
        );
      };
    },
    [selectedRule, selectedRuleIndex]
  );

  // 处理删除单个 Rule
  const handleDeleteRule = useCallback(
    (index: number) => {
      if (isReadOnly()) return;

      setRuleListData(prev => {
        const updated = [...prev];
        const rule = updated[index];

        // 统一标记为 deleted
        rule.jsonData.spec.status = 'deleted';

        return updated;
      });
    },
    [isReadOnly]
  );

  // 处理恢复单个 Rule
  const handleRestoreRule = useCallback(
    (index: number) => {
      if (isReadOnly()) return;

      setRuleListData(prev => {
        const updated = [...prev];
        const rule = updated[index];

        // 恢复时，始终标记为 modified
        // 不管之前是什么状态（available/new），恢复后都应该显示为已修改
        rule.jsonData.spec.status = 'modified';

        return updated;
      });
    },
    [isReadOnly]
  );

  // 创建 Rule 的 changeDataFn 用于添加操作
  const ruleChangeDataFn = useCallback((updater: (prev: any[]) => any[]) => {
    setRuleListData(prev => updater(prev));
  }, []);

  // 批量添加 Rule（简化版：只需要 ruleList 参数，其他参数自动从组件内部获取）
  const handleNewRules = useCallback(
    (ruleList: any[]) => {
      if (newRules) {
        // 自动获取 parentItem（当前 item）、changeDataFn（内部 ruleChangeDataFn）、startIndex（当前列表长度）
        newRules(item, ruleList, ruleChangeDataFn, ruleListData.length);
      }
    },
    [newRules, item, ruleChangeDataFn, ruleListData.length]
  );

  // 处理 Rule 排序
  const handleReorder = useCallback(
    (oldIndex: number, newIndex: number) => {
      setRuleListData(prev => {
        const reordered = arrayMove(prev, oldIndex, newIndex);

        // 标记被移动的 Rule 为 modified（如果它不是 new 或 deleted 状态）
        const movedRule = reordered[newIndex];
        if (movedRule && movedRule.jsonData?.spec?.status === 'available') {
          movedRule.jsonData.spec.status = 'modified';
        }

        // 如果正在编辑被移动的 Rule，需要更新选中索引
        if (selectedRuleIndex === oldIndex) {
          setSelectedRuleIndex(newIndex);
        } else if (selectedRuleIndex === newIndex) {
          setSelectedRuleIndex(oldIndex);
        }

        // 调用外部排序回调（如果提供）
        props.onReorder?.(oldIndex, newIndex);

        return reordered;
      });
    },
    [selectedRuleIndex, props.onReorder]
  );

  // 检查是否有变更
  const hasChanges = useMemo(() => {
    // 检查是否有 new、modified、deleted 状态的 rule
    return ruleListData.some(
      rule =>
        rule.jsonData?.spec?.status === 'new' ||
        rule.jsonData?.spec?.status === 'modified' ||
        rule.jsonData?.spec?.status === 'deleted'
    );
  }, [ruleListData]);

  // 当 hasChanges 变化时通知父组件
  useEffect(() => {
    onHasChanges?.(hasChanges);
  }, [hasChanges, onHasChanges]);

  // 为每个 subObjectConfig 生成动态 key,确保切换 Rule 和数据变化时能实时更新
  const subObjectDataKeys = useMemo(() => {
    const keys: Record<string, string> = {};

    subObjectConfigs.forEach(config => {
      if (selectedRuleIndex === null) {
        keys[config.key] = `${config.key}-empty`;
        return;
      }

      const rule = ruleListData[selectedRuleIndex];
      if (!rule) {
        keys[config.key] = `${config.key}-empty`;
        return;
      }

      const currentSubObjectData = rule[config.key] || [];
      // 使用子对象数量和状态生成签名,确保能检测到添加/删除操作
      const newCount = currentSubObjectData.filter(
        (item: any) => item.jsonData?.spec?.status === 'new'
      ).length;
      const deletedCount = currentSubObjectData.filter(
        (item: any) => item.jsonData?.spec?.status === 'deleted'
      ).length;

      keys[
        config.key
      ] = `${config.key}-${selectedRuleIndex}-${currentSubObjectData.length}-${newCount}-${deletedCount}`;
    });

    return keys;
  }, [selectedRuleIndex, ruleListData, subObjectConfigs]);

  function isReadOnly() {
    return onSave === null;
  }

  // 渲染内容
  const content = !item ? (
    <Loader title={t('Loading editor')} />
  ) : (
    <React.Fragment>
      {!noDialog && <DialogTitle>{props.title || t('Edit Rules')}</DialogTitle>}
      <DialogContent
        sx={{
          height: noDialog ? '100%' : '60vh',
          minHeight: 400,
          overflowY: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          p: 0,
        }}
      >
        {/* 顶部按钮区域 */}
        {!isReadOnly() && (
          <Box
            sx={{
              p: 1,
              borderBottom: 1,
              borderColor: 'divider',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <Typography variant="subtitle1" fontWeight="bold">
              {props.title || t('Edit Rules')}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              {!noDialog && onClose && (
                <Button onClick={onClose} variant="outlined">
                  {t('Cancel')}
                </Button>
              )}
              <Button
                onClick={handleSave}
                color="primary"
                variant="contained"
                disabled={!hasChanges}
              >
                {saveLabel || t('Save')}
              </Button>
            </Box>
          </Box>
        )}

        <Box sx={{ display: 'flex', height: '100%' }}>
          {/* 左侧 Rule 列表 */}
          <RuleList
            rules={ruleListData}
            selectedRuleIndex={selectedRuleIndex}
            onSelectRule={handleSelectRule}
            ruleActions={ruleActions}
            addRuleButton={addRuleButton}
            handleNewRules={handleNewRules}
            handleDeleteRule={handleDeleteRule}
            handleReorder={handleReorder}
            isReadOnly={isReadOnly}
            handleRestoreRule={handleRestoreRule}
          />

          {/* 右侧 Tab 内容 */}
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {selectedRule ? (
              <>
                {/* Tab 导航 */}
                <Box
                  sx={{
                    borderBottom: 1,
                    borderColor: 'divider',
                    bgcolor: 'background.paper',
                  }}
                >
                  <Tabs value={activeTab} onChange={handleTabChange}>
                    {subObjectConfigs.map(config => (
                      <Tab key={config.key} label={t(config.label)} />
                    ))}
                  </Tabs>
                </Box>

                {/* Tab 内容 */}
                <Box sx={{ flex: 1, overflow: 'hidden' }}>
                  {subObjectConfigs.map(config => {
                    if (activeTab !== subObjectConfigs.indexOf(config)) return null;

                    const subObjectChangeDataFn = createRuleChangeDataFn(config.key);
                    const subObjectData = selectedRule[config.key] || [];

                    // 从缓存的 key 对象中获取动态 key,确保切换 Rule 和数据变化时能实时更新
                    const subObjectDataKey = subObjectDataKeys[config.key];

                    // 创建临时的 getTableListData,返回当前的子对象数据
                    const tempGetTableListData = () => subObjectData;

                    return (
                      <ItemsDialog
                        key={subObjectDataKey}
                        noDialog
                        item={item}
                        open
                        saveLabel={t('Apply')}
                        title=""
                        aria-label={config.label}
                        getTableListData={tempGetTableListData}
                        onSave={() => Promise.resolve()}
                        newTableItems={(_parentItem, _data, changeDataFn, startIndex) => {
                          // 使用 createRuleChangeDataFn 创建的 changeDataFn
                          config.newTableItems(
                            _parentItem,
                            _data,
                            subObjectChangeDataFn,
                            startIndex
                          );
                        }}
                        itemsColumns={config.itemsColumns}
                        addButton={config.addButton}
                        resName={config.label}
                        actions={config.actions}
                        deleteMultipleButtonProps={config.deleteMultipleButtonProps}
                        hideSaveButton
                      />
                    );
                  })}
                </Box>
              </>
            ) : (
              <Box
                sx={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Typography variant="body2" color="textSecondary">
                  {t('Select a rule to edit')}
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      </DialogContent>
    </React.Fragment>
  );

  if (!open && !other.keepMounted && !noDialog) {
    return null;
  }

  if (noDialog) {
    return content;
  }

  return content;
}

/**
 * 扩展的状态常量
 */
export const ITEM_STATUS = {
  AVAILABLE: 'available',
  NEW: 'new',
  MODIFIED: 'modified',
  DELETED: 'deleted',
} as const;
