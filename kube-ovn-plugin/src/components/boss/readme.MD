## eip 相关的 vlan

```
ip link del dev ml1000001
ip link del dev ml1000002
ip link del dev ml1000003
ip link del dev eth0.1000
```

ip link add link eth3 name eth3.100 type vlan id 100

```
ip link add link eth0 name eth0.1100 type vlan id 1100
ip link set eth0.1100 up
ip link add link eth0 name eth0.1101 type vlan id 1101
ip link set eth0.1101 up
ip link add link eth0 name eth0.1102 type vlan id 1102
ip link set eth0.1102 up


ip link add link eth4 name eth4.1100 type vlan id 1100
ip link set eth4.1100 up



ip link add link eth0 name eth0.1000 type vlan id 1000
ip link set eth0.1000 up
ip link add link eth0.1000 name ml1000001 type macvlan mode bridge
ip link set ml1000001 up

ip link add link eth0.1000 name ml1000002 type macvlan mode bridge
ip link add link eth0.1000 name ml1000003 type macvlan mode bridge
ip link set ml1000002 up
ip link set ml1000003 up


cat > eip-provider.yaml <<EOF
apiVersion: kubeovn.io/v1
kind: ProviderNetwork
metadata:
  name: ml1000001
  labels:
    cloud.info.eip.vlan: '1000'
    cloud.res.type: eip-access-point
spec:
  defaultInterface: ml1000001
---
apiVersion: kubeovn.io/v1
kind: Vlan
metadata:
  name: ml1000001
  labels:
    cloud.info.eip.vlan: '1000'
    cloud.res.type: eip-access-point
spec:
  id: 0
  provider: ml1000001
---
apiVersion: kubeovn.io/v1
kind: ProviderNetwork
metadata:
  name: ml1000002
  labels:
    cloud.info.eip.vlan: '1000'
    cloud.res.type: eip-access-point
spec:
  defaultInterface: ml1000002
---
apiVersion: kubeovn.io/v1
kind: Vlan
metadata:
  name: ml1000002
  labels:
    cloud.info.eip.vlan: '1000'
    cloud.res.type: eip-access-point
spec:
  id: 0
  provider: ml1000002
---
apiVersion: kubeovn.io/v1
kind: ProviderNetwork
metadata:
  name: ml1000003
  labels:
    cloud.info.eip.vlan: '1000'
    cloud.res.type: eip-access-point
spec:
  defaultInterface: ml1000003
---
apiVersion: kubeovn.io/v1
kind: Vlan
metadata:
  name: ml1000003
  labels:
    cloud.info.eip.vlan: '1000'
    cloud.res.type: eip-access-point
spec:
  id: 0
  provider: ml1000003
EOF


########

apiVersion: kubeovn.io/v1
kind: Subnet
metadata:
  name: extra
spec:
  protocol: IPv4
  cidrBlock: 10.10.204.0/24
  gateway: 10.10.204.254
  vlan: vlan0
  excludeIps:
  - 10.10.204.1..10.10.204.100
```

```
# 首先通过添加标签指定 external-gw-nodes
kubectl label nodes k8smaster k8snode ovn.kubernetes.io/external-gw=true
```

### 申请及绑定 eip fip

```
kind: OvnEip
apiVersion: kubeovn.io/v1
metadata:
  name: eip-static
spec:
  externalSubnet: external204
  type: nat

---
kind: OvnFip
apiVersion: kubeovn.io/v1
metadata:
  name: eip-static
spec:
  ovnEip: eip-static
  ipName: vpc-1-busybox01.vpc1  # 注意这里是 ip crd 的名字，具有唯一性
  type: "centralized"           # centralized 或者 distributed

--
# 或者通过传统指定 VPC 以及 内网 ip 的方式

kind: OvnFip
apiVersion: kubeovn.io/v1
metadata:
  name: eip-static
spec:
  ovnEip: eip-static
  vpc: vpc1
  v4Ip: 192.168.0.2
  type: "centralized"
```
