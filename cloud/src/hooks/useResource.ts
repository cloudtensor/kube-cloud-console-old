// 云资源管理插件 - 资源管理 Hook

import React, { useState, useEffect, useCallback } from 'react';
import { K8sResource, K8sResourceList, ApiError } from '../types';

interface UseResourceOptions<T> {
  fetchFn: () => Promise<K8sResourceList<T>>;
  autoFetch?: boolean;
}

interface UseResourceReturn<T> {
  data: T[];
  loading: boolean;
  error: ApiError | null;
  refresh: () => Promise<void>;
}

export function useResource<T extends K8sResource>({
  fetchFn,
  autoFetch = true,
}: UseResourceOptions<T>): UseResourceReturn<T> {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  // 使用 ref 来避免 fetchFn 变化导致无限循环
  const fetchFnRef = React.useRef(fetchFn);
  fetchFnRef.current = fetchFn;

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchFnRef.current();
      setData(response.items);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (autoFetch) {
      refresh();
    }
    // 只在组件挂载时执行一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { data, loading, error, refresh };
}

interface UseResourceDetailOptions<T> {
  fetchFn: () => Promise<T>;
  autoFetch?: boolean;
}

interface UseResourceDetailReturn<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | null;
  refresh: () => Promise<void>;
}

export function useResourceDetail<T extends K8sResource>({
  fetchFn,
  autoFetch = true,
}: UseResourceDetailOptions<T>): UseResourceDetailReturn<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  // 使用 ref 来避免 fetchFn 变化导致无限循环
  const fetchFnRef = React.useRef(fetchFn);
  fetchFnRef.current = fetchFn;

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchFnRef.current();
      setData(response);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (autoFetch) {
      refresh();
    }
    // 只在组件挂载时执行一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { data, loading, error, refresh };
}
