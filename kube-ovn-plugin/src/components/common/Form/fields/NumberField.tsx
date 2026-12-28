import { Box, FormControl, InputLabel, OutlinedInput, Tooltip } from '@mui/material';
import React from 'react';
import { ValidationMessage } from '../components/ValidationMessage';
import { useFormContext } from '../FormContext';
import { FieldProps } from '../types';

export const NumberField: React.FC<FieldProps> = ({
  field,
  value,
  onChange,
  onBlur,
  error,
  disabled,
  helperText,
  showLabel = true,
}) => {
  const { isMultiRowForm } = useFormContext();
  const inputValue = value === '' ? '' : String(value);
  const displayHelperText = helperText ?? field.helperText;

  return (
    <FormControl
      variant="outlined"
      sx={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        width: field.inputWidth || (isMultiRowForm ? '100%' : '80%'),
        '& .MuiInputBase-root': {
          marginLeft: showLabel ? 2 : 0,
        },
      }}
    >
      {showLabel && (
        <InputLabel
          shrink
          htmlFor={`input-${field.id}`}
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
          <OutlinedInput
            id={`input-${field.id}`}
            value={inputValue}
            onChange={e => {
              const val = e.target.value;
              onChange(val === '' ? '' : Number(val));
            }}
            onBlur={onBlur}
            type="number"
            disabled={disabled || false}
            error={!!error}
            placeholder={field.placeholder}
            size="small"
            sx={{ width: '100%' }}
          />
        </Tooltip>
        <ValidationMessage error={error} />
      </Box>
    </FormControl>
  );
};
