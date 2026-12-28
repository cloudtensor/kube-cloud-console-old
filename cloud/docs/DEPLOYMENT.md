# 云资源管理插件 - 部署说明文档

> **版本**: v1.0  
> **日期**: 2026-03-13

---

## 一、环境要求

### 1.1 运行环境

| 环境          | 版本要求 | 说明                         |
| ------------- | -------- | ---------------------------- |
| Headlamp      | ≥ 0.13.0 | Kubernetes Web UI            |
| Kubernetes    | ≥ 1.29   | 集群版本                     |
| Kube-OVN      | ≥ 1.15   | 网络组件                     |
| Multus CNI    | latest   | 多网络接口支持               |
| Gateway API   | v1       | Kubernetes 网关 API 标准 CRD |
| Envoy Gateway | latest   | Envoy 网关控制器             |
| Node.js       | ≥ 18.0   | 开发环境                     |

### 1.2 前置条件

1. **安装 Headlamp**

```bash
# 使用 kubectl 安装
kubectl apply -f https://raw.githubusercontent.com/headlamp-k8s/headlamp/main/kubernetes-headlamp.yaml

# 或使用 Helm
helm repo add headlamp https://headlamp-k8s.github.io/headlamp/
helm install headlamp headlamp/headlamp
```

2. **安装 Kube-OVN**

```bash
# 参考 Kube-OVN 官方文档
# https://kubeovn.github.io/docs/guide/setup/
```

3. **安装 Gateway API CRDs**

```bash
kubectl apply -f https://github.com/kubernetes-sigs/gateway-api/releases/download/v1.0.0/standard-install.yaml
```

4. **安装 Envoy Gateway**

```bash
# 参考 Envoy Gateway 官方文档
# https://gateway.envoyproxy.io/docs/
```

---

## 二、安装步骤

### 2.1 从源码构建

1. **克隆代码**

```bash
git clone https://github.com/cloud-portal/headlamp-plugin.git
cd headlamp-plugin
```

2. **安装依赖**

```bash
npm install
```

3. **构建插件**

```bash
npm run build
```

4. **打包插件**

```bash
npm run package
```

打包完成后会生成 `cloud-portal-1.0.0.tgz` 文件。

### 2.2 安装插件

#### 方式一：Headlamp 桌面版

1. 打开 Headlamp 桌面应用
2. 进入插件管理页面
3. 点击"安装插件"
4. 选择 `cloud-portal-1.0.0.tgz` 文件
5. 重启 Headlamp

#### 方式二：Headlamp 集群版

```bash
# 1. 解压插件包
tar -xzf cloud-portal-1.0.0.tgz

# 2. 复制到 Headlamp 插件目录
# 如果使用 Helm 部署
kubectl cp ./package headlamp-pod:/headlamp/plugins/cloud-portal

# 3. 重启 Headlamp Pod
kubectl rollout restart deployment headlamp
```

#### 方式三：开发模式

```bash
# 1. 启动开发服务器
npm start

# 2. 在 Headlamp 中启用开发模式
# 进入 Headlamp 设置 → 插件 → 启用开发者模式
# 添加插件路径: /path/to/headlamp-plugin/dist
```

---

## 三、配置说明

### 3.1 基础配置

插件安装后无需额外配置即可使用。系统会自动检测 Kubernetes 集群中的 Kube-OVN 资源。

### 3.2 高级配置

#### 3.2.1 自定义命名空间

如果需要指定特定的命名空间，可以设置环境变量：

```yaml
# headlamp-deployment-patch.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: headlamp
spec:
  template:
    spec:
      containers:
        - name: headlamp
          env:
            - name: CLOUD_PORTAL_NAMESPACE
              value: "default"
```

#### 3.2.2 资源限制

```yaml
# 为插件设置资源限制
apiVersion: v1
kind: LimitRange
metadata:
  name: cloud-portal-limits
  namespace: headlamp
spec:
  limits:
    - default:
        cpu: 500m
        memory: 256Mi
      defaultRequest:
        cpu: 100m
        memory: 128Mi
      type: Container
```

---

## 四、验证安装

### 4.1 检查插件状态

1. 登录 Headlamp
2. 查看左侧导航栏，应出现"云平台"菜单
3. 点击"云平台"，应显示云平台首页

### 4.2 验证功能

1. **VPC 管理**
   - 进入"网络 → VPC 网络"
   - 应显示 VPC 列表（如有）
   - 尝试创建测试 VPC

2. **子网管理**
   - 进入"网络 → 私有网络"
   - 应显示子网列表

3. **云服务器**
   - 进入"计算 → 云服务器"
   - 应显示云服务器实例列表

---

## 五、升级与卸载

### 5.1 升级插件

1. **备份数据**

```bash
# 导出所有 Kube-OVN 资源
kubectl get vpcs.kubeovn.io -o yaml > backup-vpcs.yaml
kubectl get subnets.kubeovn.io -o yaml > backup-subnets.yaml
# ... 其他资源
```

2. **卸载旧版本**

参考下方卸载步骤。

3. **安装新版本**

按照安装步骤安装新版本。

### 5.2 卸载插件

#### Headlamp 桌面版

1. 打开 Headlamp 设置
2. 进入插件管理
3. 找到"云资源管理门户"
4. 点击"卸载"

#### Headlamp 集群版

```bash
# 1. 删除插件目录
kubectl exec -it headlamp-pod -- rm -rf /headlamp/plugins/cloud-portal

# 2. 重启 Headlamp
kubectl rollout restart deployment headlamp
```

---

## 六、故障排查

### 6.1 常见问题

#### 问题 1：插件未显示

**现象**: 左侧导航栏没有"云平台"菜单

