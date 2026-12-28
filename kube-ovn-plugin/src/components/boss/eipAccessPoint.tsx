import { ResourceListView } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { ResourceTableColumn } from '@kinvolk/headlamp-plugin/lib/CommonComponents/Resource/ResourceTable';
import { KubeCRD } from '@kinvolk/headlamp-plugin/lib/k8s/crd';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import { EIP_ACCESS_POINT_LABEL } from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { CRIListProvider } from '../common/ResourceProvider';

export function eipPointDisplayCols(t: any) {
  const cols: ResourceTableColumn<KubeObject<KubeCRD>>[] = [];
  const tupleList = [
    ['resID', '.metadata.name', 'string', ''],
    ['eipVlan', '.metadata.labels.[cloud.info.eip.vlan]', 'string', ''],
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
  ];
  pushClos(tupleList, cols, t);
  return cols;
}

/*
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
*/

export function eipPointDisplayComponent(t: any) {
  console.log('eipPointDisplayComponent running...');
  const title = 'EIP Access Point';
  // return (
  //   <CustomResourceList
  //     crdName={'provider-networks.kubeovn.io'}
  //     clos={eipPointDisplayCols(t)}
  //     title={t('EIP Access Point')}
  //   />
  // );
  // crdName, children, labelSelector = ''
  return (
    <CRIListProvider crdName={'vlans.kubeovn.io'} labelSelector={EIP_ACCESS_POINT_LABEL}>
      {items => (
        <ResourceListView
          title={t(title)}
          headerProps={{
            noNamespaceFilter: true,
          }}
          data={items}
          columns={eipPointDisplayCols(t)}
          id="cloud-instances"
        />
      )}
    </CRIListProvider>
  );
}
