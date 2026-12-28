# 云资源管理插件 - API 接口定义文档

> **版本**: v1.0  
> **日期**: 2026-03-13

---

## 一、概述

本文档定义了云资源管理插件与 Kubernetes API 的交互接口，包括所有支持的 CRD 资源和操作。

## 二、API 规范

### 2.1 基础 URL

通过 Headlamp API Proxy 访问 Kubernetes API:

```
/api/v1/...
/apis/{group}/{version}/...
```

### 2.2 请求方法

| 方法   | 说明         |
| ------ | ------------ |
| GET    | 获取资源     |
| POST   | 创建资源     |
| PUT    | 更新资源     |
| PATCH  | 部分更新     |
| DELETE | 删除资源     |

### 2.3 响应格式

```typescript
interface ApiResponse<T> {
  apiVersion: string;
  kind: string;
  metadata: {
    resourceVersion: string;
    continue?: string;
  };
  items: T[];
}
```

---

## 三、Kube-OVN 资源接口

### 3.1 VPC 管理

#### 3.1.1 获取 VPC 列表

```
GET /apis/kubeovn.io/v1/vpcs
```

**查询参数**:
- `labelSelector`: 标签选择器，如 `cloud.res.type=vpc`
- `fieldSelector`: 字段选择器
- `limit`: 分页限制
- `continue`: 分页令牌

**响应示例**:
```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "VpcList",
  "metadata": {
    "resourceVersion": "12345"
  },
  "items": [
    {
      "apiVersion": "kubeovn.io/v1",
      "kind": "Vpc",
      "metadata": {
        "name": "vpc-xxxxxxxxx",
        "annotations": {
          "cloudResName": "生产环境 VPC",
          "cloudResDesc": "用于生产环境的 VPC 网络",
          "cloudVpcNetworkCidrs": "192.168.0.0/16"
        },
        "labels": {
          "cloud.res.type": "vpc"
        },
        "creationTimestamp": "2024-01-01T10:00:00Z"
      },
      "spec": {
        "enableExternal": true,
        "extraExternalSubnets": ["join-subnet"],
        "staticRoutes": [
          {
            "cidr": "10.0.0.0/8",
            "nextHopIP": "192.168.1.254",
            "policy": "policyDst"
          }
        ]
      },
      "status": {
        "subnets": ["subnet-web", "subnet-db"],
        "vpcPeerings": [],
        "standby": false
      }
    }
  ]
}
```

#### 3.1.2 创建 VPC

```
POST /apis/kubeovn.io/v1/vpcs
```

**请求体**:
```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "Vpc",
  "metadata": {
    "name": "vpc-xxxxxxxxx",
    "annotations": {
      "cloudResName": "生产环境 VPC",
      "cloudResDesc": "用于生产环境的 VPC 网络",
      "cloudVpcNetworkCidrs": "192.168.0.0/16"
    },
    "labels": {
      "cloud.res.type": "vpc"
    }
  },
  "spec": {
    "enableExternal": false
  }
}
```

#### 3.1.3 更新 VPC

```
PUT /apis/kubeovn.io/v1/vpcs/{name}
PATCH /apis/kubeovn.io/v1/vpcs/{name}
```

#### 3.1.4 删除 VPC

```
DELETE /apis/kubeovn.io/v1/vpcs/{name}
```

---

### 3.2 子网管理

#### 3.2.1 获取子网列表

```
GET /apis/kubeovn.io/v1/subnets
```

**查询参数**:
- `labelSelector`: 如 `cloud.res.type=vpc-subnet`

#### 3.2.2 创建子网

```
POST /apis/kubeovn.io/v1/subnets
```

**请求体**:
```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "Subnet",
  "metadata": {
    "name": "subnet-xxxxxxxxx",
    "annotations": {
      "cloudResName": "Web 子网",
      "cloudResDesc": "用于 Web 服务的子网"
    },
    "labels": {
      "cloud.res.type": "vpc-subnet",
      "vpc-subnet": "vpc-xxxxxxxxx"
    }
  },
  "spec": {
    "vpc": "vpc-xxxxxxxxx",
    "cidrBlock": "192.168.1.0/24",
    "gateway": "192.168.1.1",
    "provider": "vpc-xxxxxxxxx-subnet-xxxxxxxxx.default.ovn"
  }
}
```

