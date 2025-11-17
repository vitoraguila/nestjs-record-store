import React from 'react';
import Input, { InputProps } from '../atoms/Input';
import Select, { SelectProps } from '../atoms/Select';

type FormFieldProps = {
  type: 'input';
  inputProps: InputProps;
} | {
  type: 'select';
  selectProps: SelectProps;
};

const FormField: React.FC<FormFieldProps> = (props) => {
  if (props.type === 'input') {
    return <Input {...props.inputProps} />;
  }
  
  if (props.type === 'select') {
    return <Select {...props.selectProps} />;
  }

  return null;
};

export default FormField;