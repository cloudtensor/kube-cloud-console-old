// Type definitions for Form components

export type InputType = 'text' | 'number' | 'email' | 'password' | 'boolean';
export type SelectInputType = 'select' | 'selectFetch';
export type MultiValueFormat = 'array' | 'object';

export interface ValidationResult {
  isValid: boolean;
  message?: string;
}

export type ValidationRule = (
  value: any,
  context?: { formValues: Record<string, any>; allRows?: Record<string, any>[] }
) => ValidationResult;

export type JsonPostProcessor = (jsonData: Record<string, any>) => Record<string, any>;

export interface ValidationRules {
  required: ValidationRule;
  email: ValidationRule;
  number: ValidationRule;
  minLength: (min: number) => ValidationRule;
  maxLength: (max: number) => ValidationRule;
  ipv4Cidr: ValidationRule;
  ipv4: ValidationRule;
  port: ValidationRule;
  hostname: ValidationRule;
}

export interface KeyValueObjectConfig {
  keyValueSeparator?: string;
  jsonPath?: string;
}

export interface InputFieldConfig {
  id: string;
  label: string;
  type?: InputType;
  inputType?: SelectInputType | InputType;
  required?: boolean;
  defaultValue?: string | boolean | number | string[];
  defaultValuePrefix?: string;
  validation?: ValidationRule;
  placeholder?: string;
  helperText?: string;
  rows?: number;
  multiline?: boolean;
  disabled?: boolean;
  hidden?: boolean;
  resKey?: string;
  getMenuItemContent?: (key: string, value: any) => string;
  selectFn?: () => string[];
  byDepends?: string;
  dependsOn?: string;
  withValues?: Record<string, string | any>;
  // selectFetch related config
  FetchDataProvider?: React.ComponentType<{
    setResRecord: (data: Record<string, any>) => void;
    dependValue?: string;
    children?: React.ReactNode;
  }>;
  fetchDataKey?: string;
  // multi-select related config
  multiSelect?: boolean;
  maxSelectCount?: number;
  selectAll?: boolean;
  searchEnabled?: boolean;
  multiValueFormat?: MultiValueFormat;
  // layout config
  gridXs?: number;
  gridSm?: number;
  gridMd?: number;
  gridLg?: number;
  gridXl?: number;
  inputWidth?: string;
  mutuallyExclusiveWith?: string;
  valueType?: 'string' | 'number' | 'boolean' | 'keyValueObject';
  keyValueObjectConfig?: KeyValueObjectConfig;
  // Dynamic features
  /** Dynamic disable based on form values */
  dynamicDisabled?: (context: {
    formValues: Record<string, any>;
    allRows?: Record<string, any>[];
  }) => boolean;
  /** Dynamic helper text based on form values */
  dynamicHelperText?: (context: {
    formValues: Record<string, any>;
    allRows?: Record<string, any>[];
  }) => string | null;
}

export interface ValidationError {
  [key: string]: string | null;
}

export interface JsonInputFormProps {
  fields?: InputFieldConfig[];
  onChange?: (value: string | undefined) => void;
  canSubmit?: (canSubmit: boolean) => void;
  onValidationChange?: (isValid: boolean) => void;
  initialData?: Record<string, string | number | boolean>;
  resRecord?: Record<string, Record<string, string>>;
  showPreview?: boolean;
  postProcessor?: JsonPostProcessor;
}

export interface FieldProps {
  field: InputFieldConfig;
  value: string | number | boolean | string[];
  onChange: (value: any) => void;
  onBlur: () => void;
  error?: string | null;
  touched?: boolean;
  disabled?: boolean;
  helperText?: string | null;
  // Data sources for select and selectFetch fields
  resRecord?: Record<string, Record<string, string>>;
  fetchedDataCache?: Record<string, Record<string, any>>;
  formValues?: Record<string, string | number | boolean | string[]>;
  /** Whether to show label in field components (default: true) */
  showLabel?: boolean;
}
