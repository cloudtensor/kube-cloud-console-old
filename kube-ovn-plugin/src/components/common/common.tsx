import { clusterAction } from '@kinvolk/headlamp-plugin/lib';
import { DateLabel } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import React from 'react';

export const resAge = (t: any) => ({
  label: t('Age'),
  getValue: resource => {
    return -new Date(resource.metadata.creationTimestamp).getTime();
  },
  render: resource => {
    return <DateLabel date={resource.metadata.creationTimestamp} format="mini" />;
  },
  cellProps: { align: 'right' },
  gridTemplate: 'min-content',
});

export interface InfoCardField {
  label: string;
  value: string | number | React.ReactNode;
  chip?: boolean;
  chipColor?: 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
}

export interface InfoCardProps {
  title: string;
  subtitle?: string;
  fields: InfoCardField[];
  actions?: React.ReactNode[];
  statusRatio?: number;
}

export function InfoCard({ title, subtitle, fields, actions, statusRatio }: InfoCardProps) {
  const getStatusColor = (ratio: number | undefined) => {
    if (ratio === undefined) return undefined;
    if (ratio > 80) return 'error.main';
    if (ratio > 50) return 'warning.main';
    return 'success.main';
  };

  const statusColor = getStatusColor(statusRatio);

  return (
    <Card variant="outlined" sx={{ mb: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'stretch' }}>
        {statusColor && (
          <Box
            sx={{
              width: 4,
              bgcolor: statusColor,
              borderRadius: '4px 0 0 4px',
            }}
          />
        )}
        <CardContent
          sx={{
            flex: 1,
            py: 1.5,
            '&:last-child': { pb: 1.5 },
            width: '100%',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 2,
            }}
          >
            <Box sx={{ minWidth: 0, flex: '1 1 auto' }}>
              <Typography variant="subtitle2" fontWeight="medium" noWrap>
                {title}
              </Typography>
              {subtitle && (
                <Typography variant="caption" color="text.secondary" display="block" noWrap>
                  {subtitle}
                </Typography>
              )}
            </Box>
            <Box
              sx={{
                display: 'flex',
                gap: 1,
                alignItems: 'center',
                flexWrap: 'wrap',
                flexShrink: 0,
              }}
            >
              {fields.map((field, index) =>
                field.chip ? (
                  <Chip
                    key={index}
                    size="small"
                    label={`${field.label}: ${field.value}`}
                    color={field.chipColor || 'default'}
                    variant="outlined"
                  />
                ) : (
                  <Typography key={index} variant="body2" sx={{ whiteSpace: 'nowrap' }}>
                    {field.label}: {field.value}
                  </Typography>
                )
              )}
              {actions &&
                actions.map((action, index) => (
                  <React.Fragment key={index}>{action}</React.Fragment>
                ))}
            </Box>
          </Box>
        </CardContent>
      </Box>
    </Card>
  );
}

export interface AsyncActionOptions {
  startMessage: string;
  successMessage: string;
  errorMessage: string;
  cancelledMessage?: string;
  startUrl?: string;
  successUrl?: string;
  errorUrl?: string;
  cancelUrl?: string;
}

export function asyncAction(
  callback: () => Promise<void>,
  options: AsyncActionOptions
): void {
  clusterAction(
    async () => {
      await callback();
    },
    {
      startMessage: options.startMessage,
      successMessage: options.successMessage,
      errorMessage: options.errorMessage,
      cancelledMessage: options.cancelledMessage,
      startUrl: options.startUrl,
      successUrl: options.successUrl,
      errorUrl: options.errorUrl,
      cancelUrl: options.cancelUrl,
    }
  );
}

export interface ConfirmAsyncActionOptions extends AsyncActionOptions {
  confirmMessage: string;
}

export function confirmAsyncAction(
  callback: () => Promise<void>,
  options: ConfirmAsyncActionOptions
): void {
  if (window.confirm(options.confirmMessage)) {
    asyncAction(callback, options);
  }
}
