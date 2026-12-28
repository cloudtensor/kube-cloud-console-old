import { CallbackActionOptions, useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { ConfirmDialog } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import ActionButton, {
  ButtonStyle,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import { Button, IconButton, TextField, Typography } from '@mui/material';
import FormControl from '@mui/material/FormControl';
import Grid from '@mui/material/Grid';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import React from 'react';

interface AddButtonProps {
  item?: KubeObject;
  options?: CallbackActionOptions;
  buttonStyle?: ButtonStyle;
  afterConfirm?: (...args: any[]) => void;
  resName?: string;
}

interface RouteRecord {
  id: string;
  routePolicy: string;
  routeCidr: string;
  routeNextHopIP: string;
}

interface ValidationErrors {
  routePolicy?: string;
  routeCidr?: string;
  routeNextHopIP?: string;
}

export function AddRouteButton(props: AddButtonProps) {
  const { afterConfirm, resName } = props;
  const [openAlert, setOpenAlert] = React.useState(false);
  const { t } = useTranslation('kube-ovn-plugin');

  const [routes, setRoutes] = React.useState<RouteRecord[]>([
    { id: '1', routePolicy: 'policyDst', routeCidr: '', routeNextHopIP: '' },
  ]);
  const [errors, setErrors] = React.useState<Record<string, ValidationErrors>>({});
  const [duplicates, setDuplicates] = React.useState<Set<string>>(new Set());
  const [hasValidationError, setHasValidationError] = React.useState(false);

  // 验证CIDR格式 (网段)
  const isValidCidr = (cidr: string): boolean => {
    const cidrRegex =
      /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)(\/([0-9]|[1-2][0-9]|3[0-2]))$/;
    return cidrRegex.test(cidr);
  };

  // 验证IP格式
  const isValidIP = (ip: string): boolean => {
    const ipRegex =
      /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    return ipRegex.test(ip);
  };

  // 验证单条记录
  const validateRecord = (record: RouteRecord): ValidationErrors => {
    const newErrors: ValidationErrors = {};

    if (!record.routePolicy) {
      newErrors.routePolicy = t('Route policy is required');
    }

    if (!record.routeCidr) {
      newErrors.routeCidr = t('Route CIDR is required');
    } else if (!isValidCidr(record.routeCidr)) {
      newErrors.routeCidr = t('Invalid CIDR format (e.g., 192.168.1.0/24)');
    }

    if (!record.routeNextHopIP) {
      newErrors.routeNextHopIP = t('Route next hop IP is required');
    } else if (!isValidIP(record.routeNextHopIP)) {
      newErrors.routeNextHopIP = t('Invalid IP format (e.g., 192.168.1.1)');
    }

    return newErrors;
  };

  // 验证所有记录并检查重复
  const validateAllRecords = (): boolean => {
    const newErrors: Record<string, ValidationErrors> = {};
    const recordMap = new Map<string, string[]>();

    routes.forEach(record => {
      newErrors[record.id] = validateRecord(record);

      // 构建唯一键
      const uniqueKey = `${record.routePolicy}|${record.routeCidr}|${record.routeNextHopIP}`;
      if (!recordMap.has(uniqueKey)) {
        recordMap.set(uniqueKey, []);
      }
      recordMap.get(uniqueKey)!.push(record.id);
    });

    // 标记重复的记录
    const duplicateIds = new Set<string>();
    recordMap.forEach(ids => {
      if (ids.length > 1) {
        ids.forEach(id => duplicateIds.add(id));
      }
    });
    setDuplicates(duplicateIds);
    setErrors(newErrors);

    // 检查是否有错误
    const hasErrors = Object.values(newErrors).some(err => Object.keys(err).length > 0);

    return !hasErrors && duplicateIds.size === 0;
  };

  // 添加新记录
  const addRouteRecord = () => {
    const newId = String(routes.length + 1);
    setRoutes([
      ...routes,
      { id: newId, routePolicy: 'policyDst', routeCidr: '', routeNextHopIP: '' },
    ]);
  };

  // 删除记录
  const removeRouteRecord = (id: string) => {
    if (routes.length > 1) {
      setRoutes(routes.filter(route => route.id !== id));
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[id];
        return newErrors;
      });
    }
  };

  // 更新记录字段
  const updateRouteField = (id: string, field: keyof RouteRecord, value: string) => {
    setRoutes(routes.map(route => (route.id === id ? { ...route, [field]: value } : route)));
    // 清除该字段的错误
    setErrors(prev => ({
      ...prev,
      [id]: {
        ...(prev[id] || {}),
        [field === 'routeCidr'
          ? 'routeCidr'
          : field === 'routeNextHopIP'
          ? 'routeNextHopIP'
          : 'routePolicy']: undefined,
      },
    }));
  };

  // 处理确认添加
  const handleConfirm = () => {
    const isValid = validateAllRecords();

    if (isValid) {
      const routeList = routes.map(route => ({
        policy: route.routePolicy,
        cidr: route.routeCidr,
        nextHopIP: route.routeNextHopIP,
      }));

      console.log('Routes to add:', routeList);

      if (afterConfirm) {
        afterConfirm(routeList);
      }
      setOpenAlert(false);
      setHasValidationError(false);
    } else {
      setHasValidationError(true);
      setOpenAlert(true);
    }
  };

  // 重置对话框状态
  const handleDialogClose = () => {
    setOpenAlert(false);
    setRoutes([{ id: '1', routePolicy: 'policyDst', routeCidr: '', routeNextHopIP: '' }]);
    setErrors({});
    setDuplicates(new Set());
    setHasValidationError(false);
  };

  return (
    <>
      <ActionButton
        color="primary"
        description={t('Add {{ resName }}', { resName })}
        onClick={() => {
          setOpenAlert(true);
        }}
        icon={'mdi:plus-circle'}
      />
      <ConfirmDialog
        open={openAlert}
        title={t('Add {{ resName }}', { resName })}
        description={
          <Grid container direction="column" spacing={1}>
            <Grid item>
              <Typography variant="subtitle2">
                {t('Add resource {{ resName }}', { resName })}
              </Typography>
            </Grid>
            {routes.map(route => (
              <Grid
                item
                key={route.id}
                sx={{
                  p: 1.5,
                  border: duplicates.has(route.id) ? '2px solid #f44336' : '1px solid #e0e0e0',
                  borderRadius: 0.5,
                  bgcolor: duplicates.has(route.id) ? '#fff5f5' : 'inherit',
                }}
              >
                {duplicates.has(route.id) && (
                  <Typography color="error" variant="caption" sx={{ display: 'block', mb: 0.5 }}>
                    {t('Duplicate record')}
                  </Typography>
                )}
                <Grid container spacing={1.5} alignItems="center">
                  <Grid item xs={3}>
                    <FormControl fullWidth size="small" error={!!errors[route.id]?.routePolicy}>
                      <InputLabel>{t('Route Policy')}</InputLabel>
                      <Select
                        value={route.routePolicy || 'policyDst'}
                        label={t('Route Policy')}
                        onChange={e => updateRouteField(route.id, 'routePolicy', e.target.value)}
                      >
                        <MenuItem value="policyDst">policyDst</MenuItem>
                        <MenuItem value="policySrc">policySrc</MenuItem>
                      </Select>
                    </FormControl>
                    {errors[route.id]?.routePolicy && (
                      <Typography variant="caption" color="error" sx={{ mt: 0.5 }}>
                        {errors[route.id]?.routePolicy}
                      </Typography>
                    )}
                  </Grid>
                  <Grid item xs={3.5}>
                    <TextField
                      fullWidth
                      label={t('Route CIDR')}
                      value={route.routeCidr}
                      onChange={e => updateRouteField(route.id, 'routeCidr', e.target.value)}
                      error={!!errors[route.id]?.routeCidr}
                      helperText={errors[route.id]?.routeCidr}
                      variant="outlined"
                      size="small"
                      placeholder="192.168.1.0/24"
                    />
                  </Grid>
                  <Grid item xs={3.5}>
                    <TextField
                      fullWidth
                      label={t('Route Next Hop IP')}
                      value={route.routeNextHopIP}
                      onChange={e => updateRouteField(route.id, 'routeNextHopIP', e.target.value)}
                      error={!!errors[route.id]?.routeNextHopIP}
                      helperText={errors[route.id]?.routeNextHopIP}
                      variant="outlined"
                      size="small"
                      placeholder="192.168.1.1"
                    />
                  </Grid>
                  <Grid item xs={2}>
                    <IconButton
                      onClick={() => removeRouteRecord(route.id)}
                      disabled={routes.length === 1}
                      color="error"
                      size="small"
                    >
                      <span style={{ fontSize: '18px', lineHeight: 1 }}>✕</span>
                    </IconButton>
                  </Grid>
                </Grid>
              </Grid>
            ))}
            <Grid item>
              <Button
                startIcon={<span style={{ fontSize: '18px', lineHeight: 1 }}>+</span>}
                onClick={addRouteRecord}
                variant="outlined"
                size="small"
              >
                {t('Add Another Route')}
              </Button>
            </Grid>
            {hasValidationError && (
              <Grid item>
                <Typography variant="caption" color="error">
                  {t('Please fix the errors before submitting.')}
                </Typography>
              </Grid>
            )}
          </Grid>
        }
        handleClose={handleDialogClose}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Add')}
        onConfirm={() => {
          handleConfirm();
        }}
      />
    </>
  );
}
