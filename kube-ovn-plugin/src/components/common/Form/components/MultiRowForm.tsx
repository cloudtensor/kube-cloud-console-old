import { Icon } from '@iconify/react';
import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { Alert, Box, Button, Grid, Typography } from '@mui/material';
import { forwardRef, useCallback, useImperativeHandle } from 'react';
import { FormContext } from '../FormContext';
import { useMultiRowForm } from '../hooks/useMultiRowForm';
import { MultiRowFormProps, RowRecord } from '../types-multirow';
import { RowRenderer } from './RowRenderer';

/**
 * MultiRowForm component for managing multiple rows of form fields
 *
 * This component provides:
 * - Dynamic row addition/removal
 * - Field-level validation
 * - Duplicate detection
 * - Support for all field types (text, select, selectFetch, multiSelect, etc.)
 * - Reuses FieldFactory for consistent rendering
 * - Auto-display errors on validation
 *
 * @example
 * ```tsx
 * const fields: InputFieldConfig[] = [
 *   { id: 'name', label: 'Name', type: 'text', required: true },
 *   { id: 'age', label: 'Age', type: 'number' },
 * ];
 *
 * <MultiRowForm
 *   fields={fields}
 *   initialRows={[{ id: '1', name: 'John', age: 30 }]}
 *   onConfirm={(rows) => console.log(rows)}
 * />
 * ```
 */
const MultiRowForm = forwardRef<any, MultiRowFormProps>(
  (
    {
      fields,
      initialRows,
      defaultRow,
      behavior = {},
      duplicateConfig,
      outputConfig,
      resRecord,
      fetchedDataCache,
      onChange,
      onConfirm,
      validateRow,
      validateAll,
    },
    ref
  ) => {
    const { t } = useTranslation('kube-ovn-plugin');

    const {
      rows,
      duplicates,
      addRow,
      removeRow,
      validateAllRows,
      getRowProps,
      isFieldDynamicallyDisabled,
      getDynamicHelperText,
    } = useMultiRowForm(fields, initialRows, {
      minRows: behavior.minRows ?? 1,
      maxRows: behavior.maxRows,
      defaultRow,
      duplicateConfig,
      validateRow,
      validateAll,
      onChange,
    });

    console.log('test 321 MultiRowFormEditorV2 MultiRowForm 001 :');

    // Process output data according to outputConfig
    const processOutput = useCallback(
      (data: RowRecord[]): RowRecord[] => {
        let output = [...data];

        // Exclude fields
        if (outputConfig?.excludeFields) {
          output = output.map(row => {
            const newRow = { ...row };
            outputConfig.excludeFields!.forEach(key => delete newRow[key]);
            return newRow;
          });
        }

        // Rename fields
        if (outputConfig?.renameFields) {
          output = output.map(row => {
            const newRow: RowRecord = { id: row.id };
            Object.keys(row).forEach(key => {
              const newKey = outputConfig.renameFields?.[key] || key;
              newRow[newKey] = row[key];
            });
            return newRow;
          });
        }

        // Custom transform
        if (outputConfig?.transform) {
          output = outputConfig.transform(output);
        }

        return output;
      },
      [outputConfig]
    );

    const handleConfirm = () => {
      console.log('test 321 MultiRowFormEditorV2 handleConfirm 001 :');
      if (validateAllRows()) {
        console.log('test 321 MultiRowFormEditorV2 handleConfirm 002 :');
        const processedData = processOutput(rows);
        console.log('test 321 MultiRowFormEditorV2 handleConfirm 003 :', processedData);
        onConfirm?.(processedData);
      }
    };

    // Expose handleConfirm method for parent component (MultiRowFormEditorV2)
    useImperativeHandle(ref, () => ({
      handleConfirm,
    }));

    console.log('test 321 MultiRowFormEditorV2 MultiRowForm 002 :');

    /**
     * Header row component - displays all field labels
     * Labels are centered and aligned with the input fields below
     */
    const HeaderRow = () => (
      <Grid
        container
        spacing={2}
        wrap="nowrap"
        sx={{
          pb: 1,
          borderBottom: '2px solid #e0e0e0',
          mb: 2,
        }}
      >
        {fields.map(field => {
          const xs = field.gridXs ?? 12;
          const sm = field.gridSm ?? xs;
          const md = field.gridMd ?? 12;
          return (
            <Grid
              item
              key={field.id}
              hidden={field?.hidden || false}
              sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                minWidth: 0,
                flex: `${sm} 1 0%`,
              }}
            >
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                {field.label}
                {field.required && <span style={{ color: 'red' }}> *</span>}
              </Typography>
            </Grid>
          );
        })}
        {/* Empty cell for remove button column alignment */}
        <Grid item xs="auto" />
      </Grid>
    );

    return (
      <FormContext.Provider value={{ isMultiRowForm: true }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            minHeight: 0,
            overflow: 'auto',
          }}
        >
          {/* Duplicate warning */}
          {duplicates.size > 0 && (
            <Box sx={{ mb: 2 }}>
              <Alert severity="warning">
                {duplicateConfig?.message || t('Duplicate rows detected. Please check your data.')}
              </Alert>
            </Box>
          )}

          {/* Rows */}
          <Box sx={{ flex: 1, overflow: 'auto' }}>
            {/* Header row with all field labels */}
            <HeaderRow />

            {rows.map((row, index) => {
              const props = getRowProps(row.id);
              if (!props.row) return null;

              const isDuplicate = duplicates.has(row.id);

              return (
                <Box key={row.id}>
                  {/* Row number label - only show duplicate warning */}
                  {isDuplicate && (
                    <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 500 }} color="warning">
                      ({t('Duplicate')})
                    </Typography>
                  )}

                  <RowRenderer
                    rowId={row.id}
                    fields={fields}
                    values={props.row}
                    errors={props.errors}
                    touched={props.touched}
                    onChange={props.handleChange}
                    onBlur={props.handleBlur}
                    canRemove={rows.length <= (behavior.minRows ?? 1)}
                    onRemove={() => removeRow(row.id)}
                    resRecord={resRecord}
                    fetchedDataCache={fetchedDataCache}
                    removeButtonText={behavior.removeButtonText}
                    allRows={rows}
                    isFieldDynamicallyDisabled={isFieldDynamicallyDisabled}
                    getDynamicHelperText={getDynamicHelperText}
                    showLabel={false}
                  />
                </Box>
              );
            })}
          </Box>

          {/* Action buttons */}
          <Box
            sx={{
              flex: '0 0 auto',
              display: 'flex',
              gap: 2,
              mt: 2,
              pt: 2,
              borderTop: '1px solid #e0e0e0',
            }}
          >
            {behavior.showAddButton !== false && (
              <Button
                variant="outlined"
                startIcon={<Icon icon="mdi:add" />}
                onClick={addRow}
                disabled={behavior.maxRows !== undefined && rows.length >= behavior.maxRows}
              >
                {behavior.addButtonText || t('Add Row')}
              </Button>
            )}
          </Box>
        </Box>
      </FormContext.Provider>
    );
  }
);

MultiRowForm.displayName = 'MultiRowForm';

export default MultiRowForm;
