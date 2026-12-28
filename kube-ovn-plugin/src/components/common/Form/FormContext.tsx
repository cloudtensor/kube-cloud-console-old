import React from 'react';

/**
 * Context for Form layout mode
 * Controls whether fields should use full width (100%) or default width (80%)
 */
export interface FormContextValue {
  isMultiRowForm: boolean;
}

export const FormContext = React.createContext<FormContextValue>({
  isMultiRowForm: false,
});

/**
 * Hook to access Form context
 * @returns Form context value
 */
export const useFormContext = () => React.useContext(FormContext);
