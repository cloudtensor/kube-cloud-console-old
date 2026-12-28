// 云资源管理插件 - Hooks 导出

export { useForm } from './useForm';
export { useResource, useResourceDetail } from './useResource';
export {
  ResourceListProvider,
  ResourceDetailProvider,
  useResourceOperations,
  VPC_CRD_NAME,
  SUBNET_CRD_NAME,
  EIP_CRD_NAME,
  SECURITY_GROUP_CRD_NAME,
  CLOUD_INSTANCE_CRD_NAME,
} from './useK8sResource';
