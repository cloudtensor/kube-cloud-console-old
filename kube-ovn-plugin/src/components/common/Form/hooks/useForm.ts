import { useCallback, useEffect, useRef, useState } from 'react';
import { IGNORED_VALUE } from '../../../../constants';
import { mergeJsonFromPaths } from '../../../../utils/jsonUtil';
import { generateShort8Uuid } from '../../../../utils/utils';
import { InputFieldConfig, JsonPostProcessor, ValidationError, ValidationRules } from '../types';

// Custom hook for form validation
export const useFormValidation = (
  fields: InputFieldConfig[],
  validationRules: ValidationRules,
  onValidationChange?: (isValid: boolean) => void
) => {
  const [errors, setErrors] = useState<ValidationError>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isFormValid, setIsFormValid] = useState(false);
  const [hasTouched, setHasTouched] = useState(false);

  // Validate a single field
  const validateField = useCallback(
    (
      fieldId: string,
      value: string | number | boolean | string[],
      formValues?: Record<string, any>
    ): string | null => {
      const field = fields.find(f => f.id === fieldId);
      if (!field) return null;

      // Required validation
      if (field.required) {
        if (value === undefined || value === null) {
          return validationRules.required('').message!;
        }
        if (field.multiSelect && Array.isArray(value)) {
          if (value.length === 0) {
            return validationRules.required('').message!;
          }
        } else if (typeof value === 'string') {
          if (value.trim().length === 0) {
            return validationRules.required('').message!;
          }
        } else if (typeof value === 'number') {
          if (isNaN(value)) {
            return validationRules.required('').message!;
          }
        }
      }

      // Custom validation (skip for multi-select)
      if (field.validation && !field.multiSelect) {
        // Backward compatibility: support both old and new signature
        const result =
          (field.validation as any).length === 1
            ? (field.validation as any)(value)
            : field.validation(value, { formValues: formValues || {} });
        if (!result.isValid) {
          return result.message || 'Invalid value';
        }
      }

      return null;
    },
    [fields, validationRules]
  );

  // Validate entire form
  const validateForm = useCallback(
    (values: Record<string, string | number | boolean | string[]>): boolean => {
      let isValid = true;
      const newErrors: ValidationError = {};

      fields.forEach(field => {
        const value = values[field.id];
        if (field.multiSelect) {
          const error = validateField(field.id, value || []);
          if (error) {
            newErrors[field.id] = error;
            isValid = false;
          } else {
            newErrors[field.id] = null;
          }
        } else {
          const error = validateField(field.id, value !== undefined ? value : '');
          if (error) {
            newErrors[field.id] = error;
            isValid = false;
          } else {
            newErrors[field.id] = null;
          }
        }
      });

      setErrors(newErrors);
      setIsFormValid(isValid);
      onValidationChange?.(isValid);
      return isValid;
    },
    [fields, validateField, onValidationChange]
  );

  // Update hasTouched state
  useEffect(() => {
    setHasTouched(Object.values(touched).some(t => t));
  }, [touched]);

  return {
    errors,
    touched,
    isFormValid,
    hasTouched,
    validateField,
    validateForm,
    setErrors,
    setTouched,
  };
};

