// useForm Hook 测试

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useForm } from '../hooks/useForm';
import { FormField } from '../types';

describe('useForm', () => {
  const mockFields: FormField[] = [
    {
      id: 'name',
      label: '名称',
      type: 'text',
      required: true,
      validation: [{ type: 'required', message: '名称不能为空' }],
    },
    {
      id: 'email',
      label: '邮箱',
      type: 'text',
      validation: [
        { type: 'required', message: '邮箱不能为空' },
        { type: 'pattern', value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: '邮箱格式不正确' },
      ],
    },
  ];

  const mockSubmit = vi.fn();

  beforeEach(() => {
    mockSubmit.mockClear();
  });

  it('应初始化表单状态', () => {
    const { result } = renderHook(() =>
      useForm({ fields: mockFields, onSubmit: mockSubmit })
    );

    expect(result.current.values).toEqual({});
    expect(result.current.errors).toEqual({});
    expect(result.current.touched).toEqual({});
    expect(result.current.isSubmitting).toBe(false);
  });

  it('应使用初始值', () => {
    const initialValues = { name: '测试名称' };
    const { result } = renderHook(() =>
      useForm({ fields: mockFields, initialValues, onSubmit: mockSubmit })
    );

    expect(result.current.values).toEqual(initialValues);
  });

  it('应更新字段值', () => {
    const { result } = renderHook(() =>
      useForm({ fields: mockFields, onSubmit: mockSubmit })
    );

    act(() => {
      result.current.setFieldValue('name', '新名称');
    });

    expect(result.current.values.name).toBe('新名称');
    expect(result.current.touched.name).toBe(true);
  });

  it('应验证必填字段', () => {
    const { result } = renderHook(() =>
      useForm({ fields: mockFields, onSubmit: mockSubmit })
    );

    act(() => {
      result.current.setFieldValue('name', '');
    });

    expect(result.current.errors.name).toBe('名称不能为空');
  });

  it('应验证字段格式', () => {
    const { result } = renderHook(() =>
      useForm({ fields: mockFields, onSubmit: mockSubmit })
    );

    act(() => {
      result.current.setFieldValue('email', 'invalid-email');
    });

    expect(result.current.errors.email).toBe('邮箱格式不正确');
  });

  it('应通过验证并提交表单', async () => {
    const { result } = renderHook(() =>
      useForm({ fields: mockFields, onSubmit: mockSubmit })
    );

    act(() => {
      result.current.setFieldValue('name', '有效名称');
      result.current.setFieldValue('email', 'test@example.com');
    });

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mockSubmit).toHaveBeenCalledWith({
      name: '有效名称',
      email: 'test@example.com',
    });
  });

  it('应在验证失败时不提交表单', async () => {
    const { result } = renderHook(() =>
      useForm({ fields: mockFields, onSubmit: mockSubmit })
    );

    // 不设置任何值，直接提交
    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mockSubmit).not.toHaveBeenCalled();
    expect(result.current.errors.name).toBe('名称不能为空');
  });

  it('应重置表单', () => {
    const initialValues = { name: '初始名称' };
    const { result } = renderHook(() =>
      useForm({ fields: mockFields, initialValues, onSubmit: mockSubmit })
    );

    act(() => {
      result.current.setFieldValue('name', '新名称');
    });

    expect(result.current.values.name).toBe('新名称');

    act(() => {
      result.current.reset();
    });

    expect(result.current.values).toEqual(initialValues);
    expect(result.current.errors).toEqual({});
    expect(result.current.touched).toEqual({});
  });

  it('应设置字段 touched 状态', () => {
    const { result } = renderHook(() =>
      useForm({ fields: mockFields, onSubmit: mockSubmit })
    );

    act(() => {
      result.current.setFieldTouched('name', true);
    });

    expect(result.current.touched.name).toBe(true);
  });
});
