import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { useSelectedClusters } from '@kinvolk/headlamp-plugin/lib/k8s';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useTheme } from '@mui/material/styles';
import { useState } from 'react';
import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from 'react/jsx-runtime';

export function ClusterGroupErrorMessage({ errors }) {
  if (!errors || errors?.length === 0) {
    return null;
  }
  return errors.map((error, i) => _jsx(ErrorMessage, { error: error }, error.stack ?? i));
}

function ErrorMessage({ error }) {
  const theme = useTheme();
  const { t } = useTranslation('kube-ovn-plugin');
  const showClusterName = useSelectedClusters().length > 1;
  const [showMessage, setShowMessage] = useState(false);
  const defaultTitle = t('Failed to load resources');
  const forbiddenTitle = t("You don't have permissions to view this resource");
  const notFoundTitile = t('Resource not found');
  const isForbidden = error.status === 403;
  let title = defaultTitle;
  if (error.status === 404) {
    title = notFoundTitile;
  } else if (isForbidden) {
    title = forbiddenTitle;
  }
  const severity = isForbidden ? 'info' : 'warning';
  return _jsxs(Alert, {
    severity: severity,
    sx: { mb: 1 },
    action: _jsx(Button, {
      size: 'small',
      color: severity,
      onClick: () => setShowMessage(it => !it),
      sx: { whiteSpace: 'nowrap' },
      children: showMessage ? t('Hide details') : t('Show details'),
    }),
    children: [
      _jsx(AlertTitle, {
        sx: {
          mb: showMessage ? undefined : 0,
          color: theme.palette.text.primary,
        },
        children: title,
      }),
      showMessage &&
        _jsxs(_Fragment, {
          children: [
            showClusterName ? _jsxs(Box, { children: ['Cluster: ', error.cluster] }) : null,
            error.message,
          ],
        }),
    ],
  });
}
