import { SUBANET_VPC_LABEL_KEY } from '../../../constants';
import { getJsonPathValueStr } from '../../../utils/jsonUtil';
import { CRIListProvider, DataExtractor } from '../../common/ResourceProvider';

export function getSubnetDataProvider(vpcName = '') {
  // VPC Data Provider
  const SubnetDataProvider: React.FC<{
    setResRecord: (data: Record<string, any>) => void;
    dependValue?: string;
    children?: React.ReactNode;
  }> = ({ setResRecord, dependValue, children }) => {
    const labelSelector =
      SUBANET_VPC_LABEL_KEY + '=' + (vpcName && vpcName !== '' ? vpcName : dependValue);
    console.log('Gateway SubnetDataProvider : ', vpcName, dependValue, labelSelector);
    return (
      <CRIListProvider crdName="subnets.kubeovn.io" labelSelector={labelSelector} noLoader>
        {subnets => (
          <DataExtractor
            items={subnets || []}
            setResRecord={setResRecord}
            recordKey={dependValue}
            getKeyValue={item => [
              item.metadata.name,
              getJsonPathValueStr(item, '.metadata.annotations.cloudResName') +
                ' | ' +
                getJsonPathValueStr(item, '.spec.cidrBlock'),
            ]}
          >
            {children}
          </DataExtractor>
        )}
      </CRIListProvider>
    );
  };
  return SubnetDataProvider;
}
