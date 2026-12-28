import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import { getJsonPathValue } from '../../../utils/jsonUtil';

export const ROUTE_STATUS_NEW = 'new';
export const ROUTE_STATUS_AVAILABLE = 'available';
export const ROUTE_STATUS_DELETED = 'deleted';
export const ROUTE_STATUS_MODIFIED = 'modified';
export const ROUTE_POLICY_SRC = 'policySrc';
export const ROUTE_POLICY_DST = 'policyDst';

// route json 模板
const routeJsonTemplate = {
  apiVersion: 'kubeovn.io/v1',
  kind: 'RouteRule',
  metadata: {
    name: '',
    uuid: '',
    namespace: 'default',
  },
  spec: {
    policy: '',
    cidr: '',
    nextHopIP: '',
    forVpc: '',
    status: ROUTE_STATUS_AVAILABLE,
  },
};

// 定义 route kube obj
export interface CloudRouteInterface extends KubeObjectInterface {
  spec: {
    policy: string;
    cidr: string;
    nextHopIP: string;
    forVpc: string;
    status: string;
  };
}

export class CloudRoute extends KubeObject<CloudRouteInterface> {
  static readonly isNamespaced = false;
  static readonly isScalable = false;
  static readonly apiName = 'vpcs';
  changeDataFn = null;

  async getAuthorization(verb: string, reqResourseAttrs?: any) {
    return Promise.resolve({});
  }

  changeSatatus(status: string) {
    this.jsonData.spec.status = status;
  }

  isEqual(a: CloudRoute) {
    return (
      a.metadata.name === this.metadata.name &&
      a.jsonData.spec.policy === this.jsonData.spec.policy &&
      a.jsonData.spec.cidr === this.jsonData.spec.cidr &&
      a.jsonData.spec.nextHopIP === this.jsonData.spec.nextHopIP &&
      a.jsonData.spec.forVpc === this.jsonData.spec.forVpc
    );
  }

  delete(force?: boolean): Promise<any> {
    this.changeSatatus(ROUTE_STATUS_DELETED);
    if (this.changeDataFn) {
      console.log('CloudRoute changeDataFn 001');
      this.changeDataFn(prevData => prevData.map(item => (this.isEqual(item) ? this : item)));
      console.log('CloudRoute changeDataFn 002');
    }
    console.log('CloudRoute delete :', this.jsonData.spec);
    return Promise.resolve({});
  }
}

export function getRouteList(
  vpcItem,
  routeList,
  changeDataFn,
  startIndex = 0,
  routeStatus = ROUTE_STATUS_AVAILABLE
) {
  const routeObjList: CloudRoute[] = [];

  if (!routeList || routeList.length < 1) {
    return routeObjList;
  }
  const vpcName = vpcItem.metadata.name;

  console.log('getRoutes routeList.length: ', routeList.length, routeList.length);
  routeList.forEach((routeItem, index) => {
    console.log('getRoutes routeItem: ', index + startIndex, routeItem, routeItem.length);
    const routeObj = JSON.parse(JSON.stringify(routeJsonTemplate));
    routeObj.metadata.name = vpcName + '-' + (index + startIndex);
    routeObj.metadata.uuid = vpcName + '-' + 'uuid' + '-' + (index + startIndex);
    routeObj.spec.policy = routeItem['policy'] || '';
    routeObj.spec.cidr = routeItem['cidr'] || '';
    routeObj.spec.nextHopIP = routeItem['nextHopIP'] || '';
    routeObj.spec.forVpc = vpcName;
    routeObj.spec.status = routeStatus;
    const routeKubeObject = new CloudRoute(routeObj);
    routeKubeObject.changeDataFn = changeDataFn;
    routeObjList.push(routeKubeObject);
  });

  return routeObjList;
}

// 从vpc获取route rule
export function getRoutes(vpcItem, changeDataFn) {
  const routeObjList: CloudRoute[] = [];
  if (!vpcItem) {
    return routeObjList;
  }
  const routeList = getJsonPathValue(vpcItem, '.spec.staticRoutes');
  const routeListFlat = routeList ? routeList.flat() : [];
  return getRouteList(vpcItem, routeListFlat, changeDataFn, 0);
}

// 新加route rule
export function newRoutes(vpcItem, routeList, changeDataFn, startIndex) {
  const routeObjList = getRouteList(vpcItem, routeList, changeDataFn, startIndex, ROUTE_STATUS_NEW);
  if (changeDataFn) {
    console.log('newRoutes: ', routeObjList);
    changeDataFn(prevData => [...prevData, ...routeObjList]);
  }
}
// 删除 route rule
export function deleteRoute(routeItem) {
  routeItem.changeSatatus(ROUTE_STATUS_DELETED);
  if (routeItem.changeDataFn) {
    console.log('CloudRoute changeDataFn 001');
    routeItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(routeItem) ? routeItem : item))
    );
    console.log('CloudRoute changeDataFn 002');
  }
}

// 批量删除路由
export function deleteRoutes(routeItems) {
  if (!routeItems || routeItems.length === 0) {
    return;
  }

  // 改变所有路由项的状态为已删除
  routeItems.forEach(routeItem => {
    routeItem.changeSatatus(ROUTE_STATUS_DELETED);
  });

  // 一次性更新数据
  const firstItem = routeItems[0];
  if (firstItem && firstItem.changeDataFn) {
    console.log('CloudRoute batch delete changeDataFn 001');
    firstItem.changeDataFn(prevData =>
      prevData.map(item => {
        // 在要删除的列表中找到与当前项相等的项
        const matchItem = routeItems.find(deleteItem => deleteItem.isEqual(item));
        // 如果找到了（需要删除），返回已标记为删除状态的 matchItem
        // 如果没找到，保持原样返回 item
        return matchItem ? matchItem : item;
      })
    );
    console.log('CloudRoute batch delete changeDataFn 002');
  }
}
