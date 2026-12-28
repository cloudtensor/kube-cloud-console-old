import React from 'react';
import { FieldProps } from '../types';
import { BooleanField } from './BooleanField';
import { KeyValueField } from './KeyValueField';
import { MultiSelectField } from './MultiSelectField';
import { NumberField } from './NumberField';
import { SelectFetchField } from './SelectFetchField';
import { SelectField } from './SelectField';
import { TextFieldComponent } from './TextField';

export const FieldFactory: React.FC<FieldProps> = ({ field, ...props }) => {
  console.log('test 321 MultiRowFormEditorV2 FieldFactory 001 :', field);

  if (field.multiSelect) {
    return <MultiSelectField field={field} {...props} />;
  }

  if (field.inputType === 'select') {
    return <SelectField field={field} {...props} />;
  }

  if (field.inputType === 'selectFetch') {
    return <SelectFetchField field={field} {...props} />;
  }

  if (field.type === 'boolean') {
    return <BooleanField field={field} {...props} />;
  }

  if (field.type === 'number') {
    return <NumberField field={field} {...props} />;
  }

  if (field.valueType === 'keyValueObject') {
    return <KeyValueField field={field} {...props} />;
  }

  return <TextFieldComponent field={field} {...props} />;
};
