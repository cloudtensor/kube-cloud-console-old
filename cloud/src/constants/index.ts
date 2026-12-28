// 云资源管理插件 - 常量定义

// ============================================
// 标签常量
// ============================================

export const LABELS = {
  // 资源类型标签
  RESOURCE_TYPE: 'cloud.res.type',
  
  // VPC 相关标签
  VPC_SUBNET: 'vpc-subnet',
  VPC_RES: 'vpc-res',
  SUBNET_RES: 'subnet-res',
  
  // 实例标签
  INSTANCE_LABEL_VPC: 'cloud.label.vpc',
  
  // 后端组标签
  BACKEND_GROUP_VPC: 'cloud.res.vpc',
  
  // Envoy 网关标签
  ROUTE_GATEWAY: 'cloud.res.route.gw',
  ROUTE_GATEWAY_CLASS: 'cloud.res.route.gc',
  
  // EIP 相关标签
  EIP_VLAN: 'cloud.info.eip.vlan',
  VPC_LRP_EIP: 'vpcLRPEip',
} as const;

// ============================================
// 资源类型值
// ============================================

export const RESOURCE_TYPES = {
  // 网络资源
  VPC: 'vpc',
  SUBNET: 'vpc-subnet',
  VIP: 'vip',
  EIP: 'eip',
  LOAD_BALANCER: 'lb',
  
  // 计算资源
  CLOUD_INSTANCE: 'cloud-instance',
  SSH_KEY: 'ssh-key',
  BACKEND_GROUP: 'backend-group',
  INSTANCE_LABEL: 'instance-label',
  
  // 存储资源
  DISK: 'disk',
  BACKUP: 'backup',
  SHARED_STORAGE: 'shared-storage',
  
  // 访问控制
  SECURITY_GROUP: 'security-group',
  
  // BOSS 管理
  EIP_GROUP: 'eip-group',
  EIP_ACCESS_POINT: 'eip-access-point',
  BASE_NETWORK: 'base-network',
  
  // Gateway
  ENVOY_GATEWAY: 'envoy-gateway',
} as const;

// ============================================
// CRD 名称常量
// ============================================

export const CRD_NAMES = {
  // Kube-OVN CRDs
  VPC: 'vpcs.kubeovn.io',
  SUBNET: 'subnets.kubeovn.io',
  VIP: 'vips.kubeovn.io',
  OVNEIP: 'ovn-eips.kubeovn.io',
  OVNFIP: 'ovn-fips.kubeovn.io',
  OVNSNATRULE: 'ovn-snat-rules.kubeovn.io',
  OVNDNATRULE: 'ovn-dnat-rules.kubeovn.io',
  SWITCHLBRULE: 'switch-lb-rules.kubeovn.io',
  SECURITYGROUP: 'security-groups.kubeovn.io',
  IP: 'ips.kubeovn.io',
  VLAN: 'vlans.kubeovn.io',
  PROVIDER_NETWORK: 'provider-networks.kubeovn.io',
  
  // Gateway API CRDs
  GATEWAY: 'gateways.gateway.networking.k8s.io',
  HTTPROUTE: 'httproutes.gateway.networking.k8s.io',
  GATEWAYCLASS: 'gatewayclasses.gateway.networking.k8s.io',
  
  // Multus CRD
  NAD: 'network-attachment-definitions.k8s.cni.cncf.io',
  
  // EnvoyProxy CRD
  ENVOYPROXY: 'envoyproxies.gateway.envoyproxy.io',
} as const;

// ============================================
// API 组常量
// ============================================

export const API_GROUPS = {
  KUBEOVN: 'kubeovn.io',
  GATEWAY: 'gateway.networking.k8s.io',
  GATEWAY_ENVOY: 'gateway.envoyproxy.io',
  MULTUS: 'k8s.cni.cncf.io',
  CORE: '',
} as const;

// ============================================
// 命名空间常量
// ============================================

export const NAMESPACES = {
  DEFAULT: 'default',
  INSTANCE_IMAGES: 'cloud-instance-images',
  INSTANCE_LABELS: 'cloud-instance-labels',
  SSH_KEYS: 'cloud-ssh-keys',
} as const;

// ============================================
// 路由路径常量
// ============================================

