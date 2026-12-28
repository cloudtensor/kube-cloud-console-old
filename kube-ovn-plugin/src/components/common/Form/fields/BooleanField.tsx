import { Box, FormControl, InputLabel, Select, Tooltip } from '@mui/material';
import React from 'react';
import { ValidationMessage } from '../components/ValidationMessage';
import { FieldProps } from '../types';

export const BooleanField: React.FC<FieldProps> = ({
  field,
  value,
  onChange,
  onBlur,
  error,
  disabled,
  helperText,
  showLabel = true,
}) => {
  const displayValue = typeof value === 'boolean' ? (value ? 'true' : 'false') : '';
  const displayHelperText = helperText ?? field.helperText;

  return (
    <FormControl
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
            native
            value={displayValue}
            onChange={e => onChange(e.target.value)}
            onBlur={onBlur}
            disabled={disabled || false}
            inputProps={{
              name: field.id,
              id: `select-${field.id}`,
            }}
            sx={{ width: '100%' }}
          >
            <option value="">Select...</option>
            <option value="true">True</option>
            <option value="false">False</option>
          </Select>
        </Tooltip>
        <ValidationMessage error={error} />
      </Box>
    </FormControl>
  );
};