**排查步骤**:
1. 检查插件是否正确安装
   ```bash
   kubectl exec -it headlamp-pod -- ls -la /headlamp/plugins/
   ```

2. 查看 Headlamp 日志
   ```bash
   kubectl logs -l app=headlamp
   ```

3. 确认插件格式正确
   - 检查 `package.json` 是否存在
   - 检查 `main.js` 是否存在

#### 问题 2：无法获取资源列表

**现象**: 资源列表显示为空或加载失败

**排查步骤**:
1. 检查 Kube-OVN 是否安装
   ```bash
   kubectl get crd | grep kubeovn
   ```

2. 检查 RBAC 权限
   ```bash
   kubectl auth can-i list vpcs.kubeovn.io
   ```

3. 检查网络连接
   ```bash
   kubectl exec -it headlamp-pod -- curl -k https://kubernetes.default.svc/healthz
   ```

#### 问题 3：创建资源失败

**现象**: 创建资源时提示错误

**排查步骤**:
1. 检查资源定义是否正确
2. 查看 Kubernetes 事件
   ```bash
   kubectl get events --field-selector reason=FailedCreate
   ```

3. 检查 Kube-OVN 控制器日志
   ```bash
   kubectl logs -n kube-system -l app=kube-ovn-controller
   ```

### 6.2 调试模式

启用调试日志：

```bash
# 设置环境变量
kubectl set env deployment/headlamp CLOUD_PORTAL_DEBUG=true

# 查看详细日志
kubectl logs -l app=headlamp -f
```

### 6.3 获取支持

- **GitHub Issues**: https://github.com/cloud-portal/headlamp-plugin/issues
- **文档**: https://cloud-portal.readthedocs.io
- **社区**: https://slack.cloud-portal.io

---

## 七、安全配置

### 7.1 RBAC 配置

确保 Headlamp 使用的 ServiceAccount 具有足够的权限：

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: cloud-portal-role
rules:
  # Kube-OVN 资源
  - apiGroups: ["kubeovn.io"]
    resources: ["vpcs", "subnets", "vips", "ovn-eips", "ovn-fips", "ovn-snat-rules", "ovn-dnat-rules", "switch-lb-rules", "security-groups", "ips"]
    verbs: ["get", "list", "watch", "create", "update", "patch", "delete"]
  
  # Gateway API 资源
  - apiGroups: ["gateway.networking.k8s.io"]
    resources: ["gateways", "httproutes", "gatewayclasses"]
    verbs: ["get", "list", "watch", "create", "update", "patch", "delete"]
  
  # Kubernetes 原生资源
  - apiGroups: [""]
    resources: ["pods", "services", "configmaps"]
    verbs: ["get", "list", "watch", "create", "update", "patch", "delete"]
  
  # 网络附加定义
  - apiGroups: ["k8s.cni.cncf.io"]
    resources: ["network-attachment-definitions"]
    verbs: ["get", "list", "watch", "create", "update", "patch", "delete"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: cloud-portal-binding
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: cloud-portal-role
subjects:
  - kind: ServiceAccount
    name: headlamp
    namespace: headlamp
```

### 7.2 网络策略

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: cloud-portal-policy
  namespace: headlamp
spec:
  podSelector:
    matchLabels:
      app: headlamp
  policyTypes:
    - Ingress
    - Egress
  ingress:
    - from:
        - namespaceSelector: {}
      ports:
        - protocol: TCP
          port: 4466
  egress:
    - to:
        - namespaceSelector: {}
      ports:
        - protocol: TCP
          port: 443
        - protocol: TCP
          port: 6443
```

---

## 八、性能调优

### 8.1 资源限制

```yaml
resources:
  limits:
    cpu: 1000m
    memory: 512Mi
  requests:
    cpu: 200m
    memory: 256Mi
```

### 8.2 缓存配置

```yaml
env:
  - name: CLOUD_PORTAL_CACHE_TTL
    value: "300"  # 缓存时间（秒）
  - name: CLOUD_PORTAL_MAX_ITEMS
    value: "1000"  # 最大缓存条目数
```

---

## 九、备份与恢复

### 9.1 备份

```bash
#!/bin/bash
# backup.sh

BACKUP_DIR="./backup-$(date +%Y%m%d)"
mkdir -p $BACKUP_DIR

# 备份所有云资源
kubectl get vpcs.kubeovn.io -o yaml > $BACKUP_DIR/vpcs.yaml
kubectl get subnets.kubeovn.io -o yaml > $BACKUP_DIR/subnets.yaml
kubectl get ovn-eips.kubeovn.io -o yaml > $BACKUP_DIR/eips.yaml
kubectl get switch-lb-rules.kubeovn.io -o yaml > $BACKUP_DIR/lbs.yaml
kubectl get security-groups.kubeovn.io -o yaml > $BACKUP_DIR/sgs.yaml

# 备份 ConfigMap
kubectl get configmaps -n cloud-instance-images -o yaml > $BACKUP_DIR/images.yaml
kubectl get configmaps -n cloud-instance-labels -o yaml > $BACKUP_DIR/labels.yaml

echo "Backup completed: $BACKUP_DIR"
```

### 9.2 恢复

```bash
#!/bin/bash
# restore.sh

BACKUP_DIR=$1

# 恢复资源
kubectl apply -f $BACKUP_DIR/vpcs.yaml
kubectl apply -f $BACKUP_DIR/subnets.yaml
kubectl apply -f $BACKUP_DIR/eips.yaml
kubectl apply -f $BACKUP_DIR/lbs.yaml
kubectl apply -f $BACKUP_DIR/sgs.yaml
kubectl apply -f $BACKUP_DIR/images.yaml
kubectl apply -f $BACKUP_DIR/labels.yaml

echo "Restore completed from: $BACKUP_DIR"
```
