import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { JsonInputForm } from '../components/JsonInputForm';
import type { InputFieldConfig } from '../types';

describe('SelectFields', () => {
  const mockResRecord = {
    namespaces: { default: '默认', production: '生产', staging: '预发' },
    strategies: { RollingUpdate: '滚动更新', Recreate: '重建', OnDelete: '删除时重建' },
    sizes: { small: '2核4G', medium: '4核8G', large: '8核16G' },
  };

  describe('静态Select数据', () => {
    it('应从resRecord获取并渲染静态数据', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'namespace',
          label: '命名空间',
          inputType: 'select',
          resKey: 'namespaces',
        },
      ];
      render(<JsonInputForm fields={fields} resRecord={mockResRecord} />);

      const select = screen.getByLabelText('命名空间');
      expect(select).toBeInTheDocument();

      fireEvent.mouseDown(select);

      expect(screen.getByText('default (默认)')).toBeInTheDocument();
      expect(screen.getByText('production (生产)')).toBeInTheDocument();
      expect(screen.getByText('staging (预发)')).toBeInTheDocument();
    });

    it('应使用默认值初始化静态select', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'namespace',
          label: '命名空间',
          inputType: 'select',
          resKey: 'namespaces',
          defaultValue: 'production',
        },
      ];
      render(<JsonInputForm fields={fields} resRecord={mockResRecord} />);

      const select = screen.getByLabelText('命名空间');
      expect(select).toHaveTextContent('production (生产)');
    });

    it('应使用initialData初始化静态select', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'namespace',
          label: '命名空间',
          inputType: 'select',
          resKey: 'namespaces',
        },
      ];
      const initialData = { namespace: 'staging' };
      render(<JsonInputForm fields={fields} resRecord={mockResRecord} initialData={initialData} />);

      const select = screen.getByLabelText('命名空间');
      expect(select).toHaveTextContent('staging (预发)');
    });

    it('应处理空resRecord', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'namespace',
          label: '命名空间',
          inputType: 'select',
          resKey: 'namespaces',
        },
      ];
      render(<JsonInputForm fields={fields} resRecord={{}} />);

      const select = screen.getByLabelText('命名空间');
      expect(select).toBeInTheDocument();
    });

    it('应处理不存在的resKey', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'namespace',
          label: '命名空间',
          inputType: 'select',
          resKey: 'nonexistent',
        },
      ];
      render(<JsonInputForm fields={fields} resRecord={mockResRecord} />);

      const select = screen.getByLabelText('命名空间');
      expect(select).toBeInTheDocument();
    });
  });

  describe('SelectFetch动态获取数据', () => {
    const MockFetchDataProvider: React.FC<{
      setResRecord: (data: Record<string, any>) => void;
      dependValue?: string;
      children?: React.ReactNode;
    }> = ({ setResRecord, children }) => {
      React.useEffect(() => {
        setResRecord({
          dynamicData: {
            item1: '动态项目1',
            item2: '动态项目2',
            item3: '动态项目3',
          },
        });
      }, [setResRecord]);

      return <>{children}</>;
    };

    it('应通过FetchDataProvider获取数据', async () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'dynamic',
          label: '动态选择',
          inputType: 'selectFetch',
          fetchDataKey: 'dynamicData',
          FetchDataProvider: MockFetchDataProvider,
        },
      ];
      render(<JsonInputForm fields={fields} />);

      const select = screen.getByLabelText('动态选择');
      expect(select).toBeInTheDocument();

      fireEvent.mouseDown(select);

      await waitFor(() => {
        expect(screen.getByText('item1 (动态项目1)')).toBeInTheDocument();
        expect(screen.getByText('item2 (动态项目2)')).toBeInTheDocument();
      });
    });

    it('应使用dependValue作为依赖参数', async () => {
      const mockSetResRecord = vi.fn();
      const MockDependentProvider: React.FC<{
        setResRecord: (data: Record<string, any>) => void;
        dependValue?: string;
        children?: React.ReactNode;
      }> = ({ setResRecord, dependValue, children }) => {
        React.useEffect(() => {
          setResRecord({
            dependentData: {
              [dependValue || 'default']: `选项-${dependValue || 'default'}`,
            },
          });
        }, [setResRecord, dependValue]);

        return <>{children}</>;
      };

      const fields: InputFieldConfig[] = [
        {
          id: 'parent',
          label: '父级',
          inputType: 'select',
          resKey: 'parentOptions',
        },
        {
          id: 'child',
          label: '子级',
          inputType: 'selectFetch',
          dependsOn: 'parent',
          fetchDataKey: 'dependentData',
          FetchDataProvider: MockDependentProvider,
        },
      ];

      const parentResRecord = {
        parentOptions: { option1: '选项1', option2: '选项2' },
      };

      render(<JsonInputForm fields={fields} resRecord={parentResRecord} />);

      const parentSelect = screen.getByLabelText('父级');
      fireEvent.mouseDown(parentSelect);
      fireEvent.click(screen.getByText('option1 (选项1)'));

      await waitFor(() => {
        expect(screen.getByText('选项-option1')).toBeInTheDocument();
      });
    });

    it('应缓存获取的数据', () => {
      const fetchCalls = vi.fn();
      const MockCachingProvider: React.FC<{
        setResRecord: (data: Record<string, any>) => void;
        children?: React.ReactNode;
      }> = ({ setResRecord, children }) => {
        React.useEffect(() => {
          fetchCalls();
          setResRecord({
            cachedData: { item1: '缓存项1', item2: '缓存项2' },
          });
        }, [setResRecord]);

        return <>{children}</>;
      };

      const fields: InputFieldConfig[] = [
        {
          id: 'cached',
          label: '缓存选择',
          inputType: 'selectFetch',
          fetchDataKey: 'cachedData',
          FetchDataProvider: MockCachingProvider,
        },
      ];

      const { rerender } = render(<JsonInputForm fields={fields} />);
      expect(fetchCalls).toHaveBeenCalledTimes(1);

      rerender(<JsonInputForm fields={fields} />);
      expect(fetchCalls).toHaveBeenCalledTimes(2);
    });
  });

  describe('MultiSelect多选', () => {
    it('应支持多选多个选项', async () => {
      const multiSelectFields: InputFieldConfig[] = [
        {
          id: 'tags',
          label: '标签',
          inputType: 'select',
          resKey: 'strategies',
          multiSelect: true,
        },
      ];

      render(<JsonInputForm fields={multiSelectFields} resRecord={mockResRecord} />);

      const select = screen.getByRole('combobox');
      fireEvent.mouseDown(select);

      fireEvent.click(screen.getByText('RollingUpdate (滚动更新)'));
      fireEvent.click(screen.getByText('Recreate (重建)'));

      await waitFor(() => {
        expect(screen.getByText('RollingUpdate (滚动更新)')).toBeInTheDocument();
        expect(screen.getByText('Recreate (重建)')).toBeInTheDocument();
      });
    });

    it('应限制最大选择数量maxSelectCount', async () => {
      const maxSelectFields: InputFieldConfig[] = [
        {
          id: 'tags',
          label: '标签',
          inputType: 'select',
          resKey: 'strategies',
          multiSelect: true,
          maxSelectCount: 2,
        },
      ];

      render(<JsonInputForm fields={maxSelectFields} resRecord={mockResRecord} />);

      const select = screen.getByRole('combobox');
      fireEvent.mouseDown(select);

      fireEvent.click(screen.getByText('RollingUpdate (滚动更新)'));
      fireEvent.click(screen.getByText('Recreate (重建)'));

      const thirdOption = screen.getByText('OnDelete (删除时重建)');
      expect(thirdOption.parentElement).toHaveClass('disabled');
    });

    it('应输出array格式JSON', async () => {
      const arrayFormatFields: InputFieldConfig[] = [
        {
          id: 'tags',
          label: '标签',
          inputType: 'select',
          resKey: 'strategies',
          multiSelect: true,
          multiValueFormat: 'array',
        },
      ];

      const onChange = vi.fn();
      render(
        <JsonInputForm fields={arrayFormatFields} resRecord={mockResRecord} onChange={onChange} />
      );

      const select = screen.getByRole('combobox');
      fireEvent.mouseDown(select);
      fireEvent.click(screen.getByText('RollingUpdate (滚动更新)'));
      fireEvent.click(screen.getByText('Recreate (重建)'));

      await waitFor(() => {
        const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
        const parsed = JSON.parse(lastCall);
        expect(Array.isArray(parsed.tags)).toBe(true);
      });
    });

    it('应输出object格式JSON', async () => {
      const objectFormatFields: InputFieldConfig[] = [
        {
          id: 'labels',
          label: '标签',
          inputType: 'select',
          resKey: 'strategies',
          multiSelect: true,
          multiValueFormat: 'object',
        },
      ];

      const onChange = vi.fn();
      render(
        <JsonInputForm fields={objectFormatFields} resRecord={mockResRecord} onChange={onChange} />
      );

      const select = screen.getByRole('combobox');
      fireEvent.mouseDown(select);
      fireEvent.click(screen.getByText('RollingUpdate (滚动更新)'));
      fireEvent.click(screen.getByText('Recreate (重建)'));

      await waitFor(() => {
        const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
        const parsed = JSON.parse(lastCall);
        expect(typeof parsed.labels).toBe('object');
        expect(parsed.labels.RollingUpdate).toBe('滚动更新');
      });
    });

    it('应初始化多选默认值', () => {
      const multiSelectFields: InputFieldConfig[] = [
        {
          id: 'tags',
          label: '标签',
          inputType: 'select',
          resKey: 'strategies',
          multiSelect: true,
          defaultValue: ['RollingUpdate', 'Recreate'],
        },
      ];

      render(<JsonInputForm fields={multiSelectFields} resRecord={mockResRecord} />);

      expect(screen.getByText('RollingUpdate (滚动更新)')).toBeInTheDocument();
      expect(screen.getByText('Recreate (重建)')).toBeInTheDocument();
    });

    it('应从initialData初始化多选值', () => {
      const multiSelectFields: InputFieldConfig[] = [
        {
          id: 'tags',
          label: '标签',
          inputType: 'select',
          resKey: 'strategies',
          multiSelect: true,
        },
      ];

      const initialData = { tags: ['RollingUpdate', 'OnDelete'] } as any;
      render(
        <JsonInputForm
          fields={multiSelectFields}
          resRecord={mockResRecord}
          initialData={initialData}
        />
      );

      expect(screen.getByText('RollingUpdate (滚动更新)')).toBeInTheDocument();
      expect(screen.getByText('OnDelete (删除时重建)')).toBeInTheDocument();
    });

    it('应验证必填的多选字段', async () => {
      const requiredMultiSelectFields: InputFieldConfig[] = [
        {
          id: 'tags',
          label: '标签',
          inputType: 'select',
          resKey: 'strategies',
          multiSelect: true,
          required: true,
        },
      ];

      const canSubmit = vi.fn();
      render(
        <JsonInputForm
          fields={requiredMultiSelectFields}
          resRecord={mockResRecord}
          canSubmit={canSubmit}
        />
      );

      const select = screen.getByRole('combobox');
      fireEvent.blur(select);

      await waitFor(() => {
        expect(canSubmit).toHaveBeenCalledWith(false);
      });
    });

    it('应支持键值对对象格式', async () => {
      const keyValueFields: InputFieldConfig[] = [
        {
          id: 'env',
          label: '环境变量',
          inputType: 'select',
          resKey: 'strategies',
          multiSelect: true,
          multiValueFormat: 'object',
          valueType: 'keyValueObject',
          keyValueObjectConfig: { keyValueSeparator: '=' },
        },
      ];

      const onChange = vi.fn();
      render(
        <JsonInputForm fields={keyValueFields} resRecord={mockResRecord} onChange={onChange} />
      );

      const select = screen.getByRole('combobox');
      fireEvent.mouseDown(select);
      fireEvent.click(screen.getByText('RollingUpdate (滚动更新)'));
      fireEvent.click(screen.getByText('Recreate (重建)'));

      await waitFor(() => {
        const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
        const parsed = JSON.parse(lastCall);
        expect(typeof parsed.env).toBe('object');
      });
    });

    it('应支持自定义选项内容getMenuItemContent', () => {
      const customFields: InputFieldConfig[] = [
        {
          id: 'size',
          label: '规格',
          inputType: 'select',
          resKey: 'sizes',
          getMenuItemContent: (key, value) => `${key} - ${value}`,
        },
      ];

      render(<JsonInputForm fields={customFields} resRecord={mockResRecord} />);

      const select = screen.getByLabelText('规格');
      fireEvent.mouseDown(select);

      expect(screen.getByText('small - 2核4G')).toBeInTheDocument();
      expect(screen.getByText('medium - 4核8G')).toBeInTheDocument();
      expect(screen.getByText('large - 8核16G')).toBeInTheDocument();
    });

    it('应使用withValues处理多选字段', async () => {
      const withValuesFields: InputFieldConfig[] = [
        {
          id: 'ports',
          label: '端口',
          inputType: 'select',
          resKey: 'strategies',
          multiSelect: true,
          multiValueFormat: 'array',
          withValues: { 'spec.ports': '$thisValue' },
        },
      ];

      const onChange = vi.fn();
      render(
        <JsonInputForm fields={withValuesFields} resRecord={mockResRecord} onChange={onChange} />
      );

      const select = screen.getByRole('combobox');
      fireEvent.mouseDown(select);
      fireEvent.click(screen.getByText('RollingUpdate (滚动更新)'));
      fireEvent.click(screen.getByText('Recreate (重建)'));

      await waitFor(() => {
        const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
        const parsed = JSON.parse(lastCall);
        expect(Array.isArray(parsed.spec.ports)).toBe(true);
      });
    });
  });

  describe('Select验证', () => {
    it('应验证必填的select字段', async () => {
      const requiredSelectFields: InputFieldConfig[] = [
        {
          id: 'namespace',
          label: '命名空间',
          inputType: 'select',
          resKey: 'namespaces',
          required: true,
        },
      ];

      const canSubmit = vi.fn();
      render(
        <JsonInputForm
          fields={requiredSelectFields}
          resRecord={mockResRecord}
          canSubmit={canSubmit}
        />
      );

      const select = screen.getByLabelText('命名空间');
      fireEvent.blur(select);

      await waitFor(() => {
        expect(canSubmit).toHaveBeenCalledWith(false);
      });
    });

    it('应通过有效的select验证', async () => {
      const requiredSelectFields: InputFieldConfig[] = [
        {
          id: 'namespace',
          label: '命名空间',
          inputType: 'select',
          resKey: 'namespaces',
          required: true,
        },
      ];

      const canSubmit = vi.fn();
      render(
        <JsonInputForm
          fields={requiredSelectFields}
          resRecord={mockResRecord}
          canSubmit={canSubmit}
        />
      );

      const select = screen.getByLabelText('命名空间');
      fireEvent.mouseDown(select);
      fireEvent.click(screen.getByText('default (默认)'));

      await waitFor(() => {
        expect(canSubmit).toHaveBeenCalledWith(true);
      });
    });
  });

  describe('Select与withValues', () => {
    it('应使用withValues映射select值', async () => {
      const withValuesFields: InputFieldConfig[] = [
        {
          id: 'strategy',
          label: '策略',
          inputType: 'select',
          resKey: 'strategies',
          withValues: { 'spec.strategy': '$thisValue' },
        },
      ];

      const onChange = vi.fn();
      render(
        <JsonInputForm fields={withValuesFields} resRecord={mockResRecord} onChange={onChange} />
      );

      const select = screen.getByLabelText('策略');
      fireEvent.mouseDown(select);
      fireEvent.click(screen.getByText('RollingUpdate (滚动更新)'));

      await waitFor(() => {
        const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
        const parsed = JSON.parse(lastCall);
        expect(parsed.spec.strategy).toBe('RollingUpdate');
      });
    });

    it('应使用withValues中的占位符', async () => {
      const placeholderFields: InputFieldConfig[] = [
        { id: 'version', label: '版本' },
        {
          id: 'image',
          label: '镜像',
          inputType: 'select',
          resKey: 'strategies',
          withValues: { 'spec.image': '{{version}}-$thisValue' },
        },
      ];

      const onChange = vi.fn();
      render(
        <JsonInputForm fields={placeholderFields} resRecord={mockResRecord} onChange={onChange} />
      );

      const versionInput = screen.getByLabelText('版本');
      fireEvent.change(versionInput, { target: { value: 'v1.0' } });

      const imageSelect = screen.getByLabelText('镜像');
      fireEvent.mouseDown(imageSelect);
      fireEvent.click(screen.getByText('RollingUpdate (滚动更新)'));

      await waitFor(() => {
        const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
        const parsed = JSON.parse(lastCall);
        expect(parsed.spec.image).toBe('v1.0-RollingUpdate');
      });
    });
  });

  describe('Select disabled状态', () => {
    it('应支持disabled属性', () => {
      const disabledSelectFields: InputFieldConfig[] = [
        {
          id: 'namespace',
          label: '命名空间',
          inputType: 'select',
          resKey: 'namespaces',
          disabled: true,
        },
      ];

      render(<JsonInputForm fields={disabledSelectFields} resRecord={mockResRecord} />);

      const select = screen.getByLabelText('命名空间');
      expect(select).toHaveClass('Mui-disabled');
    });

    it('应通过互斥关系禁用select', () => {
      const mutuallyExclusiveSelectFields: InputFieldConfig[] = [
        {
          id: 'fixedIP',
          label: '固定IP',
        },
        {
          id: 'subnet',
          label: '子网',
          inputType: 'select',
          resKey: 'namespaces',
          mutuallyExclusiveWith: 'fixedIP',
        },
      ];

      render(<JsonInputForm fields={mutuallyExclusiveSelectFields} resRecord={mockResRecord} />);

      const fixedIPInput = screen.getByLabelText('固定IP');
      const subnetSelect = screen.getByLabelText('子网');

      fireEvent.change(fixedIPInput, { target: { value: '192.168.1.100' } });

      expect(subnetSelect).toHaveClass('Mui-disabled');
    });

    it('应通过dynamicDisabled动态禁用select', async () => {
      const dynamicDisabledSelectFields: InputFieldConfig[] = [
        { id: 'enable', label: '启用', type: 'boolean' },
        {
          id: 'dynamic',
          label: '动态选择',
          inputType: 'select',
          resKey: 'namespaces',
          dynamicDisabled: ({ formValues }) => !formValues['enable'],
        },
      ];

      render(<JsonInputForm fields={dynamicDisabledSelectFields} resRecord={mockResRecord} />);

      const dynamicSelect = screen.getByLabelText('动态选择');
      expect(dynamicSelect).toHaveClass('Mui-disabled');

      const enableSelect = screen.getByLabelText('启用');
      fireEvent.mouseDown(enableSelect);
      fireEvent.click(screen.getByText('true'));

      await waitFor(() => {
        expect(dynamicSelect).not.toHaveClass('Mui-disabled');
      });
    });
  });
});
