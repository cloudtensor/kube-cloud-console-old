# oeip 使用

## 申请 oeip

```
kind: OvnEip
apiVersion: kubeovn.io/v1
metadata:
  name: eip-static
spec:
  externalSubnet: external204
  type: nat  # type: lrp, lsp, nat
  v4Ip: '192.168.1.1' # 默认不指定
  macAddress: '00:00:00:00:00:00' # 默认不指定

```

## oeip 使用的三种方式

### 绑定给 OvnFip

```
kind: OvnFip
apiVersion: kubeovn.io/v1
metadata:
  name: eip-static
spec:
  ovnEip: eip-static
  ipName: vpc-1-busybox01.vpc1  # 注意这里是 ip crd 的名字，具有唯一性
  vpc: vpc1             # 与 ipName 对等
  v4Ip: 192.168.0.2     # 与 ipName 对等

  ipType: vip           # vip, ip， 默认ip，这里可以绑定给vip
  ipName: test-fip-vip  # vip name

  type: "centralized"           # centralized 或者 distributed ???
```

### 创建 Vip 供 OvnFip 使用

```
apiVersion: kubeovn.io/v1
kind: Vip
metadata:
  name: test-fip-vip
spec:
  subnet: vpc1-subnet1
```

### snat 规则

```
kind: OvnSnatRule
apiVersion: kubeovn.io/v1
metadata:
  name: snat-for-subnet-in-vpc
spec:
  ovnEip: snat-for-subnet-in-vpc
  vpcSubnet: vpc1-subnet1 # eip 对应整个网段

  ipName: vpc-1-busybox02.vpc1 # eip 对应单个 pod ip

  vpc: vpc1
  v4IpCidr: 192.168.0.0/24 # 与 vpcSubnet 对等
```

### dnat 规则

```
kind: OvnDnatRule
apiVersion: kubeovn.io/v1
metadata:
  name: eip-dnat
spec:
  ovnEip: eip-dnat
  ipName: vpc-1-busybox01.vpc1 # 注意这里是 pod ip crd 的名字，具有唯一性
  protocol: tcp
  internalPort: "22"
  externalPort: "22"

  # 给 ip
  vpc: vpc1
  v4Ip: 192.168.0.3
```

### dnat 给 vip

```
kind: OvnDnatRule
apiVersion: kubeovn.io/v1
metadata:
  name: eip-dnat
spec:
  ipType: vip  # 默认情况下 dnat 是面向 pod ip 的，这里需要标注指定对接到 vip 资源
  ovnEip: eip-dnat
  protocol: tcp
  internalPort: "22"
  externalPort: "22"

  ipName: test-dnat-vip

  vpc: vpc1
  v4Ip: 192.168.0.4
```