// Custom hook for JSON assembly
export const useJsonAssembly = (
  fields: InputFieldConfig[],
  formValues: Record<string, string | number | boolean | string[]>,
  postProcessor?: JsonPostProcessor
) => {
  const getWithValues = useCallback(
    (fieldId: string): Record<string, any> | null => {
      const foundField = fields.find(field => field.id === fieldId);
      return foundField?.withValues || null;
    },
    [fields]
  );

  const assembleJsonData = useCallback((): string => {
    const jsonObj: Record<string, any> = {};

    fields.forEach(field => {
      const value = formValues[field.id];

      // Multi-select handling
      if (field.multiSelect && Array.isArray(value)) {
        const format = field.multiValueFormat || 'array';
        let retValue: any = null;

        if (value.length === 0) {
          retValue = null;
        } else if (format === 'object') {
          const separator = field.keyValueObjectConfig?.keyValueSeparator ?? '=';
          retValue = value.reduce((acc, key) => {
            if (field.valueType === 'keyValueObject') {
              const idx = key.indexOf(separator);
              if (idx !== -1) {
                const k = key.substring(0, idx);
                const v = key.substring(idx + 1);
                acc[k] = v;
              } else {
                acc[key] = key;
              }
            } else {
              acc[key] = key;
            }
            return acc;
          }, {} as Record<string, string>);
        } else {
          retValue = value;
        }

        const withValues = getWithValues(field.id);
        if (withValues) {
          if (retValue !== null) {
            for (const [key, val] of Object.entries(withValues)) {
              if (val === '$thisValue') {
                jsonObj[key] = retValue;
              } else {
                let processedValue = val;
                let processedKey = key;

                const valuePlaceholders = String(val).match(/\{\{([^}]+)\}\}/g);
                if (valuePlaceholders) {
                  for (const placeholder of valuePlaceholders) {
                    const fieldPath = placeholder.slice(2, -2);
                    const fieldValue = formValues[fieldPath];
                    if (fieldValue !== undefined && fieldValue !== null) {
                      processedValue = processedValue.replace(placeholder, String(fieldValue));
                    }
                  }
                }

                const keyPlaceholders = key.match(/\{\{([^}]+)\}\}/g);
                if (keyPlaceholders) {
                  for (const placeholder of keyPlaceholders) {
                    const fieldPath = placeholder.slice(2, -2);
                    const fieldValue = formValues[fieldPath];
                    if (fieldValue !== undefined && fieldValue !== null) {
                      processedKey = processedKey.replace(placeholder, String(fieldValue));
                    }
                  }
                }

                jsonObj[processedKey] = processedValue;
              }
            }
          } else {
            for (const [key] of Object.entries(withValues)) {
              if (key in jsonObj) {
                delete jsonObj[key];
              }
            }
          }
          return;
        }

        if (field.id.includes(IGNORED_VALUE)) return;
        if (retValue === null && field.id.includes('[') && field.id.includes(']')) return;

        jsonObj[field.id] = retValue;
        return;
      }

      // Single select and other types
      let retValue = null;
      if (field.type === 'number') {
        retValue = value === '' || value === undefined || value === null ? null : Number(value);
      } else if (typeof value === 'boolean') {
        retValue = value;
      } else if (typeof value === 'number') {
        retValue = isNaN(value) ? null : value;
      } else if (value === '') {
        retValue = null;
      } else {
        retValue = value;
      }

      // keyValueObject type conversion
      if (field.valueType === 'keyValueObject') {
        const separator = field.keyValueObjectConfig?.keyValueSeparator ?? '=';
        const targetPath = field.keyValueObjectConfig?.jsonPath ?? field.id;

        if (retValue !== null && retValue !== '' && typeof retValue === 'string') {
          const idx = retValue.indexOf(separator);
          if (idx !== -1) {
            const key = retValue.substring(0, idx);
            const val = retValue.substring(idx + 1);
            jsonObj[targetPath] = { [key]: val };
          } else {
            jsonObj[targetPath] = { [retValue]: '' };
          }
        }
        return;
      }

      const withValues = getWithValues(field.id);
      if (withValues) {
        if (retValue !== null) {
          for (const [key, val] of Object.entries(withValues)) {
            if (val === '$thisValue') {
              jsonObj[key] = retValue;
            } else {
              let processedValue = val;
              let processedKey = key;

              const valuePlaceholders = String(val).match(/\{\{([^}]+)\}\}/g);
              if (valuePlaceholders) {
                for (const placeholder of valuePlaceholders) {
                  const fieldPath = placeholder.slice(2, -2);
                  const fieldValue = formValues[fieldPath];
                  if (fieldValue !== undefined && fieldValue !== null) {
                    processedValue = processedValue.replace(placeholder, String(fieldValue));
                  }
                }
              }

              const keyPlaceholders = key.match(/\{\{([^}]+)\}\}/g);
              if (keyPlaceholders) {
                for (const placeholder of keyPlaceholders) {
                  const fieldPath = placeholder.slice(2, -2);
                  const fieldValue = formValues[fieldPath];
                  if (fieldValue !== undefined && fieldValue !== null) {
                    processedKey = processedKey.replace(placeholder, String(fieldValue));
                  }
                }
              }

              jsonObj[processedKey] = processedValue;
            }
          }
        } else {
          for (const [key] of Object.entries(withValues)) {
            if (key in jsonObj) {
              delete jsonObj[key];
            }
          }
          if (field.id in jsonObj) {
            delete jsonObj[field.id];
          }
        }
      }

      if (field.id.includes(IGNORED_VALUE)) return;
      if (retValue === null && field.id.includes('[') && field.id.includes(']')) return;

      jsonObj[field.id] = retValue;
    });

    const jsonList: Array<{ jsonpath: string; value: any }> = [];
    for (const key in jsonObj) {
      if (jsonObj.hasOwnProperty(key)) {
        jsonList.push({ jsonpath: key, value: jsonObj[key] });
      }
    }

    const retObj = mergeJsonFromPaths(jsonList);
    const processedObj = postProcessor ? postProcessor(retObj) : retObj;
    return JSON.stringify(processedObj, null, 2);
  }, [formValues, fields, getWithValues, postProcessor]);

  return { assembleJsonData };
};