---

### 3.3 EIP 管理

#### 3.3.1 获取 EIP 列表

```
GET /apis/kubeovn.io/v1/ovn-eips
```

#### 3.3.2 创建 EIP

```
POST /apis/kubeovn.io/v1/ovn-eips
```

**请求体**:
```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "OvnEip",
  "metadata": {
    "name": "eip-xxxxxxxxx",
    "annotations": {
      "cloudResName": "Web EIP",
      "cloudResDesc": "用于 Web 服务的公网 IP"
    },
    "labels": {
      "cloud.res.type": "eip"
    }
  },
  "spec": {
    "externalSubnet": "eipg-xxxxxxxxx",
    "type": "nat",
    "v4Ip": "10.10.204.100"
  }
}
```

#### 3.3.3 绑定 EIP (创建 FIP)

```
POST /apis/kubeovn.io/v1/ovn-fips
```

**请求体**:
```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "OvnFip",
  "metadata": {
    "name": "eip-xxxxxxxxx"
  },
  "spec": {
    "ovnEip": "eip-xxxxxxxxx",
    "vpc": "vpc-xxxxxxxxx",
    "ipName": "i-xxxxxxxxx.default"
  }
}
```

---

### 3.4 NAT 规则管理

#### 3.4.1 SNAT 规则

**获取列表**:
```
GET /apis/kubeovn.io/v1/ovn-snat-rules
```

**创建**:
```
POST /apis/kubeovn.io/v1/ovn-snat-rules
```

**请求体**:
```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "OvnSnatRule",
  "metadata": {
    "name": "snat-xxxxxxxxx",
    "annotations": {
      "cloudResName": "Web SNAT"
    },
    "labels": {
      "vpcLRPEip": "vpc-xxxxxxxxx-join-subnet"
    }
  },
  "spec": {
    "ovnEip": "vpc-xxxxxxxxx-join-subnet",
    "vpc": "vpc-xxxxxxxxx",
    "vpcSubnet": "subnet-xxxxxxxxx",
    "v4IpCidr": "192.168.1.0/24"
  }
}
```

#### 3.4.2 DNAT 规则

**获取列表**:
```
GET /apis/kubeovn.io/v1/ovn-dnat-rules
```

**创建**:
```
POST /apis/kubeovn.io/v1/ovn-dnat-rules
```

**请求体**:
```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "OvnDnatRule",
  "metadata": {
    "name": "dnat-xxxxxxxxx",
    "annotations": {
      "cloudResName": "Web DNAT"
    },
    "labels": {
      "vpcLRPEip": "vpc-xxxxxxxxx-join-subnet"
    }
  },
  "spec": {
    "ovnEip": "vpc-xxxxxxxxx-join-subnet",
    "vpc": "vpc-xxxxxxxxx",
    "v4Ip": "192.168.1.100",
    "protocol": "tcp",
    "internalPort": "80",
    "externalPort": "8080"
  }
}
```

---

### 3.5 负载均衡器

#### 3.5.1 获取列表

```
GET /apis/kubeovn.io/v1/switch-lb-rules
```

#### 3.5.2 创建

```
POST /apis/kubeovn.io/v1/switch-lb-rules
```

**请求体**:
```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "SwitchLBRule",
  "metadata": {
    "name": "lb-xxxxxxxxx",
    "annotations": {
      "cloudResName": "Web LB",
      "cloudResDesc": "Web 服务负载均衡器"
    },
    "labels": {
      "cloud.res.type": "lb",
      "vpc-res": "vpc-xxxxxxxxx"
    }
  },
  "spec": {
    "vip": "192.168.1.200",
    "selector": ["app=web"],
    "sessionAffinity": "ClientIP",
    "namespace": "default",
    "ports": [
      {
        "name": "http",
        "port": 80,
        "targetPort": 80,
        "protocol": "tcp"
      }
    ]
  }
}
```

---

### 3.6 VIP 管理

#### 3.6.1 获取列表

```
GET /apis/kubeovn.io/v1/vips
```

#### 3.6.2 创建

```
POST /apis/kubeovn.io/v1/vips
```

