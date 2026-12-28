import { ResourceListView } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { ResourceTableColumn } from '@kinvolk/headlamp-plugin/lib/CommonComponents/Resource/ResourceTable';
import { KubeCRD } from '@kinvolk/headlamp-plugin/lib/k8s/crd';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import { pushClos } from '../../utils/displayClos';
import { CRIListProvider } from '../common/ResourceProvider';

export function ipDisplayCols(t: any) {
  const cols: ResourceTableColumn<KubeObject<KubeCRD>>[] = [];
  const tupleList = [
    ['resID', '.metadata.name', 'string', 'ips.kubeovn.io'],
    ['ipSubnet', '.spec.subnet', 'string', 'subnets.kubeovn.io'],
    ['ipAddress', '.spec.ipAddress', 'string', ''],
    ['ipMacAddress', '.spec.macAddress', 'string', ''],
    ['ipInstance', '.spec.podName', 'string', 'pod'],
  ];
  pushClos(tupleList, cols, t);
  return cols;
}

/*
apiVersion: kubeovn.io/v1
kind: IP
metadata:
  labels:
    ovn.kubernetes.io/ip_reserved: "false"
    ovn.kubernetes.io/node-name: k8snode
    ovn.kubernetes.io/subnet: subnet-756756f4
    subnet-756756f4: ""
  name: i-a0a177c1.default
spec:
  ipAddress: 192.168.0.2
  macAddress: ae:14:5e:cb:86:94
  namespace: default
  podName: i-a0a177c1
  subnet: subnet-756756f4
  v4IpAddress: 192.168.0.2

ips.kubeovn.io
*/

export function IPDisplayComponent(t: any) {
  console.log('IPDisplayComponent running...');
  const title = 'Network Interfaces';

  const IPComponent = () => (
    <CRIListProvider crdName={'ips.kubeovn.io'}>
      {items => (
        <ResourceListView
          title={t(title)}
          headerProps={{
            noNamespaceFilter: true,
          }}
          data={items}
          columns={ipDisplayCols(t)}
          id="cloud-network-interfaces"
        />
      )}
    </CRIListProvider>
  );
  return IPComponent();
}
