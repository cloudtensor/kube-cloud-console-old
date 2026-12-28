/**
 * 全局常量定义
 */
// 忽略的值
export const IGNORED_VALUE = 'ignoredThisValue';

// vpc 相关的 label
export const VPC_LABEL = 'cloud.res.type=vpc';
export const VPC_SUBNET_LABEL = 'cloud.res.type=vpc-subnet';
export const EIP_GREOUP_PROVIDER_KEY = 'cloud-eip-greoups';
export const EIP_PROVIDER_KEY = 'cloud-eips';
export const EIP_VPC_PROVIDER_KEY = 'cloud-eip-vpcs';
export const EIP_IP_PROVIDER_KEY = 'cloud-eip-ips';

export const VPC_RES_LABEL_KEY = 'cloud.res.vpc';
export const SUBNET_RES_LABEL_KEY = 'cloud.res.subnet';
export const VIP_RES_LABEL_KEY = 'cloud.res.vip';

// lb
export const LB_LABEL = 'cloud.res.type=load-balancer';

// subnet
export const getSubnetLabel = (subnetName: string) => `cloud.res.subnet=${subnetName}`;
export const SUBANET_VPC_LABEL_KEY = 'cloud-vpc-name';

// vip
export const VIP_LABEL = 'cloud.res.type=vip';

// backend group
export const BACKEND_GROUP_LABEL = 'cloud.res.type=backend-group';

// envoy gateway
export const ENVOY_GATEWAY_LABEL = 'cloud.res.type=envoy-gateway';

// envoy gw route
export const ENVOY_ROUTE_GW_LABEL_KEY = 'cloud.res.route.gw.';
export const ENVOY_ROUTE_GC_LABEL_KEY = 'cloud.res.route.gc';

// 安全组
export const SECURITY_GROUP_LABEL = 'cloud.res.type=security-group';

// 基础网络subnet
export const BASE_NETWORK_SUBNET_LABEL = 'cloud.res.type=base-network-subnet';

// configmap 不显示的key
export const SKIP_CONFIGMAP = ['kube-root-ca.crt'];

// 镜像相关
export const IMAG_NAMESPACE = 'cloud-instance-images';
export const IMAG_PROVIDER_KEY = 'cloudInstanceImages';

// cloud vm label
export const CLOUD_LABEL_NAMESPACE = 'cloud-instance-labels';
export const CLOUD_LABEL_KEY = 'cloud.res.label.vpc';

export const SSH_PROVIDER_KEY = 'cloudSSHKeys';
export const SSH_KEY_NAMESPACE = 'default';
export const SSH_KEY_LABEL = 'cloud.res.type=ssh-key';

// instance 主机
export const INSTANCE_LABEL = 'cloud.res.type=cloud-instance';

// eip 相关的 label
export const EIP_LABEL = 'cloud.res.type=eip';
export const EIP_GROUP_LABEL = 'cloud.res.type=eip-group';
export const EIP_ACCESS_POINT_LABEL = 'cloud.res.type=eip-access-point';
