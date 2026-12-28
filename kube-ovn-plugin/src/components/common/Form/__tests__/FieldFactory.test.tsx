import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';
import { FieldFactory } from '../fields/FieldFactory';
import type { FieldProps, InputFieldConfig } from '../types';

const mockFn = () => {};

describe('FieldFactory', () => {
  const mockField: InputFieldConfig = {
    id: 'test',
    label: '测试字段',
  };

  const mockProps: FieldProps = {
    field: mockField,
    value: '',
    onChange: mockFn,
    onBlur: mockFn,
    error: null,
    touched: false,
    disabled: false,
    helperText: null,
  };

  describe('字段类型路由', () => {
    it('应渲染默认的TextField', () => {
      render(<FieldFactory {...mockProps} />);
      expect(screen.getByLabelText('测试字段')).toBeInTheDocument();
    });

    it('应渲染text类型为TextField', () => {
      const field = { ...mockField, type: 'text' as const };
      render(<FieldFactory {...mockProps} field={field} />);
      expect(screen.getByLabelText('测试字段')).toBeInTheDocument();
    });

    it('应渲染number类型为TextField', () => {
      const field = { ...mockField, type: 'number' as const };
      render(<FieldFactory {...mockProps} field={field} />);
      expect(screen.getByLabelText('测试字段')).toBeInTheDocument();
    });

    it('应渲染email类型为TextField', () => {
      const field = { ...mockField, type: 'email' as const };
      render(<FieldFactory {...mockProps} field={field} />);
      expect(screen.getByLabelText('测试字段')).toBeInTheDocument();
    });

    it('应渲染password类型为TextField', () => {
      const field = { ...mockField, type: 'password' as const };
      render(<FieldFactory {...mockProps} field={field} />);
      expect(screen.getByLabelText('测试字段')).toBeInTheDocument();
    });

    it('应渲染boolean类型为BooleanField', () => {
      const field = { ...mockField, type: 'boolean' as const };
      render(<FieldFactory {...mockProps} field={field} />);
      const select = screen.getByLabelText('测试字段');
      expect(select).toBeInTheDocument();
    });

    it('应渲染select类型为SelectField', () => {
      const field = { ...mockField, inputType: 'select' as const, resKey: 'test' };
      const props = {
        ...mockProps,
        field,
        resRecord: { test: { option1: '选项1', option2: '选项2' } },
      };
      render(<FieldFactory {...props} />);

      const select = screen.getByLabelText('测试字段');
      expect(select).toBeInTheDocument();
    });

    it('应渲染selectFetch类型为SelectFetchField', () => {
      const MockProvider = () => <div>Mock Provider</div>;
      const field = {
        ...mockField,
        inputType: 'selectFetch' as const,
        FetchDataProvider: MockProvider,
      };
      render(<FieldFactory {...mockProps} field={field} />);

      const select = screen.getByLabelText('测试字段');
      expect(select).toBeInTheDocument();
    });
  });

  describe('值传递', () => {
    it('应传递当前值到字段', () => {
      render(<FieldFactory {...mockProps} value="test value" />);
      const input = screen.getByLabelText('测试字段') as HTMLInputElement;
      expect(input.value).toBe('test value');
    });

    it('应传递数字值', () => {
      render(<FieldFactory {...mockProps} value={123} />);
      const input = screen.getByLabelText('测试字段') as HTMLInputElement;
      expect(input.value).toBe('123');
    });

    it('应传递布尔值', () => {
      const field = { ...mockField, type: 'boolean' as const };
      render(<FieldFactory {...mockProps} field={field} value />);

      const select = screen.getByLabelText('测试字段');
      expect(select).toHaveTextContent('True');
    });

    it('应传递数组值到多选字段', () => {
      const field = {
        ...mockField,
        inputType: 'select' as const,
        multiSelect: true,
        resKey: 'test',
      };
      const props = {
        ...mockProps,
        field,
        value: ['option1', 'option2'],
        resRecord: { test: { option1: '选项1', option2: '选项2', option3: '选项3' } },
      };
      render(<FieldFactory {...props} />);

      const select = screen.getByRole('combobox');
      expect(select).toBeInTheDocument();
    });
  });

  describe('onChange处理', () => {
    it('应调用onChange当值变化时', () => {
      let changeValue: any;
      const onChange = (value: any) => {
        changeValue = value;
      };
      render(<FieldFactory {...mockProps} onChange={onChange} />);

      const input = screen.getByLabelText('测试字段');
      fireEvent.change(input, { target: { value: 'new value' } });

      expect(changeValue).toBe('new value');
    });

    it('应调用onBlur当字段失焦时', () => {
      let blurCalled = false;
      const onBlur = () => {
        blurCalled = true;
      };
      render(<FieldFactory {...mockProps} onBlur={onBlur} />);

      const input = screen.getByLabelText('测试字段');
      fireEvent.blur(input);

      expect(blurCalled).toBe(true);
    });
  });

  describe('错误状态', () => {
    it('应显示错误信息', () => {
      render(<FieldFactory {...mockProps} error="必填字段" touched />);

      expect(screen.getByText('必填字段')).toBeInTheDocument();
    });

    it('应在touched为false时显示错误', () => {
      render(<FieldFactory {...mockProps} error="必填字段" touched={false} />);

      expect(screen.getByText('必填字段')).toBeInTheDocument();
    });

    it('应在error为null时不显示错误', () => {
      render(<FieldFactory {...mockProps} error={null} touched />);

      expect(screen.queryByText('必填字段')).not.toBeInTheDocument();
    });
  });

  describe('禁用状态', () => {
    it('应禁用字段当disabled为true', () => {
      render(<FieldFactory {...mockProps} disabled />);

      const input = screen.getByLabelText('测试字段') as HTMLInputElement;
      expect(input.disabled).toBe(true);
    });

    it('应不禁用字段当disabled为false', () => {
      render(<FieldFactory {...mockProps} disabled={false} />);

      const input = screen.getByLabelText('测试字段') as HTMLInputElement;
      expect(input.disabled).toBe(false);
    });
  });

  describe('辅助文本', () => {
    it('应显示helperText', () => {
      const field = { ...mockField, helperText: '请输入内容' };
      render(<FieldFactory {...mockProps} field={field} />);

      expect(screen.getByText('请输入内容')).toBeInTheDocument();
    });

    it('应在helperText为null时不显示', () => {
      render(<FieldFactory {...mockProps} helperText={null} />);

      expect(screen.queryByText('请输入内容')).not.toBeInTheDocument();
    });
  });

  describe('多行文本', () => {
    it('应渲染multiline文本域', () => {
      const field = { ...mockField, multiline: true, rows: 4 };
      render(<FieldFactory {...mockProps} field={field} />);

      const textarea = screen.getByLabelText('测试字段');
      expect(textarea.tagName).toBe('TEXTAREA');
    });

    it('应设置rows属性', () => {
      const field = { ...mockField, multiline: true, rows: 6 };
      render(<FieldFactory {...mockProps} field={field} />);

      const textarea = screen.getByLabelText('测试字段') as HTMLTextAreaElement;
      expect(textarea.rows).toBe(6);
    });
  });

  describe('占位符', () => {
    it('应显示placeholder', () => {
      const field = { ...mockField, placeholder: '请输入测试内容' };
      render(<FieldFactory {...mockProps} field={field} />);

      const input = screen.getByLabelText('测试字段') as HTMLInputElement;
      expect(input.placeholder).toBe('请输入测试内容');
    });
  });

  describe('Select字段特有属性', () => {
    it('应传递resRecord到SelectField', () => {
      const field = { ...mockField, inputType: 'select' as const, resKey: 'options' };
      const props = {
        ...mockProps,
        field,
        resRecord: { options: { opt1: '选项1', opt2: '选项2' } },
      };
      render(<FieldFactory {...props} />);

      const select = screen.getByLabelText('测试字段');
      expect(select).toBeInTheDocument();
    });

    it('应传递formValues到SelectField', () => {
      const field = { ...mockField, inputType: 'select' as const, resKey: 'options' };
      const props = {
        ...mockProps,
        field,
        formValues: { parent: 'value1' },
        resRecord: { options: { opt1: '选项1', opt2: '选项2' } },
      };
      render(<FieldFactory {...props} />);

      const select = screen.getByLabelText('测试字段');
      expect(select).toBeInTheDocument();
    });

    it('应传递fetchedDataCache到SelectField', () => {
      const field = { ...mockField, inputType: 'select' as const, resKey: 'cached' };
      const props = {
        ...mockProps,
        field,
        fetchedDataCache: { cached: { item1: '缓存1', item2: '缓存2' } },
        resRecord: {},
      };
      render(<FieldFactory {...props} />);

      const select = screen.getByLabelText('测试字段');
      expect(select).toBeInTheDocument();
    });
  });

  describe('SelectFetch字段', () => {
    it('应渲染SelectFetchField组件', () => {
      const MockProvider = () => <div>Mock Provider</div>;
      const field = {
        ...mockField,
        inputType: 'selectFetch' as const,
        FetchDataProvider: MockProvider,
      };
      render(<FieldFactory {...mockProps} field={field} />);

      const select = screen.getByLabelText('测试字段');
      expect(select).toBeInTheDocument();
    });

    it('应传递dependValue到SelectFetchField', () => {
      const field = {
        ...mockField,
        inputType: 'selectFetch' as const,
        dependsOn: 'parent',
        fetchDataKey: 'test',
      };
      const props = {
        ...mockProps,
        field,
        formValues: { parent: 'parent-value' },
      };
      render(<FieldFactory {...props} />);

      const select = screen.getByLabelText('测试字段');
      expect(select).toBeInTheDocument();
    });
  });

  describe('字段属性传递', () => {
    it('应传递所有InputFieldConfig属性到具体字段', () => {
      const field = {
        ...mockField,
        placeholder: '占位符',
        required: true,
        helperText: '帮助文本',
      };
      render(<FieldFactory {...mockProps} field={field} />);

      expect(screen.getByLabelText('测试字段 *')).toBeInTheDocument();
    });
  });
});
