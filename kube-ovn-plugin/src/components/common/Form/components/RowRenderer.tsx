import { Icon } from '@iconify/react';
import { Grid, IconButton, Tooltip } from '@mui/material';
import React from 'react';
import { FieldFactory } from '../fields';
import { RowRendererProps } from '../types-multirow';

/**
 * Component for rendering a single row in the multi-row form
 */
export const RowRenderer: React.FC<RowRendererProps> = ({
  fields,
  values,
  errors,
  touched,
  onChange,
  onBlur,
  canRemove,
  onRemove,
  resRecord,
  fetchedDataCache,
  removeButtonText,
  isFieldDynamicallyDisabled,
  getDynamicHelperText,
  showLabel = true,
}) => {
  console.log('test 321 MultiRowFormEditorV2 RowRenderer 001 :');
  // 调试：检查 fields 和 gridXs 配置
  console.log('test 321 RowRenderer - fields:', fields);
  console.log(
    'test 321 RowRenderer - fields gridXs:',
    fields.map(f => ({ id: f.id, gridXs: f.gridXs, gridSm: f.gridSm, gridMd: f.gridMd }))
  );
  return (
    <Grid
      container
      spacing={2}
      wrap="nowrap"
      sx={{
        p: 2,
        border: '1px solid #e0e0e0',
        borderRadius: 1,
        mb: 1,
        backgroundColor: '#fafafa',
        // 为绝对定位的错误信息预留底部空间
        '& > .MuiGrid-item': {
          paddingBottom: 2,
        },
      }}
    >
      {fields.map(field => {
        const isDynamicDisabled = isFieldDynamicallyDisabled?.(field.id, values) || false;
        const dynamicHelperText = getDynamicHelperText?.(field.id, values);
        const xs = field.gridXs ?? 12;
        const sm = field.gridSm ?? xs;
        const md = field.gridMd ?? 12;
        return (
          <Grid
            item
            key={field.id}
            hidden={field?.hidden || false}
            sx={{
              minWidth: 0,
              flex: `${sm} 1 0%`,
            }}
          >
            {field.inputType === 'selectFetch' && field.FetchDataProvider ? (
              <field.FetchDataProvider
                {...(field.dependsOn && {
                  key: String(values[field.dependsOn]),
                  dependValue: String(values[field.dependsOn]),
                })}
                setResRecord={() => {
                  // TODO: Handle fetched data for multi-row form
                  // This requires extending the hook to support per-row fetched data
                }}
              >
                <FieldFactory
                  field={field}
                  value={values[field.id]}
                  onChange={val => onChange(field.id, val)}
                  onBlur={() => onBlur(field.id)}
                  error={touched[field.id] ? errors[field.id] : undefined}
                  touched={touched[field.id]}
                  disabled={field.disabled || isDynamicDisabled}
                  helperText={dynamicHelperText ?? field.helperText}
                  resRecord={resRecord}
                  fetchedDataCache={fetchedDataCache}
                  formValues={values}
                  showLabel={showLabel}
                />
              </field.FetchDataProvider>
            ) : (
              <FieldFactory
                field={field}
                value={values[field.id]}
                onChange={val => onChange(field.id, val)}
                onBlur={() => onBlur(field.id)}
                error={touched[field.id] ? errors[field.id] : undefined}
                touched={touched[field.id]}
                disabled={field.disabled || isDynamicDisabled}
                helperText={dynamicHelperText ?? field.helperText}
                resRecord={resRecord}
                fetchedDataCache={fetchedDataCache}
                formValues={values}
                showLabel={showLabel}
              />
            )}
          </Grid>
        );
      })}

      {/* Remove button */}
      <Grid item xs="auto" sx={{ display: 'flex', alignItems: 'center' }}>
        <Tooltip title={removeButtonText || 'Remove row'}>
          <IconButton onClick={onRemove} disabled={canRemove} color="error" size="small">
            <Icon icon="mdi:delete" />
          </IconButton>
        </Tooltip>
      </Grid>
    </Grid>
  );
};
