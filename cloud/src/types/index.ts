// 云资源管理插件 - 核心类型定义

// ============================================
// 基础类型
// ============================================

export interface K8sMetadata {
  name: string;
  namespace?: string;
  annotations?: Record<string, string>;
  labels?: Record<string, string>;
  creationTimestamp?: string;
  uid?: string;
  resourceVersion?: string;
}

export interface K8sResource {
  apiVersion: string;
  kind: string;
  metadata: K8sMetadata;
}

export interface K8sResourceList<T> {
  apiVersion: string;
  kind: string;
  metadata: {
    resourceVersion: string;
    continue?: string;
  };
  items: T[];
}

export interface Condition {
  type: string;
  status: 'True' | 'False' | 'Unknown';
  lastUpdateTime?: string;
  reason?: string;
  message?: string;
}

// ============================================
// VPC 类型
// ============================================

export interface StaticRoute {
  cidr: string;
  nextHopIP: string;
  policy: 'policyDst' | 'policySrc';
}

export interface PolicyRoute {
  priority: number;
  match: string;
  action: string;
}

export interface VPCSpec {
  namespaces?: string[];
  staticRoutes?: StaticRoute[];
  policyRoutes?: PolicyRoute[];
  enableExternal?: boolean;
  extraExternalSubnets?: string[];
}

export interface VPCStatus {
  subnets?: string[];
  vpcPeerings?: string[];
  standby?: boolean;
  conditions?: Condition[];
}

export interface VPC extends K8sResource {
  apiVersion: 'kubeovn.io/v1';
  kind: 'Vpc';
  spec: VPCSpec;
  status?: VPCStatus;
  [key: string]: unknown;
}

// ============================================
// 子网类型
// ============================================

export interface SubnetSpec {
  vpc: string;
  cidrBlock: string;
  gateway: string;
  provider?: string;
  excludeIps?: string[];
  natOutgoing?: boolean;
  protocol?: 'IPv4' | 'IPv6' | 'Dual';
}

export interface SubnetStatus {
  v4availableIPs?: number;
  v4usingIPs?: number;
  v6availableIPs?: number;
  v6usingIPs?: number;
  conditions?: Condition[];
}

export interface Subnet extends K8sResource {
  apiVersion: 'kubeovn.io/v1';
  kind: 'Subnet';
  spec: SubnetSpec;
  status?: SubnetStatus;
  [key: string]: unknown;
}

// ============================================
// EIP 类型
// ============================================

export interface OvnEipSpec {
  externalSubnet: string;
  type: 'lrp' | 'lsp' | 'nat';
  v4Ip?: string;
  macAddress?: string;
  vpc?: string;
  ipName?: string;
}

export interface OvnEipStatus {
  ready?: boolean;
  v4Ip?: string;
  macAddress?: string;
}

export interface OvnEip extends K8sResource {
  apiVersion: 'kubeovn.io/v1';
  kind: 'OvnEip';
  spec: OvnEipSpec;
  status?: OvnEipStatus;
  [key: string]: unknown;
}

export interface OvnFipSpec {
  ovnEip: string;
  vpc?: string;
  ipName?: string;
}

export interface OvnFip extends K8sResource {
  apiVersion: 'kubeovn.io/v1';
  kind: 'OvnFip';
  spec: OvnFipSpec;
}

// ============================================
// NAT 规则类型
// ============================================

export interface OvnSnatRuleSpec {
  ovnEip: string;
  vpc: string;
  vpcSubnet?: string;
  v4IpCidr?: string;
}

export interface OvnSnatRule extends K8sResource {
  apiVersion: 'kubeovn.io/v1';
  kind: 'OvnSnatRule';
  spec: OvnSnatRuleSpec;
}

export interface OvnDnatRuleSpec {
  ovnEip: string;
  vpc: string;
  v4Ip: string;
  protocol: 'tcp' | 'udp' | 'icmp';
  internalPort: string;
  externalPort: string;
}

export interface OvnDnatRule extends K8sResource {
  apiVersion: 'kubeovn.io/v1';
  kind: 'OvnDnatRule';
  spec: OvnDnatRuleSpec;
}

