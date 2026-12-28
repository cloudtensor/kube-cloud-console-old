import { Paper } from '@mui/material';
import React from 'react';

export const JsonPreview: React.FC<{ content: string }> = ({ content }) => {
  return (
    <Paper
      sx={{
        padding: 2,
        marginTop: 2,
        backgroundColor: 'grey.50',
        fontFamily: 'monospace',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-all',
        flex: 1,
        minHeight: 200,
        overflow: 'auto',
      }}
      elevation={0}
    >
      {content}
    </Paper>
  );
};
