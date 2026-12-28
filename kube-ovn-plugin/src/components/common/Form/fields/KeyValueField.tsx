import { Box, FormControl, InputLabel, OutlinedInput, Tooltip } from '@mui/material';
import React from 'react';
import { ValidationMessage } from '../components/ValidationMessage';
import { FieldProps } from '../types';

export const KeyValueField: React.FC<FieldProps> = ({
  field,
  value,
  onChange,
  onBlur,
  error,
  disabled,
  helperText,
  showLabel = true,
}) => {
  const separator = field.keyValueObjectConfig?.keyValueSeparator ?? '=';
  const displayHelperText = helperText ?? field.helperText ?? `Format: key${separator}value`;

  return (
    <FormControl
      variant="outlined"
      sx={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        width: field.inputWidth || '80%',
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
        <Tooltip title={displayHelperText} arrow placement="top">
          <OutlinedInput
            id={`input-${field.id}`}
            value={String(value || '')}
            onChange={e => onChange(e.target.value)}
            onBlur={onBlur}
            disabled={disabled || false}
            error={!!error}
            placeholder={`key${separator}value`}
            size="small"
            sx={{ width: '100%' }}
          />
        </Tooltip>
        <ValidationMessage error={error} />
      </Box>
    </FormControl>
  );
};
