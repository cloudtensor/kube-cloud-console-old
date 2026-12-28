// import { KubeObject, KubeObjectClass } from '../../../lib/k8s/KubeObject';
import { BackLinkProps, SectionBox } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
// import SectionBox from '../SectionBox';
import SectionFilterHeader, {
  SectionFilterHeaderProps,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/SectionFilterHeader';
import { KubeObject, KubeObjectClass } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import { PropsWithChildren, ReactElement, ReactNode } from 'react';
import ResourceTable, { ResourceTableProps } from './ResourceTable';

export interface ResourceListViewProps<Item extends KubeObject>
  extends PropsWithChildren<Omit<ResourceTableProps<Item>, 'data'>> {
  title: ReactNode;
  //** The location to go back to. If provided as an empty string, the browser's history will be used. If not provided (default)), then no back button is used. */
  backLink?: BackLinkProps['to'] | boolean;
  headerProps?: Omit<SectionFilterHeaderProps, 'title'>;
  data: Item[] | null;
  enableRowActions?: boolean;
  enableRowSelection?: boolean;
  noRowDefaultActions?: boolean;
  deleteMultipleButtonProps?: any;
}

export interface ResourceListViewWithResourceClassProps<ItemClass extends KubeObjectClass>
  extends PropsWithChildren<Omit<ResourceTableProps<InstanceType<ItemClass>>, 'data'>> {
  title: ReactNode;
  //** The location to go back to. If provided as an empty string, the browser's history will be used. If not provided (default)), then no back button is used. */
  backLink?: BackLinkProps['to'] | boolean;
  headerProps?: Omit<SectionFilterHeaderProps, 'title'>;
  resourceClass: ItemClass;
}

export default function ResourceListView<Item extends KubeObject<any>>(
  props: ResourceListViewProps<Item>
): ReactElement;
export default function ResourceListView(props: ResourceListViewProps<any>) {
  const {
    title,
    children,
    backLink,
    headerProps,
    enableRowActions = true,
    enableRowSelection = true,
    noRowDefaultActions = false,
    deleteMultipleButtonProps,
    actions,
    ...tableProps
  } = props;
  // const withNamespaceFilter = 'resourceClass' in props && props.resourceClass?.isNamespaced;
  console.log('ResourceListView : ');
  return (
    <SectionBox
      backLink={backLink}
      title={
        typeof title === 'string' ? (
          <SectionFilterHeader
            title={title}
            noNamespaceFilter
            titleSideActions={headerProps?.titleSideActions || []}
            {...headerProps}
          />
        ) : (
          title
        )
      }
    >
      <ResourceTable
        enableRowActions={enableRowActions}
        enableRowSelection={enableRowSelection}
        noRowDefaultActions={noRowDefaultActions}
        deleteMultipleButtonProps={deleteMultipleButtonProps}
        actions={actions}
        {...tableProps}
      />
      {children}
    </SectionBox>
  );
}