export const ROUTES = {
  // 根路径
  ROOT: '/cloud-portal',
  
  // 网络模块
  NETWORKING: '/cloud-portal/networking',
  VPC: '/cloud-portal/networking/vpc',
  SUBNET: '/cloud-portal/networking/subnet',
  ROUTE_TABLE: '/cloud-portal/networking/routeTable',
  EIP: '/cloud-portal/networking/eip',
  LB: '/cloud-portal/networking/lb',
  NAT: '/cloud-portal/networking/nat',
  VIP: '/cloud-portal/networking/vip',
  ENVOY: '/cloud-portal/networking/envoy',
  
  // 计算模块
  COMPUTE: '/cloud-portal/compute',
  SERVER: '/cloud-portal/compute/servers',
  IMAGE: '/cloud-portal/compute/images',
  SSHKEY: '/cloud-portal/compute/sshkeys',
  NIC: '/cloud-portal/compute/nics',
  BACKEND: '/cloud-portal/compute/backends',
  LABEL: '/cloud-portal/compute/labels',
  
  // 存储模块
  STORAGE: '/cloud-portal/storage',
  DISK: '/cloud-portal/storage/disks',
  BACKUP: '/cloud-portal/storage/backups',
  SHARED: '/cloud-portal/storage/shared',
  
  // 访问控制模块
  ACCESS_CONTROL: '/cloud-portal/accessControl',
  SECURITY_GROUP: '/cloud-portal/accessControl/securityGroups',
  ACL: '/cloud-portal/accessControl/acls',
  
  // BOSS 管理模块
  BOSS: '/cloud-portal/boss',
  BASE_NETWORK: '/cloud-portal/boss/baseNetwork',
  EIP_GROUP: '/cloud-portal/boss/eipGroups',
  EIP_ACCESS: '/cloud-portal/boss/eipAccess',
} as const;

// ============================================
// 资源 ID 前缀
// ============================================

export const RESOURCE_PREFIXES = {
  VPC: 'vpc-',
  SUBNET: 'subnet-',
  EIP: 'eip-',
  VIP: 'vip-',
  LB: 'lb-',
  SNAT: 'snat-',
  DNAT: 'dnat-',
  INSTANCE: 'i-',
  IMAGE: 'img-',
  SSHKEY: 'kp-',
  BACKEND: 'bendg-',
  LABEL: 'label-',
  DISK: 'disk-',
  SG: 'sg-',
  EIP_GROUP: 'eipg-',
  GATEWAY: 'egw-',
  LISTENER: 'egwl-',
  HTTPROUTE: 'httpr-',
} as const;

// ============================================
// 状态常量
// ============================================

export const STATUSES = {
  // 资源状态
  AVAILABLE: 'available',
  PENDING: 'pending',
  ERROR: 'error',
  DELETING: 'deleting',
  
  // 虚拟对象状态
  NEW: 'new',
  MODIFIED: 'modified',
  DELETED: 'deleted',
  
  // Envoy 网关状态
  ENVOY_AVAILABLE: 'available',
  ENVOY_DISABLED: 'disabled',
  ENVOY_UNHEALTHY: 'unhealthy',
  
  // Pod 状态
  POD_PENDING: 'Pending',
  POD_RUNNING: 'Running',
  POD_SUCCEEDED: 'Succeeded',
  POD_FAILED: 'Failed',
  POD_UNKNOWN: 'Unknown',
} as const;

// ============================================
// 验证规则常量
// ============================================

export const VALIDATION = {
  // CIDR 正则
  CIDR_PATTERN: /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/,
  
  // IPv4 正则
  IPV4_PATTERN: /^(\d{1,3}\.){3}\d{1,3}$/,
  
  // MAC 地址正则
  MAC_PATTERN: /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/,
  
  // 主机名正则
  HOSTNAME_PATTERN: /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9](?:\.[a-zA-Z]{2,})+$/,
  
  // 资源 ID 长度
  RESOURCE_ID_MIN_LENGTH: 10,
  RESOURCE_ID_MAX_LENGTH: 20,
  
  // 资源名称长度
  RESOURCE_NAME_MIN_LENGTH: 3,
  RESOURCE_NAME_MAX_LENGTH: 20,
  
  // 描述长度
  DESCRIPTION_MAX_LENGTH: 500,
  
  // 端口范围
  PORT_MIN: 1,
  PORT_MAX: 65535,
  
  // 优先级范围
  PRIORITY_MIN: 1,
  PRIORITY_MAX: 1000,
} as const;

// ============================================
// 协议常量
// ============================================

