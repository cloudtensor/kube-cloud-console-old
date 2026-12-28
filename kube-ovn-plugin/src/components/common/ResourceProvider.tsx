import Loader from '@kinvolk/headlamp-plugin/lib/CommonComponents/Loader';
import { ResourceClasses } from '@kinvolk/headlamp-plugin/lib/k8s';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import CRD, { KubeCRD } from '@kinvolk/headlamp-plugin/lib/k8s/crd';
import React from 'react';
import { getSubnetLabel, INSTANCE_LABEL } from '../../constants';
import { EIP_GREOUP_PROVIDER_KEY, EIP_GROUP_LABEL } from '../../constants';
import { getJsonPathValueStr } from '../../utils/jsonUtil';

/// 提取器
interface DataExtractorProps {
  items: any[];
  setResRecord: (record: Record<string, any>) => void;
  recordKey: string | ((item: any) => string);
  getKeyValue: (item: any) => [string, any] | [string, any][] | null;
  children?: React.ReactNode | (() => React.ReactNode);
}

export function DataExtractor({
  items,
  setResRecord,
  recordKey,
  getKeyValue,
  children,
}: DataExtractorProps) {
  const data = React.useMemo(() => {
    if (items && items.length > 0) {
      return items.reduce((acc, item) => {
        const result = getKeyValue(item);

        if (result && result.length > 0) {
          // 支持数组格式 [[key, value], ...]
          if (Array.isArray(result[0])) {
            // 遍历数组中的所有键值对
            result.forEach(([key, value]) => {
              if (key) {
                acc[key] = value;
              }
            });
          } else {
            // 原有格式 [key, value]
            const [key, value] = result;
            if (key) {
              acc[key] = value;
            }
          }
        }

        return acc;
      }, {});
    }
    return {};
  }, [items]);

  React.useEffect(() => {
    setResRecord(prev => ({
      ...prev,
      [recordKey as string]: data,
    }));
    console.log('JsonInputForm DataExtractor recordKey data : ', recordKey, data);
  }, [data, recordKey, setResRecord]);

  return typeof children === 'function' ? children() : children;
}

export function DataExtractor2({
  items,
  setResRecord,
  recordKey, // 改为函数
  getKeyValue,
  children,
}: DataExtractorProps) {
  const data = React.useMemo(() => {
    if (items && items.length > 0) {
      return items.reduce((acc, item) => {
        const result = getKeyValue(item);
        if (result) {
          const [valueKey, value] = result;
          if (valueKey) {
            // recordKey 是函数，根据 item 动态决定存到哪个 key 下
            const key = typeof recordKey === 'function' ? recordKey(item) : recordKey;

            if (!acc[key]) acc[key] = {};
            acc[key][valueKey] = value;
          }
        }
        return acc;
      }, {});
    }
    return {};
  }, [items]);

  React.useEffect(() => {
    setResRecord(prev => ({ ...prev, ...data }));
  }, [data]);

  return typeof children === 'function' ? children() : children;
}

export function DataExtractor3({
  items,
  setResRecord,
  recordKey,
  getKeyValue,
  children,
  spreadToRoot = false, // 新增参数：是否直接展开到根级别
}: DataExtractorProps & { spreadToRoot?: boolean }) {
  const data = React.useMemo(() => {
    if (items && items.length > 0) {
      return items.reduce((acc, item) => {
        const result = getKeyValue(item);

        // 支持 recordKey 为函数（来自 DataExtractor2 的功能）
        const resolvedKey = typeof recordKey === 'function' ? recordKey(item) : recordKey;

        if (result && result.length > 0) {
          // 情况1: 数组格式 [[key, value], ...]（DataExtractor 原有）
          if (Array.isArray(result[0])) {
            result.forEach(([key, value]) => {
              if (key) {
                // 如果是函数 key 或需要展开
                if (typeof recordKey === 'function') {
                  if (!acc[resolvedKey]) acc[resolvedKey] = {};
                  acc[resolvedKey][key] = value;
                } else {
                  acc[key] = value;
                }
              }
            });
          }
          // 情况2: 单个键值对 [key, value]（DataExtractor2 风格）
          else {
            const [key, value] = result;
            if (key) {
              if (typeof recordKey === 'function') {
                // DataExtractor2 的嵌套结构
                if (!acc[resolvedKey]) acc[resolvedKey] = {};
                acc[resolvedKey][key] = value;
              } else {
                acc[key] = value;
              }
            }
          }
        }

        return acc;
      }, {});
    }
    return {};
  }, [items]);

  React.useEffect(() => {
    if (spreadToRoot) {
      // DataExtractor2 的展开方式
      setResRecord(prev => ({ ...prev, ...data }));
    } else {
      // DataExtractor 原有的包装方式
      setResRecord(prev => ({
        ...prev,
        [recordKey as string]: data,
      }));
    }
  }, [data, setResRecord]);

  return typeof children === 'function' ? children() : children;
}

interface BatchExtractorConfig {
  items: any[];
  recordKey: string;
  getKeyValue: (item: any) => [string, any] | null;
}

interface BatchDataExtractorProps {
  configs: BatchExtractorConfig[];
  setResRecord: (record: Record<string, any>) => void;
  children?: React.ReactNode | (() => React.ReactNode);
}

