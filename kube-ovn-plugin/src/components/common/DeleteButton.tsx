import { clusterAction } from '@kinvolk/headlamp-plugin/lib';
import { ConfirmDialog } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import ActionButton, {
  ButtonStyle,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import React from 'react';

interface DeleteButtonProps {
  t?: any;
  item?: KubeObject;
  buttonStyle?: ButtonStyle;
  afterConfirm?: () => void;
}

export default function DeleteButton(props: DeleteButtonProps) {
  const { t, item, buttonStyle, afterConfirm } = props;
  const [openAlert, setOpenAlert] = React.useState(false);
  const [forceDelete, setForceDelete] = React.useState(false);

  const deleteFunc = React.useCallback(() => {
    if (!item) {
      return;
    }
    const callback = item!.delete;
    const itemName = item!.metadata.name;

    callback &&
      clusterAction(callback.bind(item), {
        callbackArgs: [forceDelete],
        startMessage: t('Deleting item {{ itemName }}…', { itemName }),
        cancelledMessage: t('Cancelled deletion of {{ itemName }}.', { itemName }),
        successMessage: t('Deleted item {{ itemName }}.', { itemName }),
        errorMessage: t('Error deleting item {{ itemName }}.', { itemName }),
        startUrl: item!.getListLink(),
        errorUrl: item!.getListLink(),
      });
  }, [item, forceDelete]);

  if (!item) {
    return null;
  }

  return (
    <>
      <ActionButton
        description={t('Delete')}
        buttonStyle={buttonStyle}
        onClick={() => {
          setOpenAlert(true);
        }}
        icon="mdi:delete-variant"
      />

      <ConfirmDialog
        open={openAlert}
        title={t('Delete item')}
        description={
          <Grid container direction="column">
            <Grid item>
              {t('Are you sure you want to delete item {{ itemName }}?', {
                itemName: item.metadata.name,
              })}
            </Grid>
            {
              <Grid item sx={{ mt: 1 }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={forceDelete}
                      onChange={() => setForceDelete(!forceDelete)}
                      name="forceDelete"
                    />
                  }
                  label={t('Force Delete')}
                />
              </Grid>
            }
          </Grid>
        }
        handleClose={() => setOpenAlert(false)}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Delete')}
        onConfirm={() => {
          deleteFunc();
          if (afterConfirm) {
            afterConfirm();
          }
        }}
      />
    </>
  );
}