export const PROTOCOLS = {
  TCP: 'tcp',
  UDP: 'udp',
  ICMP: 'icmp',
  ALL: 'all',
  HTTP: 'HTTP',
  HTTPS: 'HTTPS',
} as const;

// ============================================
// 策略常量
// ============================================

export const POLICIES = {
  ALLOW: 'allow',
  DENY: 'deny',
  POLICY_DST: 'policyDst',
  POLICY_SRC: 'policySrc',
} as const;

// ============================================
// 表单字段类型选项
// ============================================

export const FIELD_TYPE_OPTIONS = [
  { label: '文本', value: 'text' },
  { label: '数字', value: 'number' },
  { label: '多行文本', value: 'textarea' },
  { label: '布尔值', value: 'boolean' },
  { label: '下拉选择', value: 'select' },
  { label: '动态下拉', value: 'selectFetch' },
  { label: '多选', value: 'multiSelect' },
  { label: '键值对', value: 'keyValue' },
];

export const PROTOCOL_OPTIONS = [
  { label: 'TCP', value: 'tcp' },
  { label: 'UDP', value: 'udp' },
  { label: 'ICMP', value: 'icmp' },
  { label: '全部', value: 'all' },
];

export const POLICY_OPTIONS = [
  { label: '允许', value: 'allow' },
  { label: '拒绝', value: 'deny' },
];

export const ROUTE_POLICY_OPTIONS = [
  { label: '目标路由', value: 'policyDst' },
  { label: '源路由', value: 'policySrc' },
];

export const IP_VERSION_OPTIONS = [
  { label: 'IPv4', value: 'ipv4' },
  { label: 'IPv6', value: 'ipv6' },
];

export const REMOTE_TYPE_OPTIONS = [
  { label: 'IP 地址', value: 'address' },
  { label: '安全组', value: 'securityGroup' },
];

export const GATEWAY_PROTOCOL_OPTIONS = [
  { label: 'HTTP', value: 'HTTP' },
  { label: 'HTTPS', value: 'HTTPS' },
  { label: 'TCP', value: 'TCP' },
];

export const PATH_MATCH_TYPE_OPTIONS = [
  { label: '路径前缀', value: 'PathPrefix' },
  { label: '精确匹配', value: 'Exact' },
  { label: '正则表达式', value: 'RegularExpression' },
];

// ============================================
// 默认配置常量
// ============================================

export const DEFAULTS = {
  // 默认 VPC CIDR
  VPC_CIDR: '192.168.0.0/16',
  
  // 默认子网 CIDR
  SUBNET_CIDR: '192.168.1.0/24',
  
  // 默认网关后缀
  GATEWAY_SUFFIX: '.1',
  
  // 默认命名空间
  NAMESPACE: 'default',
  
  // 默认会话亲和性
  SESSION_AFFINITY: 'ClientIP',
  
  // 默认权重
  WEIGHT: 100,
  
  // 分页大小
  PAGE_SIZE: 10,
  PAGE_SIZE_OPTIONS: ['10', '20', '50', '100'],
} as const;

// ============================================
// 颜色常量
// ============================================

export const COLORS = {
  // 主色调
  PRIMARY: '#1890ff',
  SUCCESS: '#52c41a',
  WARNING: '#faad14',
  ERROR: '#ff4d4f',
  INFO: '#1890ff',
  
  // 中性色
  TEXT_PRIMARY: '#333333',
  TEXT_SECONDARY: '#666666',
  TEXT_DISABLED: '#999999',
  BORDER: '#d9d9d9',
  BACKGROUND: '#f5f5f5',
  CARD_BACKGROUND: '#ffffff',
} as const;

// ============================================
// 侧边栏菜单配置
// ============================================