**请求体**:
```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "Vip",
  "metadata": {
    "name": "vip-xxxxxxxxx",
    "annotations": {
      "cloudResName": "Web VIP"
    },
    "labels": {
      "cloud.res.type": "vip",
      "vpc-res": "vpc-xxxxxxxxx",
      "subnet-res": "subnet-xxxxxxxxx"
    }
  },
  "spec": {
    "vpc": "vpc-xxxxxxxxx",
    "subnet": "subnet-xxxxxxxxx"
  }
}
```

---

### 3.7 安全组

#### 3.7.1 获取列表

```
GET /apis/kubeovn.io/v1/security-groups
```

#### 3.7.2 创建

```
POST /apis/kubeovn.io/v1/security-groups
```

**请求体**:
```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "SecurityGroup",
  "metadata": {
    "name": "sg-xxxxxxxxx",
    "annotations": {
      "cloudResName": "Web Security Group"
    },
    "labels": {
      "cloud.res.type": "security-group"
    }
  },
  "spec": {
    "allowSameGroupTraffic": true,
    "ingressRules": [
      {
        "ipVersion": "ipv4",
        "protocol": "tcp",
        "priority": 1,
        "remoteType": "address",
        "remoteAddress": "0.0.0.0/0",
        "portRangeMin": 80,
        "portRangeMax": 80,
        "policy": "allow"
      }
    ],
    "egressRules": []
  }
}
```

---

## 四、Gateway API 资源接口

### 4.1 Gateway

#### 4.1.1 获取列表

```
GET /apis/gateway.networking.k8s.io/v1/gateways
```

#### 4.1.2 创建

```
POST /apis/gateway.networking.k8s.io/v1/gateways
```

**请求体**:
```json
{
  "apiVersion": "gateway.networking.k8s.io/v1",
  "kind": "Gateway",
  "metadata": {
    "name": "egw-xxxxxxxxx",
    "namespace": "default",
    "annotations": {
      "cloudResName": "Web Gateway"
    },
    "labels": {
      "cloud.res.type": "envoy-gateway"
    }
  },
  "spec": {
    "gatewayClassName": "vpc-xxxxxxxxx-subnet-xxxxxxxxx",
    "listeners": [
      {
        "name": "egwl-xxxxxxxxx",
        "protocol": "HTTP",
        "port": 80
      }
    ]
  }
}
```

---

### 4.2 HTTPRoute

#### 4.2.1 获取列表

```
GET /apis/gateway.networking.k8s.io/v1/httproutes
```

#### 4.2.2 创建

```
POST /apis/gateway.networking.k8s.io/v1/httproutes
```

**请求体**:
```json
{
  "apiVersion": "gateway.networking.k8s.io/v1",
  "kind": "HTTPRoute",
  "metadata": {
    "name": "httpr-xxxxxxxxx",
    "namespace": "default",
    "labels": {
      "cloud.res.route.gw.egw-xxxxxxxxx": "",
      "cloud.res.route.gc": "vpc-xxxxxxxxx-subnet-xxxxxxxxx"
    }
  },
  "spec": {
    "parentRefs": [
      {
        "name": "egw-xxxxxxxxx",
        "sectionName": "egwl-xxxxxxxxx"
      }
    ],
    "rules": [
      {
        "matches": [
          {
            "path": {
              "type": "PathPrefix",
              "value": "/"
            }
          }
        ],
        "backendRefs": [
          {
            "name": "bendg-xxxxxxxxx",
            "port": 80,
            "weight": 100
          }
        ]
      }
    ]
  }
}
```

---

## 五、Kubernetes 原生资源接口

### 5.1 Pod (云服务器)

#### 5.1.1 获取列表

```
GET /api/v1/namespaces/default/pods
?labelSelector=cloud.res.type=cloud-instance
```

#### 5.1.2 创建

```
POST /api/v1/namespaces/default/pods
```

