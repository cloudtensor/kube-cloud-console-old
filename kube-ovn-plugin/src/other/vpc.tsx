import Empty from '@kinvolk/headlamp-plugin/lib/CommonComponents/EmptyContent';
import Loader from '@kinvolk/headlamp-plugin/lib/CommonComponents/Loader';
import CRD from '@kinvolk/headlamp-plugin/lib/k8s/crd';
import React from 'react';

export default function VPCList() {
  // const { t } = useTranslation();
  // const { crd: crdName } = useParams<{ crd: string }>();
  const crdName: string = 'vpcs.kubeovn.io';
  const [crd, error] = CRD.useGet(crdName);

  if (!crd && !error) {
    return <Loader title={'translation|Loading custom resource definition'} />;
  }

  if (!!error) {
    return <Empty color="error">'translation|Error getting custom resource definition'</Empty>;
  }

  // return <CustomResourceListTable crd={crd!} />;
}
