import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import { getJsonPathValue } from '../utils/jsonUtil';

export const RULE_STATUS_NEW = 'new';
export const RULE_STATUS_AVAILABLE = 'available';
export const RULE_STATUS_DELETED = 'deleted';
export const RULE_STATUS_MODIFIED = 'modified';

/*
type SgRule struct {
	IPVersion           string       `json:"ipVersion"`
	Protocol            SgProtocol   `json:"protocol,omitempty"`
	Priority            int          `json:"priority,omitempty"`
	RemoteType          SgRemoteType `json:"remoteType"`
	RemoteAddress       string       `json:"remoteAddress,omitempty"`
	RemoteSecurityGroup string       `json:"remoteSecurityGroup,omitempty"`
	PortRangeMin        int          `json:"portRangeMin,omitempty"`
	PortRangeMax        int          `json:"portRangeMax,omitempty"`
	Policy              SgPolicy     `json:"policy"`
}
*/
const SGRuleJsonTemplate = {
  apiVersion: 'cloud.io/v1',
  kind: 'CloudSGRule',
  metadata: {
    name: '',
  },
  spec: {
    ipVersion: '',
    protocol: '',
    priority: 0,
    remoteType: '',
    remoteAddress: '',
    portRangeMin: 0,
    portRangeMax: 0,
    policy: '',
    status: '',
  },
};

export interface SGRuleInterface extends KubeObjectInterface {
  spec: {
    ipVersion: string; // 'ipv4'
    protocol: string; // "all" "icmp" "tcp" "udp"
    priority: number;
    remoteType: string; // "address" "securityGroup"
    remoteAddress: string;
    portRangeMin: number;
    portRangeMax: number;
    policy: string; // "allow" "deny"
    status: string;
  };
}

export class SGRule extends KubeObject<SGRuleInterface> {
  static readonly isNamespaced = false;
  static readonly isScalable = false;
  static readonly apiName = 'cloudsgrules';
  changeDataFn = null;
  sgItem: any;

  async getAuthorization(verb: string, reqResourseAttrs?: AuthRequestResourceAttrs) {
    return Promise.resolve({});
  }

  delete(force?: boolean, type?: string): Promise<any> {
    if (type && type === 'unBind' && this.ofipItem) return this.ofipItem.delete(force);
    if (this.oeipItem) return this.oeipItem.delete(force);
  }

  unBind(force?: boolean): Promise<any> {
    if (this.ofipItem) return this.ofipItem.delete(force);
  }
}

function getRuleList(
  sgItem,
  ruleList,
  changeDataFn,
  startIndex = 0,
  status = RULE_STATUS_AVAILABLE
) {
  const ruleObjList: SGRule[] = [];

  if (!ruleList || ruleList.length < 1) {
    return ruleObjList;
  }
  const sgName = sgItem.metadata.name;

  console.log('getRuleList ruleList.length: ', ruleList.length);
  ruleList.forEach((ruleItem, index) => {
    console.log('getRuleList ruleItem: ', index + startIndex, ruleItem, ruleItem.length);
    const ruleObj = JSON.parse(JSON.stringify(SGRuleJsonTemplate));
    ruleObj.metadata.name = sgName + '-' + (index + startIndex);
    ruleObj.spec.ipVersion = 'ipv4';
    ruleObj.spec.protocol = ruleItem['protocol'] || '';
    ruleObj.spec.priority = Number(ruleItem['priority']) || 0;
    ruleObj.spec.remoteType = 'address';
    ruleObj.spec.remoteAddress = ruleItem['remoteAddress'] || '';
    ruleObj.spec.portRangeMin = Number(ruleItem['portRangeMin']) || 0;
    ruleObj.spec.portRangeMax = Number(ruleItem['portRangeMax']) || 0;
    ruleObj.spec.policy = ruleItem['policy'] || '';
    ruleObj.spec.status = status;

    const sgRuleObject = new SGRule(ruleObj);
    sgRuleObject.sgItem = sgItem;
    sgRuleObject.changeDataFn = changeDataFn;
    ruleObjList.push(sgRuleObject);
  });

  return ruleObjList;
}

export function getRules(sgItem, changeDataFn, ruleField) {
  const ruleObjList: SGRule[] = [];
  if (!sgItem) {
    return ruleObjList;
  }
  const ruleList = getJsonPathValue(sgItem, ruleField);
  const ruleListFlat = ruleList ? ruleList.flat() : [];
  return getRuleList(sgItem, ruleListFlat, changeDataFn, 0);
}

export function getIngressRules(sgItem, changeDataFn) {
  return getRules(sgItem, changeDataFn, '.spec.ingressRules');
}

export function getEgressRules(sgItem, changeDataFn) {
  return getRules(sgItem, changeDataFn, '.spec.egressRules');
}

export function newRules(sgItem, ruleList, changeDataFn, startIndex) {
  /*
  const routeList = routes.map(route => ({
        routePolicy: route.routePolicy,
        routeCidr: route.routeCidr,
        routeNextHopIP: route.routeNextHopIP,
      }));
  */
  const ruleObjList = getRuleList(sgItem, ruleList, changeDataFn, startIndex, RULE_STATUS_NEW);
  if (changeDataFn) {
    console.log('newRoutes: ', ruleObjList);
    changeDataFn(prevData => [...prevData, ...ruleObjList]);
  }
}

/*
    ipVersion: ipv4  // 只能是 'ipv4' 隐藏不让填写
    remoteType: address  // 只能是 address 隐藏不让填写
    
    priority: 1    // 0 到 100
    protocol: all  // "all" "icmp" "tcp" "udp" 这几个中选一个
    remoteAddress: 10.16.0.13 // 必须为v4网段或v4地址
    portRangeMin：0  // 必须为网络端口数字，只有protocol是"tcp" "udp"时才能设置，要《=portRangeMax
    portRangeMax：0  // 必须为网络端口数字，只有protocol是"tcp" "udp"时才能设置，要 》==portRangeMin
    policy: allow  // "allow" "deny" 这几个中选一个
*/

function sgRulesPath(sgItem, sgItems, direction: string) {
  console.log('sgRulesPath sgItem: ', sgItem, sgItems);
  const sgRules = sgItems.reduce((acc, sgItem) => {
    if (sgItem.jsonData.spec.status !== RULE_STATUS_DELETED) {
      acc.push({
        ipVersion: sgItem.jsonData.spec.ipVersion,
        policy: sgItem.jsonData.spec.policy,
        protocol: sgItem.jsonData.spec.protocol,
        remoteAddress: sgItem.jsonData.spec.remoteAddress,
        remoteType: sgItem.jsonData.spec.remoteType,
        portRangeMin: sgItem.jsonData.spec.portRangeMin,
        portRangeMax: sgItem.jsonData.spec.portRangeMax,
      });
    }
    return acc;
  }, []);
  console.log('sgRulesPath sgItem 002 : ', sgRules);
  const patchData = { spec: { [direction]: sgRules } };
  return sgItem.patch(patchData);
}

export function sgIngressRulesPath(sgItem, sgItems) {
  return sgRulesPath(sgItem, sgItems, 'ingressRules');
}

export function sgEgressRulesPath(sgItem, sgItems) {
  return sgRulesPath(sgItem, sgItems, 'egressRules');
}