**请求体**:
```json
{
  "apiVersion": "v1",
  "kind": "Pod",
  "metadata": {
    "name": "i-xxxxxxxxx",
    "namespace": "default",
    "labels": {
      "cloud.res.type": "cloud-instance"
    },
    "annotations": {
      "cloudResName": "Web Server",
      "ovn.kubernetes.io/logical_switch": "subnet-xxxxxxxxx",
      "podType": "cloudInstance"
    }
  },
  "spec": {
    "containers": [
      {
        "name": "cloud-instance-container",
        "image": "nginx:latest",
        "securityContext": {
          "privileged": true
        }
      }
    ]
  }
}
```

---

### 5.2 Service (后端服务器组)

#### 5.2.1 获取列表

```
GET /api/v1/namespaces/default/services
?labelSelector=cloud.res.type=backend-group
```

#### 5.2.2 创建

```
POST /api/v1/namespaces/default/services
```

**请求体**:
```json
{
  "apiVersion": "v1",
  "kind": "Service",
  "metadata": {
    "name": "bendg-xxxxxxxxx",
    "namespace": "default",
    "labels": {
      "cloud.res.type": "backend-group",
      "cloud.res.vpc": "vpc-xxxxxxxxx"
    },
    "annotations": {
      "cloudResName": "Web Backend"
    }
  },
  "spec": {
    "clusterIP": "None",
    "selector": {
      "app": "web"
    },
    "ports": [
      {
        "port": 80,
        "targetPort": 80
      }
    ]
  }
}
```

---

### 5.3 ConfigMap

#### 5.3.1 镜像配置

```
GET /api/v1/namespaces/cloud-instance-images/configmaps
POST /api/v1/namespaces/cloud-instance-images/configmaps
```

**请求体**:
```json
{
  "apiVersion": "v1",
  "kind": "ConfigMap",
  "metadata": {
    "name": "img-xxxxxxxxx",
    "namespace": "cloud-instance-images"
  },
  "data": {
    "resName": "Nginx",
    "resDesc": "Nginx Web Server",
    "image": "nginx:latest"
  }
}
```

#### 5.3.2 SSH 密钥

```
GET /api/v1/namespaces/default/configmaps
?labelSelector=cloud.res.type=ssh-key
POST /api/v1/namespaces/default/configmaps
```

**请求体**:
```json
{
  "apiVersion": "v1",
  "kind": "ConfigMap",
  "metadata": {
    "name": "kp-xxxxxxxxx",
    "labels": {
      "cloud.res.type": "ssh-key"
    }
  },
  "data": {
    "resName": "My Key",
    "ssh-pub": "ssh-rsa AAAA..."
  }
}
```

#### 5.3.3 实例标签

```
GET /api/v1/namespaces/cloud-instance-labels/configmaps
?labelSelector=cloud.res.type=instance-label
```

---

## 六、错误处理

### 6.1 错误响应格式

```json
{
  "kind": "Status",
  "apiVersion": "v1",
  "metadata": {},
  "status": "Failure",
  "message": "resource not found",
  "reason": "NotFound",
  "details": {
    "name": "vpc-xxxxxxxxx",
    "group": "kubeovn.io",
    "kind": "vpcs"
  },
  "code": 404
}
```

### 6.2 常见错误码

| 状态码 | 说明           |
| ------ | -------------- |
| 200    | 成功           |
| 201    | 创建成功       |
| 400    | 请求参数错误   |
| 401    | 未授权         |
| 403    | 禁止访问       |
| 404    | 资源不存在     |
| 409    | 资源冲突       |
| 422    | 无法处理的实体 |
| 500    | 服务器内部错误 |

---

## 七、分页与筛选

### 7.1 分页参数

| 参数       | 说明             |
| ---------- | ---------------- |
| limit      | 每页数量         |
| continue   | 分页令牌         |
| resourceVersion | 资源版本    |

### 7.2 筛选参数

| 参数           | 说明           | 示例                           |
| -------------- | -------------- | ------------------------------ |
| labelSelector  | 标签选择器     | `cloud.res.type=vpc`           |
| fieldSelector  | 字段选择器     | `metadata.name=vpc-xxxxxxxxx`  |

---

## 八、Webhook 与事件

### 8.1 监听资源变更

使用 Kubernetes Watch API:

```
GET /apis/kubeovn.io/v1/vpcs?watch=true&resourceVersion={version}
```

### 8.2 事件查询

```
GET /api/v1/events
?fieldSelector=involvedObject.name={resourceName}
```
