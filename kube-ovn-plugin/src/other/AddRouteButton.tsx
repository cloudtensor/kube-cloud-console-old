import { CallbackActionOptions, clusterAction } from '@kinvolk/headlamp-plugin/lib';
import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { ConfirmDialog } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import ActionButton, {
  ButtonStyle,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import { TextField } from '@mui/material';
// import Checkbox from '@mui/material/Checkbox';
// import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import React from 'react';
import { useLocation } from 'react-router-dom';

interface AddButtonProps {
  item?: KubeObject;
  options?: CallbackActionOptions;
  buttonStyle?: ButtonStyle;
  afterConfirm?: () => void;
  resName: string;
}

export function AddButton(props: AddButtonProps) {
  const { item, options, buttonStyle, afterConfirm, resName } = props;
  const [openAlert, setOpenAlert] = React.useState(false);
  const [forceDelete, setForceDelete] = React.useState(false);
  const location = useLocation();
  const { t } = useTranslation('kube-ovn-plugin');

  const addFunc = React.useCallback(
    () => {
      if (!item) {
        return;
      }

      const callback = item!.delete;

      const itemName = item!.metadata.name;

      callback &&
        clusterAction(callback.bind(item), {
          callbackArgs: [forceDelete],
          startMessage: t('Adding item {{ itemName }}…', { itemName }),
          cancelledMessage: t('Cancelled add of {{ itemName }}.', { itemName }),
          successMessage: t('Added item {{ itemName }}.', { itemName }),
          errorMessage: t('Error deleting item {{ itemName }}.', { itemName }),
          cancelUrl: location.pathname,
          startUrl: item!.getListLink(),
          errorUrl: item!.getListLink(),
          ...options,
        });
    },
    // eslint-disable-next-line
    [item, forceDelete]
  );

  return (
    <>
      <ActionButton
        color="primary"
        description={t('Add {{ resName }}', { resName: resName })}
        onClick={() => {
          setOpenAlert(true);
        }}
        icon={'mdi:plus-circle'}
      />
      <ConfirmDialog
        open={openAlert}
        title={t('Add {{ resName }}', { resName: resName })}
        description={
          <Grid container direction="column">
            <Grid item>{t('Add resource {{ resName }}', { resName: resName })}</Grid>
            {
              <Grid item sx={{ mt: 1 }}>
                <TextField
                  label={'route-policy'}
                  value={'policyDst'}
                  onChange={null}
                  onBlur={null}
                  type={'text'}
                  helperText={''}
                  variant="outlined"
                  size="small"
                />
                <TextField
                  label={'route-cidr'}
                  onChange={null}
                  onBlur={null}
                  type={'text'}
                  helperText={''}
                  variant="outlined"
                  size="small"
                />
                <TextField
                  label={'route-nextHopIP'}
                  onChange={null}
                  onBlur={null}
                  type={'text'}
                  helperText={''}
                  variant="outlined"
                  size="small"
                />
              </Grid>
            }
          </Grid>
        }
        handleClose={() => setOpenAlert(false)}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Add')}
        onConfirm={() => {
          // addFunc();
          if (afterConfirm) {
            afterConfirm();
          }
        }}
      />
    </>
  );
}
