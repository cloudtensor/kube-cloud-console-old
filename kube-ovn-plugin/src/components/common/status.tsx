import { Icon } from '@iconify/react';
import { LightTooltip } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import React from 'react';

// 状态类型
export type KubeStatusType = 'success' | 'normal' | 'normal-1' | 'warning' | 'error' | 'unknown';

// 状态信息
export interface KubeStatusInfo {
  status: KubeStatusType;
  reason: string;
  message?: string;
}

// 状态点样式
export type DotStyle = 'none' | 'small' | 'medium' | 'large';

// 组件 Props
export interface KubeStatusDisplayProps {
  // 资源 JSON 对象
  resource: any;

  // 获取状态的函数
  getStatus: (resource: any) => KubeStatusInfo;

  // 获取 Tooltip 内容的函数（可选）
  getTooltip?: (resource: any, statusInfo: KubeStatusInfo) => string | React.ReactNode;

  // 状态点样式（可选）
  dotStyle?: DotStyle;

  // 是否显示警告图标（warning/error 状态）
  showWarningIcon?: boolean;

  // 自定义状态文字（可选）
  label?: string;
}

// 状态点大小映射
const dotSizes: Record<DotStyle, string> = {
  none: '0',
  small: '0.75rem',
  medium: '1rem',
  large: '1.25rem',
};

// 状态点颜色映射
const dotColorMap: Record<KubeStatusType, string> = {
  success: '#027608',
  normal: '#0252ad',
  'normal-1': '#292828',
  warning: '#b55c03',
  error: '#b10303',
  unknown: '#757575',
};

// 通用状态展示组件
export function KubeStatusDisplay({
  resource,
  getStatus,
  getTooltip,
  dotStyle = 'medium',
  showWarningIcon = true,
  label,
}: KubeStatusDisplayProps) {
  // 获取状态信息，异常时返回 unknown
  let statusInfo: KubeStatusInfo;
  try {
    statusInfo = getStatus(resource);
  } catch (error) {
    console.error('Error getting status:', error);
    statusInfo = {
      status: 'unknown',
      reason: 'Unknown',
      message: 'Failed to get status',
    };
  }

  const { status, reason, message } = statusInfo;

  // 状态点大小
  const dotSize = dotSizes[dotStyle];

  // Tooltip 内容
  const tooltipContent = getTooltip ? getTooltip(resource, statusInfo) : message || reason;

  return (
    <LightTooltip title={tooltipContent} interactive={!!message}>
      <Box display="inline-flex" alignItems="center">
        <Typography
          component="span"
          sx={{
            border: '1px solid',
            borderColor: status === 'unknown' ? '#e0e0e0' : 'transparent',
            backgroundColor: status === 'unknown' ? '#f5f5f5' : dotColorMap[status],
            color: status === 'unknown' ? '#212121' : '#ffffff',
            fontSize: '0.875rem',
            px: 1,
            py: 0.5,
            display: 'inline-flex',
            whiteSpace: 'nowrap',
            alignItems: 'center',
            gap: '0.25rem',
            borderRadius: '4px',
          }}
        >
          {(status === 'warning' || status === 'error') && showWarningIcon && (
            <Icon icon="mdi:alert-outline" width="1.2rem" height="1.2rem" />
          )}
          {label || reason}
        </Typography>
        {dotStyle !== 'none' && (
          <Icon
            icon="mdi:circle"
            width={dotSize}
            height={dotSize}
            style={{ color: dotColorMap[status], marginLeft: '0.5rem' }}
          />
        )}
      </Box>
    </LightTooltip>
  );
}

// ==================== 常见资源的状态获取函数 ====================

// Pod 状态获取
export function getPodStatus(pod: any): KubeStatusInfo {
  const phase = pod.status?.phase;
  let status: KubeStatusType = 'unknown';
  let reason = phase || 'Unknown';

  const readyCondition = pod.status?.conditions?.find(c => c.type === 'Ready');

  if (phase === 'Failed') {
    status = 'error';
  } else if (phase === 'Succeeded') {
    status = 'normal'; // 已完成，用蓝色
    reason = 'Succeeded';
  } else if (phase === 'Running') {
    if (readyCondition?.status === 'True') {
      status = 'success'; // 运行中，用绿色
    } else {
      status = 'warning';
      reason = readyCondition?.reason || 'Not Ready';
    }
  } else if (phase === 'Pending') {
    status = 'warning';
  }

  return {
    status,
    reason,
    message: pod.getDetailedStatus?.()?.message,
  };
}

// Node 状态获取
export function getNodeStatus(node: any): KubeStatusInfo {
  const readyCondition = node.status?.conditions?.find(c => c.type === 'Ready');
  const isReady = readyCondition?.status === 'True';

  return {
    status: isReady ? 'success' : 'error',
    reason: isReady ? 'Ready' : readyCondition?.reason || 'NotReady',
    message: readyCondition?.message,
  };
}

