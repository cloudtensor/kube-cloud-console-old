// Type definitions for MultiRowForm component

import { InputFieldConfig } from './types';

/**
 * Configuration for duplicate detection across rows
 */
export interface DuplicateConfig {
  /** Field keys to check for duplicates */
  keys: string[];
  /** Whether to allow duplicates (default: false) */
  allow?: boolean;
  /** Custom error message when duplicate found */
  message?: string;
}

/**
 * Configuration for row behavior (add/remove limits)
 */
export interface BehaviorConfig {
  /** Minimum number of rows allowed (default: 1) */
  minRows?: number;
  /** Maximum number of rows allowed */
  maxRows?: number;
  /** Whether to show add button (default: true) */
  showAddButton?: boolean;
  /** Custom text for add button */
  addButtonText?: string;
  /** Custom text for confirm button */
  confirmButtonText?: string;
  /** Custom text for remove button aria label */
  removeButtonText?: string;
}

/**
 * A single row record with unique ID
 */
export interface RowRecord {
  id: string;
  [key: string]: any;
}

/**
 * Errors structure keyed by row ID and field key
 */
export interface RowErrors {
  [rowId: string]: Record<string, string>;
}

/**
 * Touched state for fields in each row
 */
export interface RowTouched {
  [rowId: string]: Record<string, boolean>;
}

/**
 * Props for MultiRowForm component
 */
export interface MultiRowFormProps {
  /** Field configurations for each row */
  fields: InputFieldConfig[];

  /** Initial rows data */
  initialRows?: RowRecord[];

  /** Default values for new rows */
  defaultRow?: Partial<RowRecord>;

  /** Minimum rows configuration */
  behavior?: BehaviorConfig;

  /** Duplicate detection configuration */
  duplicateConfig?: DuplicateConfig;

  /** Output transformation configuration */
  outputConfig?: OutputConfig;

  /** External data sources for select fields */
  resRecord?: Record<string, Record<string, string>>;
  fetchedDataCache?: Record<string, Record<string, any>>;

  /** Callback when rows change */
  onChange?: (rows: RowRecord[]) => void;

  /** Callback when confirm button clicked (only if rows are valid) */
  onConfirm?: (data: RowRecord[]) => void;

  /** Custom validation for a single row */
  validateRow?: (row: RowRecord, allRows: RowRecord[]) => Record<string, string>;

  /** Custom validation for all rows together */
  validateAll?: (rows: RowRecord[]) => boolean;
}

/**
 * Props for rendering a single row
 */
export interface RowRendererProps {
  /** Unique row identifier */
  rowId: string;
  /** Field configurations */
  fields: InputFieldConfig[];
  /** Row values */
  values: RowRecord;
  /** Row errors */
  errors: Record<string, string>;
  /** Touched state for fields */
  touched: Record<string, boolean>;
  /** Handler for field value changes */
  onChange: (fieldKey: string, value: any) => void;
  /** Handler for field blur */
  onBlur: (fieldKey: string) => void;
  /** Whether this row can be removed */
  canRemove: boolean;
  /** Handler for row removal */
  onRemove: () => void;
  /** External data sources */
  resRecord?: Record<string, Record<string, string>>;
  fetchedDataCache?: Record<string, Record<string, any>>;
  /** Custom text for remove button */
  removeButtonText?: string;
  /** All rows for dynamic features */
  allRows: RowRecord[];
  /** Get dynamic disabled status for a field */
  isFieldDynamicallyDisabled?: (fieldId: string, rowValues: Record<string, any>) => boolean;
  /** Get dynamic helper text for a field */
  getDynamicHelperText?: (fieldId: string, rowValues: Record<string, any>) => string | null;
  /** Whether to show label in field components (default: true) */
  showLabel?: boolean;
}

/**
 * Configuration for output data transformation
 */
export interface OutputConfig {
  /** Fields to exclude from output */
  excludeFields?: string[];
  /** Field renaming mapping */
  renameFields?: Record<string, string>;
  /** Custom transformation function */
  transform?: (rows: RowRecord[]) => RowRecord[];
}
