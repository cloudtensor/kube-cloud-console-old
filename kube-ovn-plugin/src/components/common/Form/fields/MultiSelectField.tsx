import {
  Autocomplete,
  Box,
  Checkbox,
  Chip,
  FormControl,
  InputLabel,
  TextField,
  Tooltip,
} from '@mui/material';
import React from 'react';
import { ValidationMessage } from '../components/ValidationMessage';
import { useFormContext } from '../FormContext';
import { FieldProps } from '../types';

export const MultiSelectField: React.FC<FieldProps> = ({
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
  const options = Object.keys(dataSource || {});
  const selectedValues = (value as string[]) || [];

  // Get display value for an option
  const getDisplayValue = (option: string): string => {
    const displayValue = dataSource?.[option];
    return field?.getMenuItemContent
      ? field.getMenuItemContent(option, displayValue)
      : displayValue
      ? `${option} (${displayValue})`
      : option;
  };

  return (
    <FormControl
      sx={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'flex-start',
        width: field.inputWidth || '80%',
        '& .MuiInputBase-root': {
          marginLeft: showLabel ? 2 : 0,
        },
      }}
    >
      {showLabel && (
        <InputLabel
          shrink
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
          <Autocomplete
            multiple
            disableCloseOnSelect
            limitTags={3}
            size="small"
            options={options}
            value={selectedValues}
            onChange={(_event, newValue) => {
              const max = field.maxSelectCount || 5;
              if (newValue.length > max) {
                return;
              }
              onChange(newValue);
            }}
            onBlur={onBlur}
            getOptionLabel={getDisplayValue}
            renderTags={(tagValue, getTagProps) =>
              tagValue.map((option, index) => (
                <Chip
                  key={option}
                  label={getDisplayValue(option)}
                  {...getTagProps({ index })}
                  size="small"
                />
              ))
            }
            renderOption={(props, option, { selected }) => (
              <li {...props}>
                <Checkbox
                  icon={<div />}
                  checkedIcon={<div />}
                  style={{ marginRight: 8 }}
                  checked={selected}
                />
                {getDisplayValue(option)}
              </li>
            )}
            renderInput={params => (
              <TextField
                {...params}
                placeholder={selectedValues.length === 0 ? field.placeholder || '请选择' : ''}
                error={!!error}
              />
            )}
            disabled={disabled}
            sx={{ minWidth: isMultiRowForm ? undefined : 300 }}
          />
        </Tooltip>
        <ValidationMessage error={error} />
      </Box>
    </FormControl>
  );
};
