export * from './VPCDataProvider';
export * from './SubnetDataProvider';
export * from './BackendgroupDataProvider';

export const doNothingDataProvider: React.FC<{
  setResRecord: (data: Record<string, any>) => void;
  children?: React.ReactNode;
}> = ({ children }) => {
  return <>{children}</>;
};
