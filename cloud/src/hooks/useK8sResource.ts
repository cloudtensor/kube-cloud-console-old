// 云资源管理插件 - 使用 Headlamp K8s 封装的资源管理 Hook

import React from 'react';
import Loader from '@kinvolk/headlamp-plugin/lib/components/common/Loader';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/lib/k8s/KubeObject';
import CRD, { KubeCRD } from '@kinvolk/headlamp-plugin/lib/lib/k8s/crd';
import { K8sResource } from '../types';

// ============================================
// CRD Provider 组件
// ============================================

interface CRDProviderProps {
  crdName: string;
  children?: (crd: CRD, crdName: string) => React.ReactNode;
}

export function CRDProvider({ crdName, children }: CRDProviderProps) {
  try {
    const [crd, error] = CRD.useGet(crdName);

    if (!crd && !error) {
      return React.createElement(Loader, { title: 'translation|Loading custom resource definition' });
    }

    if (error) {
      return React.createElement('div', null, '加载 CRD 失败: ' + (error.message || String(error)));
    }

    if (!children) {
      return React.createElement('div', null, 'No children provided');
    }

    return React.createElement(React.Fragment, null, children(crd!, crdName));
  } catch (err) {
    return React.createElement('div', null, 'CRD Provider 错误: ' + (err as Error).message);
  }
}

// ============================================
// CR Class Provider 组件
// ============================================

interface CRClassProviderProps {
  crd: CRD;
  crdName: string;
  children?: (CRClass: typeof KubeObject<KubeCRD>) => React.ReactNode;
}

export function CRClassProvider({ crd, crdName, children }: CRClassProviderProps) {
  const CRClass: typeof KubeObject<KubeCRD> = React.useMemo(() => {
    return crd.makeCRClass();
  }, [crd, crdName]);

  if (!children) {
    return React.createElement('div', null, 'No children provided');
  }

  return React.createElement(React.Fragment, null, children(CRClass));
}

// ============================================
// 资源列表 Provider
// ============================================

interface ResourceListProviderProps {
  crdName: string;
  labelSelector?: string;
  fieldSelector?: string;
  namespace?: string;
  noLoader?: boolean;
  children: (items: any[] | null, CRClass: typeof KubeObject<KubeCRD>, errors: any) => React.ReactNode;
}

export function ResourceListProvider({
  crdName,
  labelSelector = '',
  fieldSelector = '',
  namespace = '',
  noLoader = false,
  children,
}: ResourceListProviderProps) {
  const renderCRD = (crd: CRD, name: string) => {
    const renderCRClass = (CRClass: typeof KubeObject<KubeCRD>) => {
      try {
        const { items, errors } = CRClass.useList({
          labelSelector: labelSelector || '',
          fieldSelector: fieldSelector || '',
          namespace: namespace || '',
        });

        if (!items && !errors && !noLoader) {
          return React.createElement(Loader, { title: 'translation|Loading resources' });
        }

        if (errors) {
          return React.createElement('div', null, '加载资源失败: ' + (errors.message || String(errors)));
        }

        return React.createElement(React.Fragment, null, children(items || [], CRClass, errors));
      } catch (err) {
        return React.createElement('div', null, '发生错误: ' + (err as Error).message);
      }
    };

    return React.createElement(CRClassProvider, { crd, crdName: name, children: renderCRClass });
  };

  return React.createElement(CRDProvider, { crdName, children: renderCRD });
}

// ============================================
// 资源详情 Provider
// ============================================

interface ResourceDetailProviderProps<T extends K8sResource> {
  crdName: string;
  resourceName: string;
  namespace?: string;
  noLoader?: boolean;
  children: (item: T | null, CRClass: typeof KubeObject<KubeCRD>, error: any) => React.ReactNode;
}

export function ResourceDetailProvider<T extends K8sResource>({
  crdName,
  resourceName,
  namespace = '',
  noLoader = false,
  children,
}: ResourceDetailProviderProps<T>) {
  const renderCRD = (crd: CRD, name: string) => {
    const renderCRClass = (CRClass: typeof KubeObject<KubeCRD>) => {
      const { data, error } = CRClass.useGet(resourceName, namespace);

      if (!data && !error && !noLoader) {
        return React.createElement(Loader, { title: 'translation|Loading resource details' });
      }

      return React.createElement(React.Fragment, null, children(data as T | null, CRClass, error));
    };

    return React.createElement(CRClassProvider, { crd, crdName: name, children: renderCRClass });
  };

  return React.createElement(CRDProvider, { crdName, children: renderCRD });
}

// ============================================
// 资源操作 Hook
// ============================================

export function useResourceOperations(CRClass: typeof KubeObject<KubeCRD>) {
  const create = React.useCallback(
    async (resource: any) => {
      const obj = new CRClass(resource);
      return (obj as any).save();
    },
    [CRClass]
  );

  const remove = React.useCallback(
    async (name: string, namespace?: string) => {
      const { data } = (CRClass as any).useGet(name, namespace);
      if (!data) {
        throw new Error(`Resource ${name} not found`);
      }
      const obj = new CRClass(data);
      return (obj as any).delete();
    },
    [CRClass]
  );

  return { create, remove };
}

// ============================================
// CRD 名称常量
// ============================================

export const VPC_CRD_NAME = 'vpcs.kubeovn.io';
export const SUBNET_CRD_NAME = 'subnets.kubeovn.io';
export const EIP_CRD_NAME = 'ovn-eips.kubeovn.io';
export const SECURITY_GROUP_CRD_NAME = 'security-groups.kubeovn.io';
export const CLOUD_INSTANCE_CRD_NAME = 'cloud-instances.kubeovn.io';
export const DISK_CRD_NAME = 'disks.kubeovn.io';
export const EIP_GROUP_CRD_NAME = 'eip-groups.kubeovn.io';
