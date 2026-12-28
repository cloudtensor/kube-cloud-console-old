import CRD, { KubeCRD } from '@kinvolk/headlamp-plugin/lib/k8s/crd';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import React from 'react';

export function getVpcList() {
  const crdName = 'vpcs.kubeovn.io';
  const [crd, error] = CRD.useGet(crdName);

  if (!crd && !error) {
    return [];
  }

  const CRClass: typeof KubeObject<KubeCRD> = React.useMemo(() => {
    return crd.makeCRClass();
  }, [crd]);

  if (!CRClass) {
    return [];
  }

  const { items, errors } = CRClass.useList({});
  // const throttledItems = useThrottle(items, 1000);

  // 返回 string list
  return items.map(item => item.getName());
}

export function grepRsNames(items: any) {
  const ret: string[] = [];
  if (items) {
    items.forEach((item: any) => {
      const name = item.getName();
      if (name) {
        ret.push(name);
      }
    });
  }
  return ret;
}