// ============================================
// VIP 类型
// ============================================

export interface VipSpec {
  vpc: string;
  subnet: string;
  v4ip?: string;
  macAddress?: string;
}

export interface Vip extends K8sResource {
  apiVersion: 'kubeovn.io/v1';
  kind: 'Vip';
  spec: VipSpec;
}

// ============================================
// 负载均衡器类型
// ============================================

export interface LBPort {
  name?: string;
  port: number;
  targetPort: number;
  protocol: 'tcp' | 'udp';
}

export interface SwitchLBRuleSpec {
  vip: string;
  selector: string[];
  sessionAffinity?: string;
  namespace?: string;
  ports?: LBPort[];
}

export interface SwitchLBRule extends K8sResource {
  apiVersion: 'kubeovn.io/v1';
  kind: 'SwitchLBRule';
  spec: SwitchLBRuleSpec;
}

// ============================================
// 安全组类型
// ============================================

export interface SGRule {
  ipVersion: 'ipv4' | 'ipv6';
  protocol: 'all' | 'tcp' | 'udp' | 'icmp';
  priority: number;
  remoteType: 'address' | 'securityGroup';
  remoteAddress?: string;
  remoteSecurityGroup?: string;
  portRangeMin?: number;
  portRangeMax?: number;
  policy: 'allow' | 'deny';
}

export interface SecurityGroupSpec {
  allowSameGroupTraffic?: boolean;
  ingressRules?: SGRule[];
  egressRules?: SGRule[];
}

export interface SecurityGroup extends K8sResource {
  apiVersion: 'kubeovn.io/v1';
  kind: 'SecurityGroup';
  spec: SecurityGroupSpec;
  [key: string]: unknown;
}

// ============================================
// IP 类型
// ============================================

export interface IPSpec {
  podName?: string;
  namespace?: string;
  subnet: string;
  ipAddress?: string;
  macAddress?: string;
  v4IpAddress?: string;
}

export interface IP extends K8sResource {
  apiVersion: 'kubeovn.io/v1';
  kind: 'IP';
  spec: IPSpec;
}

// ============================================
// Gateway API 类型
// ============================================

export interface GatewayListener {
  name: string;
  protocol: 'HTTP' | 'HTTPS' | 'TCP' | 'UDP';
  port: number;
  hostname?: string;
}

export interface GatewaySpec {
  gatewayClassName: string;
  listeners: GatewayListener[];
}

export interface Gateway extends K8sResource {
  apiVersion: 'gateway.networking.k8s.io/v1';
  kind: 'Gateway';
  spec: GatewaySpec;
}

export interface HTTPRouteMatch {
  path?: {
    type: 'PathPrefix' | 'Exact' | 'RegularExpression';
    value: string;
  };
}

export interface HTTPRouteBackendRef {
  name: string;
  port: number;
  weight?: number;
}

export interface HTTPRouteRule {
  matches?: HTTPRouteMatch[];
  backendRefs?: HTTPRouteBackendRef[];
}

export interface HTTPRouteParentRef {
  name: string;
  sectionName?: string;
}

export interface HTTPRouteSpec {
  parentRefs: HTTPRouteParentRef[];
  hostnames?: string[];
  rules: HTTPRouteRule[];
}

export interface HTTPRoute extends K8sResource {
  apiVersion: 'gateway.networking.k8s.io/v1';
  kind: 'HTTPRoute';
  spec: HTTPRouteSpec;
}

// ============================================
// 计算资源类型
// ============================================

export interface CloudInstanceContainer {
  name: string;
  image: string;
  securityContext?: {
    privileged?: boolean;
  };
  volumeMounts?: Array<{
    name: string;
    mountPath: string;
    subPath?: string;
  }>;
}

export interface CloudInstanceSpec {
  containers: CloudInstanceContainer[];
  volumes?: Array<{
    name: string;
    configMap?: {
      name: string;
      namespace?: string;
      defaultMode?: number;
    };
  }>;
}

export interface CloudInstanceStatus {
  phase: 'Pending' | 'Running' | 'Succeeded' | 'Failed' | 'Unknown';
  conditions?: Condition[];
  podIP?: string;
}

