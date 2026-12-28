# Headlamp 插件调试记录

## 项目信息
- **项目名称**: cloud-portal
- **项目路径**: `/root/react/cloud`
- **Headlamp 版本**: v0.39.0
- **插件版本**: 1.0.0
- **@kinvolk/headlamp-plugin 版本**: ^0.13.1

## 环境配置

### 1. Kubernetes 集群配置
```bash
# K8s Master 节点
k8smaster: 192.168.200.2

# kubeconfig 路径
/root/.kube/config
```

### 2. Headlamp Docker 运行命令
```bash
# 停止旧容器
docker stop headlamp-test
docker rm headlamp-test

# 启动 Headlamp 容器
docker run -d --name headlamp-test \
  --add-host=k8smaster:192.168.200.2 \
  -p 4466:4466 \
  -v /root/.kube/config:/home/headlamp/.kube/config:ro \
  -v /tmp/headlamp-plugins/cloud:/headlamp/plugins/cloud \
  ghcr.io/headlamp-k8s/headlamp:v0.39.0
```

### 3. 插件目录结构
```
/tmp/headlamp-plugins/cloud/
├── main.js          # 插件构建输出
└── package.json     # 插件 package.json
```

### 4. 构建和部署流程
```bash
# 1. 进入项目目录
cd /root/react/cloud

# 2. 安装依赖
npm install

# 3. 构建插件
npm run build

# 4. 复制到插件目录
cp dist/main.js /tmp/headlamp-plugins/cloud/
cp package.json /tmp/headlamp-plugins/cloud/

# 5. 重启 Headlamp
docker restart headlamp-test

# 6. 验证插件加载
curl -s http://localhost:4466/plugins | python3 -m json.tool
```

### 5. 访问地址
- Headlamp: http://localhost:4466
- 插件路径: http://localhost:4466/cloud-portal

### 6. 常用调试命令
```bash
# 查看 Headlamp 日志
docker logs -f headlamp-test

# 查看插件列表
curl -s http://localhost:4466/plugins

# 查看 Kube-OVN 资源
kubectl get vpcs.kubeovn.io
kubectl get subnets.kubeovn.io
kubectl get ovn-eips.kubeovn.io
kubectl get pods -l cloud.res.type=cloud-instance
kubectl get security-groups.kubeovn.io

# 停止 Headlamp
docker stop headlamp-test

# 进入容器
docker exec -it headlamp-test sh
```

## 项目结构

```
/root/react/cloud/
├── src/
│   ├── index.tsx                    # 插件入口文件
│   ├── constants.ts                 # 常量定义
│   ├── types/
│   │   └── index.ts                 # TypeScript 类型定义
│   ├── utils/
│   │   ├── api.ts                   # API 封装
│   │   └── helpers.ts               # 辅助函数
│   ├── hooks/
│   │   ├── useForm.ts               # 表单 Hook
│   │   └── useResource.ts           # 资源 Hook
│   └── components/
│       ├── common/
│       │   ├── Form/                # 通用表单组件
│       │   └── ResourceList/        # 资源列表组件
│       ├── networking/
│       │   ├── vpc/                 # VPC 组件
│       │   ├── subnet/              # 子网组件
│       │   └── eip/                 # EIP 组件
│       ├── compute/
│       │   └── server/              # 云服务器组件
│       ├── accessControl/
│       │   └── securityGroup/       # 安全组组件
│       └── boss/
│           └── eipGroup/            # EIP 组组件
├── dist/
│   └── main.js                      # 构建输出
├── package.json                     # 项目配置
├── tsconfig.json                    # TypeScript 配置
└── DEBUG_NOTES.md                   # 本文件
```

## 现有问题

### 问题 1: 插件不兼容警告
**状态**: 🔴 未解决
**现象**: 
```
Warning. Incompatible plugins disabled: (cloud-portal)
```

**已尝试的解决方案**:
1. ✅ 更新了 `headlamp-plugin.json` 中的 `engines.headlamp` 版本
2. ✅ 将 `@kinvolk/headlamp-plugin` 移到 `devDependencies`
3. ✅ 添加了 `headlamp` 字段（i18n 配置）
4. ✅ 删除了 `headlamp-plugin.json` 文件
5. ✅ 按照 kube-ovn-plugin 方式重写入口文件（使用 `registerAppBarAction` + `useEffect` 延迟注册）
6. ✅ 添加了 `icon` 属性到 sidebar 注册

**参考工作配置**:
- kube-ovn-plugin 可以正常加载
- 对比差异后已同步配置

**可能原因**:
- Headlamp 0.39 的插件兼容性检查机制需要进一步研究
- 可能需要检查 Headlamp 前端代码中的 `compatibleVersion` 值

**下一步调试方向**:
1. 检查 Headlamp 容器中的前端 JS 代码，找到 `compatibleVersion` 的具体值
2. 对比 kube-ovn-plugin 和 cloud-portal 的构建输出差异
3. 检查是否有其他隐藏的配置要求

### 问题 2: 插件功能验证
**状态**: 🟡 待验证
**说明**: 由于不兼容警告，尚未验证插件功能是否正常

**需要验证的功能**:
- VPC 列表展示
- 子网列表展示
- EIP 列表展示
- 云服务器列表展示
- 安全组列表展示
- 侧边栏菜单显示

## 集群资源情况

```
VPC:          9 个
Subnets:      13 个
EIP:          6 个
Pods:         9 个（云服务器）
Security Groups: 1 个
```

## 参考项目

### kube-ovn-plugin（可正常工作）
- **路径**: `/root/react/kube-ovn-plugin`
- **特点**:
  - 使用 `registerAppBarAction` 延迟注册
  - 使用 `useTranslation` hook
  - 有 `headlamp` 字段配置 i18n
  - `@kinvolk/headlamp-plugin` 在 `devDependencies` 中

## 调试记录

### 2024-03-14
1. 初始构建和部署
2. 遇到不兼容警告
3. 尝试多种配置修改
4. 按照 kube-ovn-plugin 方式重写入口文件
5. 问题仍未解决

## 注意事项

1. **权限问题**: kubeconfig 文件需要设置权限 `chmod 644 /root/.kube/config`
2. **hosts 配置**: Docker 容器需要添加 `--add-host=k8smaster:192.168.200.2`
3. **缓存问题**: 浏览器可能需要强制刷新 `Ctrl+Shift+R`
4. **插件目录**: 必须挂载到 `/headlamp/plugins/<plugin-name>`

## 相关链接

- Headlamp 文档: https://headlamp.dev/docs/latest/development/plugins/
- Kube-OVN 文档: https://kubeovn.github.io/docs/stable/

---

**最后更新**: 2024-03-14
**调试人员**: Cloud Portal Team
