import { Box, FormHelperText } from '@mui/material';
import React from 'react';

export const ValidationMessage: React.FC<ValidationMessageProps> = ({ error }) => {
  if (error) {
    return (
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          top: '100%',
          zIndex: 1,
          mt: 0.5,
          minWidth: 'fit-content',
          maxWidth: '100%',
        }}
      >
        <FormHelperText error sx={{ margin: 0 }}>
          {error}
        </FormHelperText>
      </Box>
    );
  }
  return null;
};

export interface ValidationMessageProps {
  error?: string | null;
}
