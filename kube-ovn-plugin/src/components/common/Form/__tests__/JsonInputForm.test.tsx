import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { JsonInputForm } from '../components/JsonInputForm';
import type { InputFieldConfig } from '../types';

describe('JsonInputForm', () => {
  const mockFields: InputFieldConfig[] = [
    { id: 'name', label: '名称', required: true },
    { id: 'email', label: '邮箱', type: 'email' },
    { id: 'age', label: '年龄', type: 'number' },
    { id: 'enabled', label: '启用', type: 'boolean' },
  ];

  describe('基础渲染', () => {
    it('应渲染所有字段', () => {
      render(<JsonInputForm fields={mockFields} />);
      expect(screen.getByText('名称')).toBeInTheDocument();
      expect(screen.getByText('邮箱')).toBeInTheDocument();
      expect(screen.getByText('年龄')).toBeInTheDocument();
      expect(screen.getByText('启用')).toBeInTheDocument();
    });

    it('应处理空fields数组', () => {
      render(<JsonInputForm fields={[]} />);
      const grid = document.querySelector('.MuiGrid-container');
      expect(grid?.children.length).toBe(0);
    });

    it('应不传入fields时正常渲染', () => {
      render(<JsonInputForm />);
      const grid = document.querySelector('.MuiGrid-container');
      expect(grid?.children.length).toBe(0);
    });

    it('应隐藏hidden为true的字段', () => {
      const hiddenFields: InputFieldConfig[] = [
        { id: 'name', label: '名称', hidden: true },
        { id: 'email', label: '邮箱' },
      ];
      render(<JsonInputForm fields={hiddenFields} />);
      expect(screen.queryByText('名称')).not.toBeInTheDocument();
      expect(screen.getByText('邮箱')).toBeInTheDocument();
    });
  });

  describe('字段类型渲染', () => {
    it('应渲染text类型字段', () => {
      render(<JsonInputForm fields={[{ id: 'name', label: '名称', type: 'text' }]} />);
      const input = screen.getByLabelText('名称');
      expect(input.tagName).toBe('INPUT');
    });

    it('应渲染number类型字段', () => {
      render(<JsonInputForm fields={[{ id: 'age', label: '年龄', type: 'number' }]} />);
      const input = screen.getByLabelText('年龄');
      expect(input.tagName).toBe('INPUT');
    });

    it('应渲染email类型字段', () => {
      render(<JsonInputForm fields={[{ id: 'email', label: '邮箱', type: 'email' }]} />);
      const input = screen.getByLabelText('邮箱');
      expect(input.tagName).toBe('INPUT');
    });

    it('应渲染password类型字段', () => {
      render(<JsonInputForm fields={[{ id: 'password', label: '密码', type: 'password' }]} />);
      const input = screen.getByLabelText('密码');
      expect(input.tagName).toBe('INPUT');
    });

    it('应渲染boolean类型字段', () => {
      render(<JsonInputForm fields={[{ id: 'enabled', label: '启用', type: 'boolean' }]} />);
      const select = screen.getByLabelText('启用');
      expect(select.tagName).toBe('DIV');
    });

    it('应渲染multiline文本域', () => {
      render(<JsonInputForm fields={[{ id: 'description', label: '描述', multiline: true }]} />);
      const textarea = screen.getByLabelText('描述');
      expect(textarea.tagName).toBe('TEXTAREA');
    });
  });

  describe('表单验证', () => {
    it('应在字段失焦时触发验证', async () => {
      const canSubmit = vi.fn();
      render(
        <JsonInputForm
          fields={[{ id: 'name', label: '名称', required: true }]}
          canSubmit={canSubmit}
        />
      );

      const nameInput = screen.getByLabelText('名称');
      fireEvent.blur(nameInput);

      await waitFor(() => {
        expect(canSubmit).toHaveBeenCalledWith(false);
      });
    });

    it('应显示必填字段验证错误', async () => {
      render(<JsonInputForm fields={[{ id: 'name', label: '名称', required: true }]} />);

      const nameInput = screen.getByLabelText('名称');
      fireEvent.blur(nameInput);

      await waitFor(() => {
        expect(screen.getByText(/表单存在错误/i)).toBeInTheDocument();
      });
    });

    it('应在值有效时显示验证成功', async () => {
      render(<JsonInputForm fields={[{ id: 'name', label: '名称', required: true }]} />);

      const nameInput = screen.getByLabelText('名称');
      fireEvent.change(nameInput, { target: { value: 'test' } });
      fireEvent.blur(nameInput);

      await waitFor(() => {
        expect(screen.getByText(/表单验证通过/i)).toBeInTheDocument();
      });
    });

    it('应在字段变化时调用onChange', async () => {
      const onChange = vi.fn();
      render(
        <JsonInputForm
          fields={[{ id: 'name', label: '名称', required: true }]}
          onChange={onChange}
        />
      );

      const nameInput = screen.getByLabelText('名称');
      fireEvent.change(nameInput, { target: { value: 'test' } });

      await waitFor(
        () => {
          expect(onChange).toHaveBeenCalled();
        },
        { timeout: 1000 }
      );
    });

    it('应在验证失败时调用canSubmit(false)', async () => {
      const canSubmit = vi.fn();
      render(
        <JsonInputForm
          fields={[{ id: 'name', label: '名称', required: true }]}
          canSubmit={canSubmit}
        />
      );

      const nameInput = screen.getByLabelText('名称');
      fireEvent.blur(nameInput);

      await waitFor(() => {
        expect(canSubmit).toHaveBeenCalledWith(false);
      });
    });

    it('应在验证通过时调用canSubmit(true)', async () => {
      const canSubmit = vi.fn();
      render(
        <JsonInputForm
          fields={[{ id: 'name', label: '名称', required: true }]}
          canSubmit={canSubmit}
        />
      );

      const nameInput = screen.getByLabelText('名称');
      fireEvent.change(nameInput, { target: { value: 'test' } });

      await waitFor(
        () => {
          expect(canSubmit).toHaveBeenCalledWith(true);
        },
        { timeout: 1000 }
      );
    });
  });

  describe('JSON预览', () => {
    it('应在showPreview为true时显示预览', () => {
      render(<JsonInputForm fields={mockFields} showPreview />);
      expect(screen.getByText('{')).toBeInTheDocument();
    });

    it('应在showPreview为false时不显示预览', () => {
      render(<JsonInputForm fields={mockFields} showPreview={false} />);
      expect(screen.queryByText('{')).not.toBeInTheDocument();
    });

    it('应实时更新JSON预览', () => {
      render(<JsonInputForm fields={[{ id: 'name', label: '名称' }]} showPreview />);

      const nameInput = screen.getByLabelText('名称');
      fireEvent.change(nameInput, { target: { value: 'test' } });

      const preview = screen.getByText('test');
      expect(preview).toBeInTheDocument();
    });
  });

  describe('初始值处理', () => {
    it('应使用initialData作为初始值', () => {
      const initialData = { name: 'John', age: 30 };
      render(<JsonInputForm fields={mockFields} initialData={initialData} />);

      const nameInput = screen.getByLabelText('名称') as HTMLInputElement;
      expect(nameInput.value).toBe('John');
    });

    it('应使用字段defaultValue作为初始值', () => {
      const fieldsWithDefault: InputFieldConfig[] = [
        { id: 'name', label: '名称', defaultValue: 'default name' },
      ];
      render(<JsonInputForm fields={fieldsWithDefault} />);

      const nameInput = screen.getByLabelText('名称') as HTMLInputElement;
      expect(nameInput.value).toBe('default name');
    });

    it('应优先使用initialData而非defaultValue', () => {
      const fieldsWithDefault: InputFieldConfig[] = [
        { id: 'name', label: '名称', defaultValue: 'default name' },
      ];
      const initialData = { name: 'initial name' };
      render(<JsonInputForm fields={fieldsWithDefault} initialData={initialData} />);

      const nameInput = screen.getByLabelText('名称') as HTMLInputElement;
      expect(nameInput.value).toBe('initial name');
    });
  });

  describe('字段禁用', () => {
    it('应禁用disabled为true的字段', () => {
      const disabledFields: InputFieldConfig[] = [{ id: 'name', label: '名称', disabled: true }];
      render(<JsonInputForm fields={disabledFields} />);

      const nameInput = screen.getByLabelText('名称') as HTMLInputElement;
      expect(nameInput.disabled).toBe(true);
    });

    it('应禁用helperText显示', () => {
      const helperFields: InputFieldConfig[] = [
        { id: 'name', label: '名称', helperText: '请输入名称' },
      ];
      render(<JsonInputForm fields={helperFields} />);

      expect(screen.getByText('请输入名称')).toBeInTheDocument();
    });
  });

  describe('字段互斥', () => {
    it('应在一个字段有值时禁用互斥字段', () => {
      const mutuallyExclusiveFields: InputFieldConfig[] = [
        { id: 'fixedIP', label: '固定IP', mutuallyExclusiveWith: 'subnet' },
        { id: 'subnet', label: '子网', mutuallyExclusiveWith: 'fixedIP' },
      ];
      render(<JsonInputForm fields={mutuallyExclusiveFields} />);

      const fixedIPInput = screen.getByLabelText('固定IP') as HTMLInputElement;
      const subnetInput = screen.getByLabelText('子网') as HTMLInputElement;

      fireEvent.change(fixedIPInput, { target: { value: '192.168.1.100' } });

      expect(subnetInput.disabled).toBe(true);
    });

    it('应在互斥字段清空时重新启用', () => {
      const mutuallyExclusiveFields: InputFieldConfig[] = [
        { id: 'fixedIP', label: '固定IP', mutuallyExclusiveWith: 'subnet' },
        { id: 'subnet', label: '子网', mutuallyExclusiveWith: 'fixedIP' },
      ];
      render(<JsonInputForm fields={mutuallyExclusiveFields} />);

      const fixedIPInput = screen.getByLabelText('固定IP') as HTMLInputElement;
      const subnetInput = screen.getByLabelText('子网') as HTMLInputElement;

      fireEvent.change(fixedIPInput, { target: { value: '192.168.1.100' } });
      fireEvent.change(fixedIPInput, { target: { value: '' } });

      expect(subnetInput.disabled).toBe(false);
    });
  });

  describe('动态功能', () => {
    it('应根据dynamicDisabled动态禁用字段', async () => {
      const dynamicFields: InputFieldConfig[] = [
        { id: 'enable', label: '启用', type: 'boolean' },
        {
          id: 'config',
          label: '配置',
          dynamicDisabled: ({ formValues }) => !formValues['enable'],
        },
      ];
      render(<JsonInputForm fields={dynamicFields} />);

      const enableSelect = screen.getByLabelText('启用');
      const configInput = screen.getByLabelText('配置') as HTMLInputElement;

      expect(configInput.disabled).toBe(true);

      fireEvent.mouseDown(enableSelect);
      fireEvent.click(screen.getByText('True'));

      await waitFor(() => {
        expect(configInput.disabled).toBe(false);
      });
    });

    it('应根据dynamicHelperText动态显示帮助文本', () => {
      const dynamicHelperFields: InputFieldConfig[] = [
        { id: 'count', label: '数量', type: 'number' },
        {
          id: 'info',
          label: '信息',
          dynamicHelperText: ({ formValues }) => (formValues['count'] > 10 ? '超过限制' : '正常'),
        },
      ];
      render(<JsonInputForm fields={dynamicHelperFields} />);

      const countInput = screen.getByLabelText('数量') as HTMLInputElement;
      fireEvent.change(countInput, { target: { value: '15' } });

      expect(screen.getByText('超过限制')).toBeInTheDocument();
    });
  });

  describe('onValidationChange回调', () => {
    it('应在验证状态改变时调用onValidationChange', async () => {
      const onValidationChange = vi.fn();
      render(
        <JsonInputForm
          fields={[{ id: 'name', label: '名称', required: true }]}
          onValidationChange={onValidationChange}
        />
      );

      const nameInput = screen.getByLabelText('名称');
      fireEvent.change(nameInput, { target: { value: 'test' } });

      await waitFor(
        () => {
          expect(onValidationChange).toHaveBeenCalledWith(true);
        },
        { timeout: 1000 }
      );
    });
  });

  describe('Grid布局', () => {
    it('应应用gridXs属性', () => {
      const gridFields: InputFieldConfig[] = [{ id: 'name', label: '名称', gridXs: 6 }];
      render(<JsonInputForm fields={gridFields} />);
      const gridItem = document.querySelector('.MuiGrid-item') as HTMLElement;
      expect(gridItem.style.flexBasis).toContain('50%');
    });

    it('应应用gridSm属性', () => {
      const gridFields: InputFieldConfig[] = [{ id: 'name', label: '名称', gridSm: 4 }];
      render(<JsonInputForm fields={gridFields} />);
      const gridItem = document.querySelector('.MuiGrid-item');
      expect(gridItem).toBeInTheDocument();
    });

    it('应默认gridMd为12', () => {
      const gridFields: InputFieldConfig[] = [{ id: 'name', label: '名称' }];
      render(<JsonInputForm fields={gridFields} />);
      const gridItem = document.querySelector('.MuiGrid-item');
      expect(gridItem).toBeInTheDocument();
    });
  });

  describe('postProcessor', () => {
    it('应应用postProcessor处理JSON', async () => {
      const postProcessor = (data: Record<string, any>) => {
        data.processed = true;
        return data;
      };
      render(
        <JsonInputForm
          fields={[{ id: 'name', label: '名称' }]}
          showPreview
          postProcessor={postProcessor}
        />
      );

      const nameInput = screen.getByLabelText('名称');
      fireEvent.change(nameInput, { target: { value: 'test' } });

      await waitFor(() => {
        expect(screen.getByText('processed')).toBeInTheDocument();
      });
    });
  });
});
