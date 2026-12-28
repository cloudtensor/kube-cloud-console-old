import React from 'react';
import { EIP_GREOUP_PROVIDER_KEY, EIP_GROUP_LABEL } from '../../constants';
import { getJsonPathValueStr } from '../../utils/jsonUtil';
import { CRIListProvider } from '../common/ResourceProvider';

interface DataExtractorProps {
  items: any[];
  setResRecord: (record: Record<string, any>) => void;
  recordKey: string | ((item: any) => string);
  getKeyValue: (item: any) => [string, any] | null;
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
        if (result) {
          const [key, value] = result;
          if (key) {
            acc[key] = value;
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
