import { useCallback, useEffect, useState } from 'react';
import { generateShort8Uuid } from '../../../../utils/utils';
import { InputFieldConfig } from '../types';
import { DuplicateConfig, RowErrors, RowRecord, RowTouched } from '../types-multirow';

/**
 * Custom hook for managing multi-row form state
 */
export const useMultiRowForm = (
  fields: InputFieldConfig[],
  initialRows: RowRecord[] = [],
  options: {
    minRows?: number;
    maxRows?: number;
    defaultRow?: Partial<RowRecord>;
    duplicateConfig?: DuplicateConfig;
    validateRow?: (row: RowRecord, allRows: RowRecord[]) => Record<string, string>;
    validateAll?: (rows: RowRecord[]) => boolean;
    onChange?: (rows: RowRecord[]) => void;
  } = {}
) => {
  const {
    minRows = 1,
    maxRows,
    defaultRow = {},
    duplicateConfig,
    validateRow,
    validateAll,
    onChange,
  } = options;

  // Helper function to apply default values including defaultValuePrefix
  const applyDefaultValues = useCallback(
    (row: RowRecord): RowRecord => {
      const newRow = { ...row };

      // Apply default values from fields only if the field doesn't have a value
      fields.forEach(field => {
        if (
          newRow[field.id] === undefined ||
          newRow[field.id] === null ||
          newRow[field.id] === ''
        ) {
          if (field.defaultValue !== undefined) {
            newRow[field.id] = field.defaultValue;
          } else if (
            field.defaultValuePrefix !== undefined &&
            field.type !== 'number' &&
            field.type !== 'boolean'
          ) {
            // defaultValuePrefix 只针对 string 类型，且没有 defaultValue 时生效
            newRow[field.id] = field.defaultValuePrefix + generateShort8Uuid();
          } else if (field.type === 'number') {
            newRow[field.id] = 0;
          } else if (field.type === 'boolean') {
            newRow[field.id] = false;
          } else if (field.multiSelect) {
            newRow[field.id] = [];
          } else {
            newRow[field.id] = '';
          }
        }
      });

      return newRow;
    },
    [fields]
  );

  // State
  const [rows, setRows] = useState<RowRecord[]>(() => {
    if (initialRows.length > 0) {
      return initialRows.map(row => {
        const rowWithId = { id: row.id || generateId(), ...row };
        // Apply defaultValuePrefix logic to initial rows
        return applyDefaultValues(rowWithId);
      });
    }
    // Create first row with default values
    const firstRow = { id: generateId(), ...defaultRow };
    return [applyDefaultValues(firstRow)];
  });

  const [errors, setErrors] = useState<RowErrors>({});
  const [touched, setTouched] = useState<RowTouched>({});
  const [duplicates, setDuplicates] = useState<Set<string>>(new Set());

  // Validate a single field in a row
  const validateField = useCallback(
    (
      rowId: string,
      fieldKey: string,
      value: any,
      row?: RowRecord,
      allRows?: RowRecord[]
    ): string | null => {
      const field = fields.find(f => f.id === fieldKey);
      if (!field) return null;

      // Required validation
      if (field.required) {
        if (value === undefined || value === null || value === '') {
          return 'This field is required';
        }
        if (field.multiSelect && Array.isArray(value) && value.length === 0) {
          return 'At least one option must be selected';
        }
      }

      // Custom validation (backward compatible)
      if (field.validation && !field.multiSelect) {
        const result =
          (field.validation as any).length === 1
            ? (field.validation as any)(value)
            : field.validation(value, { formValues: row || {}, allRows });
        if (!result.isValid) {
          return result.message || 'Invalid value';
        }
      }

      return null;
    },
    [fields]
  );

  // Check for duplicate rows
  const checkDuplicates = useCallback(
    (currentRows: RowRecord[]) => {
      if (!duplicateConfig) return new Set<string>();

      const keySet = new Set<string>();
      const duplicateIds = new Set<string>();

      currentRows.forEach(row => {
        const key = duplicateConfig.keys.map(k => row[k]).join('|');

        if (keySet.has(key)) {
          duplicateIds.add(row.id);
        } else {
          keySet.add(key);
        }
      });

      return duplicateIds;
    },
    [duplicateConfig]
  );

  // Validate a single row
  const validateRowInternal = useCallback(
    (row: RowRecord, allRows: RowRecord[]): Record<string, string> => {
      const rowErrors: Record<string, string> = {};

      // Validate each field
      fields.forEach(field => {
        const error = validateField(row.id, field.id, row[field.id], row, allRows);
        if (error) {
          rowErrors[field.id] = error;
        }
      });

      // Custom validation
      if (validateRow) {
        const customErrors = validateRow(row, allRows);
        Object.assign(rowErrors, customErrors);
      }

      return rowErrors;
    },
    [fields, validateField, validateRow]
  );

  // Validate all rows
  const validateAllRows = useCallback((): boolean => {
    const newErrors: RowErrors = {};
    const newTouched: RowTouched = {};
    let isValid = true;

    rows.forEach(row => {
      const rowErrors = validateRowInternal(row, rows);
      newErrors[row.id] = rowErrors;

      // Mark all fields as touched to show errors
      newTouched[row.id] = {};
      fields.forEach(field => {
        newTouched[row.id]![field.id] = true;
      });

      if (Object.keys(rowErrors).length > 0) {
        isValid = false;
      }
    });

    setErrors(newErrors);
    setTouched(newTouched);

    // Check duplicates
    const duplicateIds = checkDuplicates(rows);
    setDuplicates(duplicateIds);
    if (duplicateIds.size > 0) {
      isValid = false;
    }

    // Custom validation for all rows
    if (validateAll) {
      const allValid = validateAll(rows);
      if (!allValid) {
        isValid = false;
      }
    }

    console.log('test 321 validateAllRows :', isValid);

    return isValid;
  }, [rows, validateRowInternal, checkDuplicates, validateAll, fields]);

  // Create a new row
  const createNewRow = useCallback((): RowRecord => {
    const newRow: RowRecord = { id: generateId() };

    // Apply default values from fields
    fields.forEach(field => {
      if (field.defaultValue !== undefined) {
        newRow[field.id] = field.defaultValue;
      } else if (
        field.defaultValuePrefix !== undefined &&
        field.type !== 'number' &&
        field.type !== 'boolean'
      ) {
        // defaultValuePrefix 只针对 string 类型，且没有 defaultValue 时生效
        newRow[field.id] = field.defaultValuePrefix + generateShort8Uuid();
      } else if (field.type === 'number') {
        newRow[field.id] = 0;
      } else if (field.type === 'boolean') {
        newRow[field.id] = false;
      } else if (field.multiSelect) {
        newRow[field.id] = [];
      } else {
        newRow[field.id] = '';
      }
    });

    // Apply custom default row
    Object.assign(newRow, defaultRow);

    return newRow;
  }, [fields, defaultRow]);

  // Add a new row
  const addRow = useCallback(() => {
    if (maxRows && rows.length >= maxRows) {
      return;
    }

    const newRow = createNewRow();
    setRows(prev => [...prev, newRow]);
  }, [rows.length, maxRows, createNewRow]);

  // Remove a row
  const removeRow = useCallback(
    (id: string) => {
      if (rows.length <= minRows) {
        return;
      }

      setRows(prev => {
        const newRows = prev.filter(row => row.id !== id);

        // Clean up errors and touched state
        setErrors(prevErrors => {
          const newErrors = { ...prevErrors };
          delete newErrors[id];
          return newErrors;
        });

        setTouched(prevTouched => {
          const newTouched = { ...prevTouched };
          delete newTouched[id];
          return newTouched;
        });

        return newRows;
      });
    },
    [rows.length, minRows]
  );

  // Update a field in a row
  const updateRowField = useCallback(
    (rowId: string, fieldKey: string, value: any) => {
      setRows(prevRows =>
        prevRows.map(row => {
          if (row.id === rowId) {
            const field = fields.find(f => f.id === fieldKey);
            let realValue = value;

            // Type conversion
            if (field) {
              if (field.type === 'number') {
                realValue = value === '' ? '' : Number(value);
              } else if (field.type === 'boolean') {
                realValue = value === 'true';
              }
            }

            return { ...row, [fieldKey]: realValue };
          }
          return row;
        })
      );

      // Validate if field is touched
      if (touched[rowId]?.[fieldKey]) {
        const row = rows.find(r => r.id === rowId);
        const error = validateField(rowId, fieldKey, value, row, rows);
        setErrors(prev => ({
          ...prev,
          [rowId]: {
            ...(prev[rowId] || {}),
            [fieldKey]: error,
          },
        }));
      }

      // Check for duplicates after update
      const newRows = rows.map(row => (row.id === rowId ? { ...row, [fieldKey]: value } : row));
      const duplicateIds = checkDuplicates(newRows);
      setDuplicates(duplicateIds);
    },
    [fields, touched, rows, validateField, checkDuplicates]
  );

  // Handle blur for a field
  const handleBlur = useCallback(
    (rowId: string, fieldKey: string) => {
      setTouched(prev => ({
        ...prev,
        [rowId]: {
          ...(prev[rowId] || {}),
          [fieldKey]: true,
        },
      }));

      const row = rows.find(r => r.id === rowId);
      if (row) {
        const error = validateField(rowId, fieldKey, row[fieldKey], row, rows);
        setErrors(prev => ({
          ...prev,
          [rowId]: {
            ...(prev[rowId] || {}),
            [fieldKey]: error,
          },
        }));
      }
    },
    [rows, validateField]
  );

  // Get props for rendering a row
  const getRowProps = useCallback(
    (rowId: string) => ({
      row: rows.find(r => r.id === rowId),
      errors: errors[rowId] || {},
      touched: touched[rowId] || {},
      handleChange: (fieldKey: string, value: any) => updateRowField(rowId, fieldKey, value),
      handleBlur: (fieldKey: string) => handleBlur(rowId, fieldKey),
    }),
    [rows, errors, touched, updateRowField, handleBlur]
  );

  const isFieldDynamicallyDisabled = useCallback(
    (fieldId: string, rowValues: Record<string, any>): boolean => {
      const field = fields.find(f => f.id === fieldId);
      if (!field?.dynamicDisabled) return false;
      return field.dynamicDisabled({ formValues: rowValues, allRows: rows });
    },
    [fields, rows]
  );

  const getDynamicHelperText = useCallback(
    (fieldId: string, rowValues: Record<string, any>): string | null => {
      const field = fields.find(f => f.id === fieldId);
      if (!field?.dynamicHelperText) return null;
      return field.dynamicHelperText({ formValues: rowValues, allRows: rows });
    },
    [fields, rows]
  );

  // Trigger onChange when rows change
  useEffect(() => {
    onChange?.(rows);
  }, [rows, onChange]);

  return {
    rows,
    errors,
    touched,
    duplicates,
    addRow,
    removeRow,
    updateRowField,
    validateAllRows,
    getRowProps,
    createNewRow,
    isFieldDynamicallyDisabled,
    getDynamicHelperText,
  };
};

/**
 * Generate a unique ID for rows
 */
function generateId(): string {
  return `row_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
