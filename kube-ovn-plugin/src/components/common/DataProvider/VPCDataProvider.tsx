import { VPC_LABEL } from '../../../constants';
import { getJsonPathValueStr } from '../../../utils/jsonUtil';
import { CRIListProvider, DataExtractor } from '../../common/ResourceProvider';

export function getVPCDataProvider() {
  // VPC Data Provider
  const VPCDataProvider: React.FC<{
    setResRecord: (data: Record<string, any>) => void;
    dependValue?: string;
    children?: React.ReactNode;
  }> = ({ setResRecord, children }) => {
    return (
      <CRIListProvider crdName="vpcs.kubeovn.io" labelSelector={VPC_LABEL} noLoader>
        {vpcs => {
          return (
            <DataExtractor
              items={vpcs || []}
              setResRecord={setResRecord}
              recordKey="vpcs"
              getKeyValue={item => [
                item.metadata.name,
                getJsonPathValueStr(item, '.metadata.annotations.cloudResName') +
                  ' | ' +
                  getJsonPathValueStr(item, '.metadata.annotations.cloudVpcNetworkCidrs'),
              ]}
            >
              {children}
            </DataExtractor>
          );
        }}
      </CRIListProvider>
    );
  };
  return VPCDataProvider;
}
