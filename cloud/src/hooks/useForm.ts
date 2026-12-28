// 云资源管理插件 - 表单 Hook

import { useState, useCallback } from 'react';
import { FormField, ValidationRule } from '../types';
import { validateCIDR, validateIPv4, validatePort } from '../utils/helpers';

interface FormState {
  values: Record<string, unknown>;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
}

interface UseFormOptions {
  fields: FormField[];
  initialValues?: Record<string, unknown>;
  onSubmit: (values: Record<string, unknown>) => Promise<void>;
}

export function useForm({ fields, initialValues = {}, onSubmit }: UseFormOptions) {
  const [state, setState] = useState<FormState>({
    values: { ...initialValues },
    errors: {},
    touched: {},
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateField = useCallback((field: FormField, value: unknown): string => {
    if (!field.validation) return '';

    for (const rule of field.validation) {
      const error = validateRule(rule, value);
      if (error) return error;
    }
    return '';
  }, []);

  const setFieldValue = useCallback((fieldId: string, value: unknown) => {
    setState(prev => {
      const field = fields.find(f => f.id === fieldId);
      const error = field ? validateField(field, value) : '';
      
      return {
        ...prev,
        values: { ...prev.values, [fieldId]: value },
        errors: { ...prev.errors, [fieldId]: error },
        touched: { ...prev.touched, [fieldId]: true },
      };
    });
  }, [fields, validateField]);

  const setFieldTouched = useCallback((fieldId: string, touched = true) => {
    setState(prev => ({
      ...prev,
      touched: { ...prev.touched, [fieldId]: touched },
    }));
  }, []);

  const validateAll = useCallback((): boolean => {
    const errors: Record<string, string> = {};
    
    fields.forEach(field => {
      const value = state.values[field.id];
      const error = validateField(field, value);
      if (error) {
        errors[field.id] = error;
      }
    });

    setState(prev => ({
      ...prev,
      errors,
      touched: fields.reduce((acc, f) => ({ ...acc, [f.id]: true }), {}),
    }));

    return Object.keys(errors).length === 0;
  }, [fields, state.values, validateField]);

  const handleSubmit = useCallback(async () => {
    if (!validateAll()) return;

    setIsSubmitting(true);
    try {
      await onSubmit(state.values);
    } finally {
      setIsSubmitting(false);
    }
  }, [validateAll, onSubmit, state.values]);

  const reset = useCallback(() => {
    setState({
      values: { ...initialValues },
      errors: {},
      touched: {},
    });
  }, [initialValues]);

  return {
    values: state.values,
    errors: state.errors,
    touched: state.touched,
    isSubmitting,
    setFieldValue,
    setFieldTouched,
    handleSubmit,
    reset,
  };
}

function validateRule(rule: ValidationRule, value: unknown): string {
  const strValue = String(value ?? '');

  switch (rule.type) {
    case 'required':
      if (!value || (typeof value === 'string' && !value.trim())) {
        return rule.message;
      }
      break;

    case 'minLength':
      if (strValue.length < (rule.value as number)) {
        return rule.message;
      }
      break;

    case 'maxLength':
      if (strValue.length > (rule.value as number)) {
        return rule.message;
      }
      break;

    case 'pattern':
      if (!new RegExp(rule.value as string).test(strValue)) {
        return rule.message;
      }
      break;

    case 'ipv4Cidr':
      if (value && !validateCIDR(strValue)) {
        return rule.message;
      }
      break;

    case 'ipv4':
      if (value && !validateIPv4(strValue)) {
        return rule.message;
      }
      break;

    case 'port':
      if (value && !validatePort(Number(value))) {
        return rule.message;
      }
      break;

    case 'custom':
      if (rule.validator && !rule.validator(value)) {
        return rule.message;
      }
      break;
  }

  return '';
}
