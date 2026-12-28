import { Box, FormControl, InputLabel, MenuItem, Select, Tooltip } from '@mui/material';
import React from 'react';
import { ValidationMessage } from '../components/ValidationMessage';
import { useFormContext } from '../FormContext';
import { FieldProps } from '../types';

export const SelectField: React.FC<FieldProps> = ({
  field,
  value,
  onChange,
  onBlur,
  error,
  disabled,
  helperText,
  resRecord,
  fetchedDataCache,
  formValues,
  showLabel = true,
}) => {
  const { isMultiRowForm } = useFormContext();
  const displayHelperText = helperText ?? field.helperText;

  console.log('test 321 MultiRowFormEditorV2 SelectField 001 :', field);

  const getSelectDataSource = (): Record<string, any> | null => {
    if (field.inputType === 'select') {
      const realResKey = field.dependsOn ? (formValues?.[field.dependsOn] as string) : field.resKey;
      return resRecord?.[realResKey] || null;
    } else if (field.inputType === 'selectFetch') {
      let cacheKey = field.dependsOn
        ? (formValues?.[field.dependsOn] as string)
        : field.resKey || field.id;
      if (field.fetchDataKey) {
        cacheKey += field.fetchDataKey;
      }
      return fetchedDataCache?.[cacheKey] || null;
    }
    return null;
  };

  const dataSource = getSelectDataSource();

  // Render select options
  const renderSelectContent = () => {
    return dataSource && Object.keys(dataSource).length > 0 ? (
      Object.entries(dataSource).map(([k, v], index) => (
        <MenuItem key={index} value={k}>
          {field?.getMenuItemContent ? field.getMenuItemContent(k, v) : `${k} (${v})`}
        </MenuItem>
      ))
    ) : (
      <MenuItem disabled key="no-options">
        <em>No options available</em>
      </MenuItem>
    );
  };

  return (
    <FormControl
      sx={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'flex-start',
        width: field.inputWidth || (isMultiRowForm ? '100%' : '80%'),
        '& .MuiInputBase-root': {
          marginLeft: showLabel ? 2 : 0,
        },
      }}
    >
      {showLabel && (
        <InputLabel
          shrink
          htmlFor={`select-${field.id}`}
          sx={{
            position: 'static',
            transform: 'none',
            marginRight: 2,
            flexShrink: 0,
            minWidth: 120,
          }}
        >
          {field.label}
          {field.required && <span style={{ color: 'red' }}> *</span>}
        </InputLabel>
      )}
      <Box sx={{ position: 'relative', flex: 1 }}>
        <Tooltip title={displayHelperText || ''} arrow placement="top">
          <Select
            value={value || ''}
            onChange={e => onChange(e.target.value)}
            onBlur={onBlur}
            required={field.required}
            disabled={disabled}
            size="small"
            inputProps={{
              name: field.id,
              id: `select-${field.id}`,
            }}
            fullWidth={isMultiRowForm}
            sx={{ minWidth: isMultiRowForm ? undefined : 300 }}
          >
            {renderSelectContent()}
          </Select>
        </Tooltip>
        <ValidationMessage error={error} />
      </Box>
    </FormControl>
  );
};