export const SIDEBAR_MENU = [
  {
    key: 'networking',
    label: '网络',
    icon: 'GlobalOutlined',
    children: [
      { key: 'vpc', label: 'VPC 网络', path: ROUTES.VPC },
      { key: 'subnet', label: '私有网络', path: ROUTES.SUBNET },
      { key: 'routeTable', label: '路由表', path: ROUTES.ROUTE_TABLE },
      { key: 'eip', label: '公网 IP', path: ROUTES.EIP },
      { key: 'lb', label: '负载均衡器', path: ROUTES.LB },
      { key: 'nat', label: 'NAT 网关', path: ROUTES.NAT },
      { key: 'vip', label: '子网 VIP', path: ROUTES.VIP },
      { key: 'envoy', label: 'Envoy 网关', path: ROUTES.ENVOY },
    ],
  },
  {
    key: 'compute',
    label: '计算',
    icon: 'DesktopOutlined',
    children: [
      { key: 'servers', label: '云服务器', path: ROUTES.SERVER },
      { key: 'images', label: '镜像', path: ROUTES.IMAGE },
      { key: 'sshkeys', label: 'SSH 密钥', path: ROUTES.SSHKEY },
      { key: 'nics', label: '网卡', path: ROUTES.NIC },
      { key: 'backends', label: '后端服务器组', path: ROUTES.BACKEND },
      { key: 'labels', label: '云标签', path: ROUTES.LABEL },
    ],
  },
  {
    key: 'storage',
    label: '存储',
    icon: 'HddOutlined',
    children: [
      { key: 'disks', label: '硬盘', path: ROUTES.DISK },
      { key: 'backups', label: '备份', path: ROUTES.BACKUP },
      { key: 'shared', label: '共享存储', path: ROUTES.SHARED },
    ],
  },
  {
    key: 'accessControl',
    label: '访问控制',
    icon: 'SafetyOutlined',
    children: [
      { key: 'securityGroups', label: '安全组', path: ROUTES.SECURITY_GROUP },
      { key: 'acls', label: '网络访问控制', path: ROUTES.ACL },
    ],
  },
  {
    key: 'boss',
    label: 'BOSS 管理',
    icon: 'CloudOutlined',
    children: [
      { key: 'baseNetwork', label: '基础网络', path: ROUTES.BASE_NETWORK },
      { key: 'eipGroups', label: 'EIP 组', path: ROUTES.EIP_GROUP },
      { key: 'eipAccess', label: 'EIP 接入点', path: ROUTES.EIP_ACCESS },
    ],
  },
];

// ============================================
// 注解键常量
// ============================================

export const ANNOTATIONS = {
  // 资源名称
  RESOURCE_NAME: 'cloudResName',
  
  // 资源描述
  RESOURCE_DESC: 'cloudResDesc',
  
  // VPC 网段
  VPC_NETWORK_CIDRS: 'cloudVpcNetworkCidrs',
  
  // Envoy 网关状态
  ENVOY_GW_STATUS: 'envoyGWStatus',
  
  // Kube-OVN 注解
  LOGICAL_SWITCH: 'ovn.kubernetes.io/logical_switch',
  IP_ADDRESS: 'ovn.kubernetes.io/ip_address',
  MAC_ADDRESS: 'ovn.kubernetes.io/mac_address',
  LOGICAL_ROUTER: 'ovn.kubernetes.io/logical_router',
  
  // Pod 类型
  POD_TYPE: 'podType',
} as const;

// ============================================
// 错误消息常量
// ============================================

export const ERROR_MESSAGES = {
  // 通用错误
  NETWORK_ERROR: '网络错误，请检查网络连接',
  SERVER_ERROR: '服务器错误，请稍后重试',
  UNAUTHORIZED: '未授权，请重新登录',
  FORBIDDEN: '没有权限执行此操作',
  NOT_FOUND: '资源不存在',
  CONFLICT: '资源已存在',
  
  // 验证错误
  REQUIRED: '此字段不能为空',
  INVALID_CIDR: 'CIDR 格式不正确',
  INVALID_IPV4: 'IPv4 地址格式不正确',
  INVALID_MAC: 'MAC 地址格式不正确',
  INVALID_PORT: '端口号必须在 1-65535 之间',
  INVALID_NAME: '名称格式不正确',
  
  // 业务错误
  VPC_HAS_SUBNETS: 'VPC 下存在子网，无法删除',
  VPC_HAS_EIP: 'VPC 已接入外网，请先断开',
  SUBNET_HAS_IPS: '子网正在使用中，无法删除',
  EIP_BOUND: 'EIP 已绑定，请先解绑',
  SG_IN_USE: '安全组正在使用中，无法删除',
} as const;

// ============================================
// 成功消息常量
// ============================================

export const SUCCESS_MESSAGES = {
  CREATE_SUCCESS: '创建成功',
  UPDATE_SUCCESS: '更新成功',
  DELETE_SUCCESS: '删除成功',
  BIND_SUCCESS: '绑定成功',
  UNBIND_SUCCESS: '解绑成功',
  SAVE_SUCCESS: '保存成功',
} as const;
