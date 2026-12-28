import { clusterRequest } from '@kinvolk/headlamp-plugin/lib/ApiProxy';
import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import { getCluster } from '@kinvolk/headlamp-plugin/lib/Utils';
import { KubeStatusDisplay, KubeStatusInfo, KubeStatusType } from '../components/common/status';
import { getJsonPathValue } from '../utils/jsonUtil';
export const JSON_HEADERS = { Accept: 'application/json', 'Content-Type': 'application/json' };
export const PATH_JSON = 'application/json-patch+json';
export const PATH_MERGE = 'application/merge-patch+json';
export const ROUTE_STATUS_NEW = 'new';
export const ROUTE_STATUS_AVAILABLE = 'available';
export const ROUTE_STATUS_DELETED = 'deleted';
export const ROUTE_STATUS_MODIFIED = 'modified';
export const ROUTE_POLICY_SRC = 'policySrc';
export const ROUTE_POLICY_DST = 'policyDst';

const routeJsonTemplate = {
  apiVersion: 'kubeovn.io/v1',
  kind: 'Vpc',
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

export function getApiRoot(group: string, version: string) {
  return group ? `/apis/${group}/${version}` : `api/${version}`;
}

export interface DeleteParameters {
  gracePeriodSeconds?: number;
  dryRun?: string;
}

export interface AuthRequestResourceAttrs {
  name?: string;
  resource?: string;
  subresource?: string;
  namespace?: string;
  version?: string;
  group?: string;
  verb?: string;
}

export function patch(url, json, autoLogoutOnAuthError = true, options = {}) {
  const { cluster: clusterName, ...requestOptions } = options;
  const body = JSON.stringify(json);
  const cluster = clusterName || getCluster() || '';
  const opts = {
    method: 'PATCH',
    body,
    headers: { ...JSON_HEADERS, 'Content-Type': PATH_JSON },
    autoLogoutOnAuthError,
    cluster,
    ...requestOptions,
  };
  console.log('CloudRoute patch :', url, body, opts);
  return clusterRequest(url, opts);
}

/*
apiVersion: 'cloud.io/v1',
    kind: 'CloudRoute',
    metadata: {
      name: '',
      uuid: '',
      namespace: 'default',
    },
    spec: {
      policy: '',
      cidr: '',
      nextHopIP: '',
    },
*/
export interface CloudRouteInterface extends KubeObjectInterface {
  spec: {
    policy: string;
    cidr: string;
    nextHopIP: string;
    forVpc: string;
    status: string;
  };
}

// 继承 KubeObject<CloudRoute>
// 重写 delete(force?: boolean): Promise<any>;
export class CloudRoute extends KubeObject<CloudRouteInterface> {
  static readonly isNamespaced = false;
  static readonly isScalable = false;
  static readonly apiName = 'vpcs';
  changeDataFn = null;

  async getAuthorization(verb: string, reqResourseAttrs?: AuthRequestResourceAttrs) {
    const resourceAttrs: AuthRequestResourceAttrs = {
      name: this.jsonData.spec.forVpc,
      verb,
      ...reqResourseAttrs,
    };

    // /apis/kubeovn.io/v1/vpcs/vpc61

    const namespace = this.getNamespace();
    if (!resourceAttrs.namespace && !!namespace) {
      resourceAttrs['namespace'] = namespace;
    }

    // Set up the group and version from the object's API version.
    let [group, version] = this.jsonData?.apiVersion?.split('/') ?? [];
    if (!version) {
      version = group;
      group = '';
    }

    if (!!group) {
      resourceAttrs['group'] = group;
    }
    if (!!version) {
      resourceAttrs['version'] = version;
    }
    console.log('CloudRoute getAuthorization :', resourceAttrs, this.cluster, verb);

    const ret = this._class().getAuthorization(verb, resourceAttrs, this.cluster);

    console.log('CloudRoute getAuthorization ret :', ret);

    return ret;
  }

  deleteR(force?: boolean): Promise<any> {
    console.log('CloudRoute delete :', force);
    const args: string[] = [this.jsonData.spec.forVpc];
    if (this.isNamespaced) {
      args.unshift(this.getNamespace()!);
    }
    const params: DeleteParameters = {};

    if (force) {
      params.gracePeriodSeconds = 0;
      console.log(params);
    }

    const cluster = this._clusterName;
    const body = [
      {
        op: 'remove',
        path: '/spec/staticRoutes/-',
        value: {
          cidr: this.jsonData.spec.cidr,
          nextHopIP: this.jsonData.spec.nextHopIP,
          policy: this.jsonData.spec.policy,
        },
      },
    ];

    console.log('CloudRoute this._class().apiEndpoint.apiInfo :');
    // console.log('CloudRoute this._class().apiEndpoint.apiInfo :', this._class().apiEndpoint.apiInfo)
    // const { group, version, resource } = this._class().apiEndpoint.apiInfo[0]
    const { group, version, resource } = { group: 'kubeovn.io', version: 'v1', resource: 'vpcs' };
    const apiRoot = getApiRoot(group, version);
    const url = `${apiRoot}/${resource}`;
    const realUrl = `${url}/${this.jsonData.spec.forVpc}`;
    console.log('CloudRoute delete :', realUrl, body, cluster);
    // /apis/kubeovn.io/v1/vpcs/vpc61
    // patch(`${url}/${name}` + asQuery({ ...queryParams, ...{ pretty: 'true' } }), body, true, {cluster,}),
    return patch(realUrl, body, true, { cluster });
  }
  changeSatatus(status: string) {
    this.jsonData.spec.status = status;
  }

  // 函数，用来判断两个实例是否相等
  /*
  policy: string;
    cidr: string;
    nextHopIP: string;
    forVpc: string;
    status: string;
  */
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
    // 构建 Promise 返回
    console.log('CloudRoute delete :', this.jsonData.spec);
    return Promise.resolve({});
  }
}