// PV 状态获取
export function getPVStatus(pv: any): KubeStatusInfo {
  const phase = pv.status?.phase;
  const statusMap: Record<string, KubeStatusType> = {
    Bound: 'success',
    Available: 'normal',
    Released: 'warning',
    Pending: 'warning',
    Failed: 'error',
  };

  return {
    status: statusMap[phase] || 'unknown',
    reason: phase || 'Unknown',
  };
}

// PVC 状态获取
export function getPVCStatus(pvc: any): KubeStatusInfo {
  const phase = pvc.status?.phase;
  const statusMap: Record<string, KubeStatusType> = {
    Bound: 'success',
    Pending: 'warning',
    Lost: 'error',
  };

  return {
    status: statusMap[phase] || 'unknown',
    reason: phase || 'Unknown',
    message: pvc.status?.message,
  };
}

// Deployment 状态获取
export function getDeploymentStatus(deployment: any): KubeStatusInfo {
  const conditions = deployment.status?.conditions || [];
  const availableCondition = conditions.find(c => c.type === 'Available');
  const progressingCondition = conditions.find(c => c.type === 'Progressing');

  const replicas = deployment.spec?.replicas || 0;
  const availableReplicas = deployment.status?.availableReplicas || 0;
  const updatedReplicas = deployment.status?.updatedReplicas || 0;

  let status: KubeStatusType = 'unknown';
  let reason = 'Unknown';

  if (availableReplicas === replicas && updatedReplicas === replicas) {
    status = 'success';
    reason = 'Available';
  } else if (progressingCondition?.status === 'True') {
    status = 'normal';
    reason = 'Progressing';
  } else {
    status = 'warning';
    reason = 'Not Ready';
  }

  return {
    status,
    reason,
    message: availableCondition?.message || progressingCondition?.message,
  };
}

// Service 状态获取
export function getServiceStatus(service: any): KubeStatusInfo {
  const type = service.spec?.type;
  const conditions = service.status?.conditions || [];
  const loadBalancer = service.status?.loadBalancer;

  let status: KubeStatusType = 'normal';
  let reason = type || 'ClusterIP';

  if (type === 'LoadBalancer') {
    const hasIngress = loadBalancer?.ingress && loadBalancer.ingress.length > 0;
    if (hasIngress) {
      status = 'success';
      reason = 'LoadBalancer';
    } else {
      status = 'warning';
      reason = 'Provisioning';
    }
  }

  return {
    status,
    reason,
    message: conditions[0]?.message,
  };
}

// Job 状态获取
export function getJobStatus(job: any): KubeStatusInfo {
  const conditions = job.status?.conditions || [];
  const active = job.status?.active || 0;
  const succeeded = job.status?.succeeded || 0;
  const failed = job.status?.failed || 0;

  let status: KubeStatusType = 'unknown';
  let reason = 'Unknown';

  const completeCondition = conditions.find(c => c.type === 'Complete');
  const failedCondition = conditions.find(c => c.type === 'Failed');

  if (completeCondition?.status === 'True') {
    status = 'normal';
    reason = 'Complete';
  } else if (failedCondition?.status === 'True') {
    status = 'error';
    reason = failedCondition.reason || 'Failed';
  } else if (active > 0) {
    status = 'success';
    reason = 'Running';
  } else if (failed > 0) {
    status = 'warning';
    reason = 'Failed';
  }

  return {
    status,
    reason,
    message: completeCondition?.message || failedCondition?.message,
  };
}

// ==================== Tooltip 获取函数示例 ====================

// Pod Tooltip
export function getPodTooltip(pod: any, statusInfo: KubeStatusInfo): React.ReactNode {
  const detailedStatus = pod.getDetailedStatus?.();
  const containerStatuses = pod.status?.containerStatuses || [];

  const lines: string[] = [];

  if (detailedStatus?.message) {
    lines.push(`Message: ${detailedStatus.message}`);
  }

  if (containerStatuses.length > 0) {
    lines.push('');
    lines.push('Containers:');
    containerStatuses.forEach((cs: any, i: number) => {
      const state = cs.state || {};
      if (state.running) {
        lines.push(`${i + 1}. ${cs.name}: Running`);
      } else if (state.waiting) {
        lines.push(`${i + 1}. ${cs.name}: Waiting (${state.waiting.reason || '-'})`);
      } else if (state.terminated) {
        lines.push(`${i + 1}. ${cs.name}: Terminated (${state.terminated.reason || '-'})`);
      }
    });
  }

  return <span style={{ whiteSpace: 'pre-line' }}>{lines.join('\n')}</span>;
}

// Node Tooltip
export function getNodeTooltip(node: any, statusInfo: KubeStatusInfo): string {
  const conditions = node.status?.conditions || [];

  const lines: string[] = [`Phase: ${statusInfo.reason}`];

  if (conditions.length > 0) {
    lines.push('\nConditions:');
    conditions.forEach((c: any) => {
      lines.push(`  ${c.type}: ${c.status}`);
      if (c.message) {
        lines.push(`    ${c.message}`);
      }
    });
  }

  return lines.join('\n');
}