// Main form hook
export const useForm = (
  fields: InputFieldConfig[],
  validationRules: ValidationRules,
  initialData: Record<string, string | number | boolean> = {},
  onChange?: (value: string | undefined) => void,
  canSubmit?: (canSubmit: boolean) => void,
  onValidationChange?: (isValid: boolean) => void,
  resRecord?: Record<string, Record<string, string>>,
  postProcessor?: JsonPostProcessor
) => {
  // 表单数据存的地方
  const [formValues, setFormValues] = useState<
    Record<string, string | number | boolean | string[]>
  >({});
  // select动态获取的数据存的地方
  const [fetchedDataCache, setFetchedDataCache] = useState<Record<string, Record<string, any>>>({});
  const lastOnChange = useRef(0);

  const {
    errors,
    touched,
    isFormValid,
    hasTouched,
    validateField,
    validateForm,
    setErrors,
    setTouched,
  } = useFormValidation(fields, validationRules, onValidationChange);

  const { assembleJsonData } = useJsonAssembly(fields, formValues, postProcessor);

  // Initialize form values
  useEffect(() => {
    const initialValues = (fields || []).reduce((acc, field) => {
      let defaultValue: string | number | boolean | string[] = '';

      if (field.multiSelect) {
        defaultValue = [];
        const rawValue =
          field.defaultValue !== undefined ? field.defaultValue : initialData[field.id];
        if (rawValue !== undefined && rawValue !== null) {
          let candidateValues: string[] = [];

          if (Array.isArray(rawValue)) {
            candidateValues = rawValue;
          } else if (typeof rawValue === 'object' && rawValue !== null) {
            const separator = field.keyValueObjectConfig?.keyValueSeparator ?? '=';
            candidateValues = Object.entries(rawValue).map(([k, v]) => `${k}${separator}${v}`);
          } else if (typeof rawValue === 'string') {
            candidateValues = rawValue.split(',').filter(Boolean);
          }

          defaultValue = candidateValues;
        }
      } else if (field.defaultValue !== undefined) {
        // defaultValue 优先级更高
        if (field.type === 'number') {
          defaultValue =
            typeof field.defaultValue === 'number'
              ? field.defaultValue
              : Number(field.defaultValue);
        } else if (field.type === 'boolean') {
          defaultValue =
            typeof field.defaultValue === 'boolean'
              ? field.defaultValue
              : field.defaultValue === 'true';
        } else {
          defaultValue = String(field.defaultValue);
        }
      } else if (
        field.defaultValuePrefix !== undefined &&
        field.type !== 'number' &&
        field.type !== 'boolean'
      ) {
        // defaultValuePrefix 只针对 string 类型，且没有 defaultValue 时生效
        defaultValue = field.defaultValuePrefix + generateShort8Uuid();
      }

      acc[field.id] = initialData[field.id] !== undefined ? initialData[field.id] : defaultValue;
      return acc;
    }, {} as Record<string, string | number | boolean | string[]>);

    setFormValues(initialValues);
    validateForm(initialValues);
  }, []); // Run once on mount

  // Debounced onChange
  useEffect(() => {
    if (onChange) {
      window.clearTimeout(lastOnChange.current);
      lastOnChange.current = window.setTimeout(() => {
        if (validateForm(formValues)) {
          onChange?.(assembleJsonData());
          canSubmit?.(true);
        } else {
          canSubmit?.(false);
        }
      }, 500);
    }
  }, [formValues]);

  const handleFieldChange = useCallback(
    (fieldId: string, value: any) => {
      setFormValues(prev => {
        const field = fields.find(f => f.id === fieldId);
        let realValue: any = value;

        if (field) {
          if (field.type === 'number') {
            realValue = value === '' ? '' : Number(value);
          } else if (field.type === 'boolean') {
            realValue = value === 'true';
          }
        }

        const newValue = {
          ...prev,
          [fieldId]: realValue,
        };

        // Mutual exclusion handling
        if (field?.mutuallyExclusiveWith) {
          const hasValue =
            realValue !== '' &&
            realValue !== null &&
            realValue !== undefined &&
            realValue !== false;
          if (hasValue) {
            newValue[field.mutuallyExclusiveWith] = '';
          }
        }

        return newValue;
      });

      if (touched[fieldId]) {
        const error = validateField(fieldId, value, formValues);
        setErrors(prev => ({ ...prev, [fieldId]: error }));
      }
      canSubmit?.(false);
    },
    [fields, touched, validateField, canSubmit, setErrors, formValues]
  );

  const handleBlur = useCallback(
    (fieldId: string) => () => {
      setTouched(prev => ({ ...prev, [fieldId]: true }));
      const error = validateField(fieldId, formValues[fieldId]);
      setErrors(prev => ({ ...prev, [fieldId]: error }));
    },
    [validateField, formValues, setTouched, setErrors]
  );

  const getDisplayValue = useCallback(
    (field: InputFieldConfig): string => {
      const value = formValues[field.id];
      if (value === undefined || value === null) return '';
      if (field.multiSelect && Array.isArray(value)) return value.join(',');
      if (typeof value === 'boolean') return value ? 'true' : 'false';
      if (typeof value === 'number') return String(value);
      return String(value);
    },
    [formValues]
  );

  const isFieldDisabledByMutualExclusion = useCallback(
    (fieldId: string): boolean => {
      const field = fields.find(f => f.id === fieldId);
      if (!field?.mutuallyExclusiveWith) return false;
      const exclusiveFieldValue = formValues[field.mutuallyExclusiveWith];
      return (
        exclusiveFieldValue !== '' &&
        exclusiveFieldValue !== null &&
        exclusiveFieldValue !== undefined &&
        exclusiveFieldValue !== false
      );
    },
    [fields, formValues]
  );

  const isFieldDynamicallyDisabled = useCallback(
    (fieldId: string): boolean => {
      const field = fields.find(f => f.id === fieldId);
      if (!field?.dynamicDisabled) return false;
      return field.dynamicDisabled({ formValues });
    },
    [fields, formValues]
  );

  const getDynamicHelperText = useCallback(
    (fieldId: string): string | null => {
      const field = fields.find(f => f.id === fieldId);
      if (!field?.dynamicHelperText) return null;
      return field.dynamicHelperText({ formValues });
    },
    [fields, formValues]
  );

  return {
    formValues,
    errors,
    touched,
    isFormValid,
    hasTouched,
    fetchedDataCache,
    handleFieldChange,
    handleBlur,
    getDisplayValue,
    isFieldDisabledByMutualExclusion,
    isFieldDynamicallyDisabled,
    getDynamicHelperText,
    setFetchedDataCache,
    assembleJsonData,
  };
};