export interface CloudInstance extends K8sResource {
  apiVersion: 'v1';
  kind: 'Pod';
  spec: CloudInstanceSpec;
  status?: CloudInstanceStatus;
  [key: string]: unknown;
}

export interface BackendGroupSpec {
  clusterIP?: string;
  selector?: Record<string, string>;
  ports?: Array<{
    name?: string;
    port: number;
    targetPort: number;
    protocol?: 'TCP' | 'UDP';
  }>;
}

export interface BackendGroup extends K8sResource {
  apiVersion: 'v1';
  kind: 'Service';
  spec: BackendGroupSpec;
}

// ============================================
// ConfigMap 资源类型
// ============================================

export interface InstanceImage extends K8sResource {
  apiVersion: 'v1';
  kind: 'ConfigMap';
  data?: {
    resName: string;
    resDesc?: string;
    image: string;
  };
}

export interface SSHKey extends K8sResource {
  apiVersion: 'v1';
  kind: 'ConfigMap';
  data?: {
    resName: string;
    resDesc?: string;
    'ssh-pub'?: string;
  };
}

export interface CloudLabel extends K8sResource {
  apiVersion: 'v1';
  kind: 'ConfigMap';
  data?: {
    labels: string; // JSON array string
  };
}

// ============================================
// 表单和 UI 类型
// ============================================

export type FieldType = 
  | 'text' 
  | 'number' 
  | 'textarea' 
  | 'boolean' 
  | 'select' 
  | 'selectFetch' 
  | 'multiSelect' 
  | 'keyValue';

export interface ValidationRule {
  type: 'required' | 'minLength' | 'maxLength' | 'pattern' | 'email' | 'ipv4' | 'ipv4Cidr' | 'port' | 'custom';
  message: string;
  value?: unknown;
  validator?: (value: unknown) => boolean;
}

export interface FormField {
  id: string;
  label: string;
  type: FieldType;
  required?: boolean;
  defaultValue?: unknown;
  placeholder?: string;
  description?: string;
  validation?: ValidationRule[];
  dependencies?: string[];
  dataSource?: {
    type: string;
    labelSelector?: string;
  };
  options?: Array<{ label: string; value: string }>;
  disabled?: boolean;
  hidden?: boolean;
}

export interface FormConfig {
  fields: FormField[];
  initialValues?: Record<string, unknown>;
  onSubmit: (values: Record<string, unknown>) => Promise<void>;
  onCancel?: () => void;
}

export interface ColumnDef<T = unknown> {
  key: string;
  title: string;
  dataIndex?: string;
  width?: number;
  render?: (value: unknown, record: T) => React.ReactNode;
  sorter?: boolean;
  filters?: Array<{ text: string; value: string }>;
}

// ============================================
// 路由和导航类型
// ============================================

export interface NavItem {
  key: string;
  label: string;
  icon?: string;
  path?: string;
  children?: NavItem[];
}

export interface RouteConfig {
  path: string;
  element: React.ReactNode;
  children?: RouteConfig[];
}

// ============================================
// 虚拟对象类型 (用于前端状态管理)
// ============================================

export interface VirtualRouteRule {
  metadata: {
    name: string;
    namespace: string;
  };
  spec: {
    policy: 'policyDst' | 'policySrc';
    cidr: string;
    nextHopIP: string;
    forVpc: string;
    status: 'new' | 'available' | 'modified' | 'deleted';
  };
}

export interface VirtualSGRule {
  metadata: {
    name: string;
  };
  spec: SGRule & {
    status: 'new' | 'available' | 'deleted';
  };
}

export interface VirtualPort {
  metadata: {
    name: string;
  };
  spec: {
    port: number;
    targetPort: number;
    protocol: 'TCP' | 'UDP';
    status: 'new' | 'available' | 'deleted';
  };
}

// ============================================
// API 响应类型
// ============================================

export interface ApiError {
  status: number;
  message: string;
  reason?: string;
  details?: {
    name?: string;
    group?: string;
    kind?: string;
  };
}

export type ResourceStatus = 'available' | 'pending' | 'error' | 'deleting';
