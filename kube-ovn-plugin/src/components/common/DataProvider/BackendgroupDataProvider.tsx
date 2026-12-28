import { BACKEND_GROUP_LABEL, VPC_RES_LABEL_KEY } from '../../../constants';
import { getJsonPathValue, getJsonPathValueStr } from '../../../utils/jsonUtil';
import { DataExtractor3, ServiceListProvider } from '../../common/ResourceProvider';

export function getBackendGroupDataProvider(vpcName = '') {
  let bgLabel = BACKEND_GROUP_LABEL;
  if (vpcName && vpcName !== '') {
    bgLabel += ',' + VPC_RES_LABEL_KEY + '=' + vpcName;
  }

  const BackendGroupDataProvider: React.FC<{
    setResRecord: (data: Record<string, any>) => void;
    children?: React.ReactNode;
  }> = ({ setResRecord, children }) => {
    return (
      <ServiceListProvider namespace="default" labelSelector={bgLabel}>
        {services => (
          <DataExtractor3
            items={services || []}
            setResRecord={setResRecord}
            recordKey="backendGroups"
            getKeyValue={item => [
              item.metadata.name,
              getJsonPathValueStr(item, '.metadata.annotations.cloudResName'),
            ]}
          >
            <DataExtractor3
              items={services || []}
              setResRecord={setResRecord}
              recordKey={(item: any) => item.metadata.name}
              spreadToRoot
              getKeyValue={item => {
                const ports = getJsonPathValue(item, '.spec.ports');
                if (Array.isArray(ports) && ports.length > 0 && Array.isArray(ports[0])) {
                  const portList = ports[0];
                  const mapped = portList.map(
                    port => [port.port, port.protocol + '-' + port.port] as [string, any]
                  );
                  return mapped.length > 0 ? mapped : null;
                }
                return null;
              }}
            >
              {children}
            </DataExtractor3>
          </DataExtractor3>
        )}
      </ServiceListProvider>
    );
  };
  return BackendGroupDataProvider;
}