export function getRoutes(vpcItem, changeDataFn) {
  const routeObjList: CloudRoute[] = [];
  if (!vpcItem) {
    return routeObjList;
  }
  const routeList = getJsonPathValue(vpcItem, '.spec.staticRoutes');
  const routeListFlat = routeList ? routeList.flat() : [];
  return getRouteList(vpcItem, routeListFlat, changeDataFn, 0);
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

export function newRoutes(vpcItem, routeList, changeDataFn, startIndex) {
  /*
  const routeList = routes.map(route => ({
        routePolicy: route.routePolicy,
        routeCidr: route.routeCidr,
        routeNextHopIP: route.routeNextHopIP,
      }));
  */
  const routeObjList = getRouteList(vpcItem, routeList, changeDataFn, startIndex, ROUTE_STATUS_NEW);
  if (changeDataFn) {
    console.log('newRoutes: ', routeObjList);
    changeDataFn(prevData => [...prevData, ...routeObjList]);
  }
}

// Record<string, Record<string, string>>

/*
kubectl patch vpc/vpc61 --type='merge' -p 
'{"spec": {"staticRoutes": [{"cidr": "192.6.100.0/24","nextHopIP": "192.6.61.100","policy": "policyDst"}]}}'

const patchData = {
      spec: {
        template: {
          metadata: {
            annotations: {
              'kubectl.kubernetes.io/restartedAt': new Date().toISOString(),
            },
          },
        },
      },
    };
    return item.patch(patchData);
*/
export function vpcRoutesPath(vpcItem, routeItems) {
  console.log('vpcRoutesPath vpcItem: ', vpcItem, routeItems);
  const staticRoutes = routeItems.reduce((acc, routeItem) => {
    if (routeItem.jsonData.spec.status !== ROUTE_STATUS_DELETED) {
      acc.push({
        cidr: routeItem.jsonData.spec.cidr,
        nextHopIP: routeItem.jsonData.spec.nextHopIP,
        policy: routeItem.jsonData.spec.policy,
      });
    }
    return acc;
  }, []);
  console.log('vpcRoutesPath vpcItem 002 : ', staticRoutes);
  const patchData = { spec: { staticRoutes: staticRoutes } };
  return vpcItem.patch(patchData);
}

export function getRouteStatus(resource: any): KubeStatusInfo {
  const statusStr = resource.jsonData.spec.status;
  console.log('CloudEipStatusDisplay statusStr :', statusStr);
  let status: KubeStatusType = 'unknown';
  const reason = statusStr || 'Unknown';
  // export type KubeStatusType = 'success' | 'normal' | 'warning' | 'error' | 'unknown';
  if (statusStr === ROUTE_STATUS_NEW) {
    status = 'success';
  } else if (statusStr === ROUTE_STATUS_AVAILABLE) {
    status = 'normal';
  } else if (statusStr === ROUTE_STATUS_MODIFIED) {
    status = 'warning';
  } else if (statusStr === ROUTE_STATUS_DELETED) {
    status = 'error';
  }
  return {
    status,
    reason,
  };
}

// KubeStatusDisplay
export function RouteStatusDisplay(resource) {
  return <KubeStatusDisplay resource={resource} getStatus={getRouteStatus} />;
}
