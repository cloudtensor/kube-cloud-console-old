import { FieldProps } from '../types';
import { MultiSelectField } from './MultiSelectField';
import { SelectField } from './SelectField';

export const SelectFetchField: React.FC<FieldProps> = props => {
  const { field, multiSelect } = props;

  if (field.multiSelect) {
    return <MultiSelectField {...props} />;
  }

  return <SelectField {...props} />;
};
