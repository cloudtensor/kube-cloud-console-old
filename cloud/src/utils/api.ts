// 云资源管理插件 - API 封装

import {
  request,
} from '@kinvolk/headlamp-plugin/lib/ApiProxy';
import {
  VPC,
  Subnet,
  OvnEip,
  OvnFip,
  OvnSnatRule,
  OvnDnatRule,
  Vip,
  SwitchLBRule,
  SecurityGroup,
  IP,
  Gateway,
  HTTPRoute,
  CloudInstance,
  BackendGroup,
  InstanceImage,
  SSHKey,
  CloudLabel,
  K8sResourceList,
  ApiError,
} from '../types';

// ============================================
// VPC API
// ============================================

export const vpcApi = {
  list: (labelSelector?: string) =>
    request<K8sResourceList<VPC>>('/apis/kubeovn.io/v1/vpcs', {
      params: labelSelector ? { labelSelector } : undefined,
    }),

  get: (name: string) => request<VPC>(`/apis/kubeovn.io/v1/vpcs/${name}`),

  create: (vpc: VPC) =>
    request<VPC>('/apis/kubeovn.io/v1/vpcs', {
      method: 'POST',
      body: JSON.stringify(vpc),
    }),

  update: (name: string, vpc: Partial<VPC>) =>
    request<VPC>(`/apis/kubeovn.io/v1/vpcs/${name}`, {
      method: 'PUT',
      body: JSON.stringify(vpc),
    }),

  patch: (name: string, patch: unknown[]) =>
    request<VPC>(`/apis/kubeovn.io/v1/vpcs/${name}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json-patch+json' },
      body: JSON.stringify(patch),
    }),

  delete: (name: string) =>
    request<void>(`/apis/kubeovn.io/v1/vpcs/${name}`, {
      method: 'DELETE',
    }),
};

// ============================================
// Subnet API
// ============================================

export const subnetApi = {
  list: (labelSelector?: string) =>
    request<K8sResourceList<Subnet>>('/apis/kubeovn.io/v1/subnets', {
      params: labelSelector ? { labelSelector } : undefined,
    }),

  get: (name: string) => request<Subnet>(`/apis/kubeovn.io/v1/subnets/${name}`),

  create: (subnet: Subnet) =>
    request<Subnet>('/apis/kubeovn.io/v1/subnets', {
      method: 'POST',
      body: JSON.stringify(subnet),
    }),

  update: (name: string, subnet: Partial<Subnet>) =>
    request<Subnet>(`/apis/kubeovn.io/v1/subnets/${name}`, {
      method: 'PUT',
      body: JSON.stringify(subnet),
    }),

  delete: (name: string) =>
    request<void>(`/apis/kubeovn.io/v1/subnets/${name}`, {
      method: 'DELETE',
    }),
};

// ============================================
// EIP API
// ============================================

export const eipApi = {
  list: (labelSelector?: string) =>
    request<K8sResourceList<OvnEip>>('/apis/kubeovn.io/v1/ovn-eips', {
      params: labelSelector ? { labelSelector } : undefined,
    }),

  get: (name: string) => request<OvnEip>(`/apis/kubeovn.io/v1/ovn-eips/${name}`),

  create: (eip: OvnEip) =>
    request<OvnEip>('/apis/kubeovn.io/v1/ovn-eips', {
      method: 'POST',
      body: JSON.stringify(eip),
    }),

  update: (name: string, eip: Partial<OvnEip>) =>
    request<OvnEip>(`/apis/kubeovn.io/v1/ovn-eips/${name}`, {
      method: 'PUT',
      body: JSON.stringify(eip),
    }),

  delete: (name: string) =>
    request<void>(`/apis/kubeovn.io/v1/ovn-eips/${name}`, {
      method: 'DELETE',
    }),
};

// ============================================
// SecurityGroup API
// ============================================

export const securityGroupApi = {
  list: (labelSelector?: string) =>
    request<K8sResourceList<SecurityGroup>>('/apis/kubeovn.io/v1/security-groups', {
      params: labelSelector ? { labelSelector } : undefined,
    }),

  get: (name: string) => request<SecurityGroup>(`/apis/kubeovn.io/v1/security-groups/${name}`),

  create: (sg: SecurityGroup) =>
    request<SecurityGroup>('/apis/kubeovn.io/v1/security-groups', {
      method: 'POST',
      body: JSON.stringify(sg),
    }),

  update: (name: string, sg: Partial<SecurityGroup>) =>
    request<SecurityGroup>(`/apis/kubeovn.io/v1/security-groups/${name}`, {
      method: 'PUT',
      body: JSON.stringify(sg),
    }),

  delete: (name: string) =>
    request<void>(`/apis/kubeovn.io/v1/security-groups/${name}`, {
      method: 'DELETE',
    }),
};

// ============================================
// EIP Group API
// ============================================

export const eipGroupApi = {
  list: (labelSelector?: string) =>
    request<K8sResourceList<IP>>('/apis/kubeovn.io/v1/ips', {
      params: labelSelector ? { labelSelector } : undefined,
    }),

  get: (name: string) => request<IP>(`/apis/kubeovn.io/v1/ips/${name}`),

  create: (ip: IP) =>
    request<IP>('/apis/kubeovn.io/v1/ips', {
      method: 'POST',
      body: JSON.stringify(ip),
    }),

  update: (name: string, ip: Partial<IP>) =>
    request<IP>(`/apis/kubeovn.io/v1/ips/${name}`, {
      method: 'PUT',
      body: JSON.stringify(ip),
    }),

  delete: (name: string) =>
    request<void>(`/apis/kubeovn.io/v1/ips/${name}`, {
      method: 'DELETE',
    }),
};

// ============================================
// Cloud Server API
// ============================================

export const serverApi = {
  list: (labelSelector?: string) =>
    request<K8sResourceList<CloudInstance>>('/apis/kubeovn.io/v1/cloud-instances', {
      params: labelSelector ? { labelSelector } : undefined,
    }),

  get: (name: string) => request<CloudInstance>(`/apis/kubeovn.io/v1/cloud-instances/${name}`),

  create: (server: CloudInstance) =>
    request<CloudInstance>('/apis/kubeovn.io/v1/cloud-instances', {
      method: 'POST',
      body: JSON.stringify(server),
    }),

  update: (name: string, server: Partial<CloudInstance>) =>
    request<CloudInstance>(`/apis/kubeovn.io/v1/cloud-instances/${name}`, {
      method: 'PUT',
      body: JSON.stringify(server),
    }),

  delete: (name: string) =>
    request<void>(`/apis/kubeovn.io/v1/cloud-instances/${name}`, {
      method: 'DELETE',
    }),
};