export function BatchDataExtractor({ configs, setResRecord, children }: BatchDataExtractorProps) {
  const allData = React.useMemo(() => {
    const result: Record<string, any> = {};
    for (const { items, recordKey, getKeyValue } of configs) {
      if (items && items.length > 0) {
        result[recordKey] = items.reduce((acc, item) => {
          const res = getKeyValue(item);
          if (res) {
            const [key, value] = res;
            if (key) acc[key] = value;
          }
          return acc;
        }, {});
      } else {
        result[recordKey] = {};
      }
    }
    return result;
  }, [configs]);

  React.useEffect(() => {
    setResRecord(prev => ({ ...prev, ...allData }));
  }, [allData, setResRecord]);

  return typeof children === 'function' ? children() : children;
}

////// Provider
export function CRDProvider({ crdName, children }) {
  const [crd, error] = CRD.useGet(crdName);

  if (!crd && !error) {
    console.log('CRDProvider error: ', crdName);
    return <Loader title={'translation|Loading custom resource definition'} />;
  }
  return children(crd, crdName);
}

export function CRClassProvider({ crd, crdName, children }) {
  const CRClass: typeof KubeObject<KubeCRD> = React.useMemo(() => {
    return crd.makeCRClass();
  }, [crd, crdName]);

  return children(CRClass);
}

export function CRIListProvider({
  crdName,
  children,
  labelSelector = '',
  fieldSelector = '',
  namespace = '',
  noLoader = false,
}) {
  const ret = CRClass => {
    const { items, errors } = CRClass.useList({
      labelSelector: labelSelector || '',
      fieldSelector: fieldSelector || '',
      namespace: namespace || '',
    });
    if (!items && !errors) {
      console.log('CRIListProvider error: ', CRClass.kind, labelSelector);
      if (!noLoader) return <Loader title={'translation|Loading custom resource definition'} />;
    }

    return children(items, CRClass);
  };
  return (
    <CRDProvider crdName={crdName}>
      {(crd, crdName) => (
        <CRClassProvider crd={crd} crdName={crdName}>
          {CRClass => ret(CRClass)}
        </CRClassProvider>
      )}
    </CRDProvider>
  );
}

export function CRIProvider({ crdName, criName, children, noLoader = false, namespace = '' }) {
  const ret = CRClass => {
    const { data, error } = CRClass.useGet(criName, namespace);
    if (!data && !error) {
      console.log('CRIProvider error: ', CRClass.kind, criName);
      if (!noLoader) return <Loader title={'translation|Loading custom resource definition'} />;
    }
    console.log('CRIProvider data: ', data);
    return children(data);
  };
  return (
    <CRDProvider crdName={crdName}>
      {(crd, crdName) => (
        <CRClassProvider crd={crd} crdName={crdName}>
          {CRClass => ret(CRClass)}
        </CRClassProvider>
      )}
    </CRDProvider>
  );
}

export function ConfigMapProvider({ name, namespace, children }) {
  const [item, error] = ResourceClasses.ConfigMap.useGet(name, namespace);
  if (!item && !error) {
    console.log('ConfigMapProvider error : ', name, namespace);
    return <Loader title={'translation|Loading custom resource definition'} />;
  }
  return children(item);
}

export function ConfigMapListProvider({ namespace, children, labelSelector = '' }) {
  const [items, errors] = ResourceClasses.ConfigMap.useList({
    namespace: namespace,
    labelSelector: labelSelector || '',
  });
  if (!items && !errors) {
    console.log('ConfigMapListProvider error : ', namespace, labelSelector);
    return <Loader title={'translation|Loading custom resource definition'} />;
  }
  return children(items);
}

export function InstanceListProvider({ namespace = 'default', subnetName, children }) {
  const labelSelector = subnetName
    ? INSTANCE_LABEL + ',' + getSubnetLabel(subnetName)
    : INSTANCE_LABEL;
  console.log('InstanceListProvider : ', subnetName, labelSelector);
  const [items, errors] = ResourceClasses.Pod.useList({
    namespace: namespace,
    labelSelector: labelSelector,
  });
  if (!items && !errors) {
    console.log('InstanceListProvider error : ', namespace, INSTANCE_LABEL);
    return <Loader title={'Loading cloud instance.'} />;
  }
  return children(items);
}

export function EIPGroupsProvider({ setResRecord, children }) {
  return (
    <CRIListProvider crdName={'subnets.kubeovn.io'} labelSelector={EIP_GROUP_LABEL}>
      {subnetItems => (
        <DataExtractor
          items={subnetItems || []}
          setResRecord={setResRecord}
          recordKey={EIP_GREOUP_PROVIDER_KEY}
          getKeyValue={item => [item.metadata.name, getJsonPathValueStr(item, '.spec.cidrBlock')]}
        >
          {children}
        </DataExtractor>
      )}
    </CRIListProvider>
  );
}

// 单实例 Service Provider
export function ServiceProvider({ name, namespace, children }) {
  const [item, error] = ResourceClasses.Service.useGet(name, namespace);
  if (!item && !error) {
    console.log('ServiceProvider error : ', name, namespace);
    return <Loader title={'translation|Loading service'} />;
  }
  return children(item);
}

// Service 列表 Provider
export function ServiceListProvider({ namespace, children, labelSelector = '' }) {
  const [items, errors] = ResourceClasses.Service.useList({
    namespace: namespace,
    labelSelector: labelSelector || '',
  });
  if (!items && !errors) {
    console.log('ServiceListProvider error : ', namespace, labelSelector);
    return <Loader title={'translation|Loading services'} />;
  }
  console.log('ServiceListProvider items: ', namespace, labelSelector, items);
  return children(items);
}
