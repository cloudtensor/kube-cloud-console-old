import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { Activity, Router } from '@kinvolk/headlamp-plugin/lib';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import { getCluster } from '@kinvolk/headlamp-plugin/lib/Utils';
import MuiLink from '@mui/material/Link';
import React from 'react';
import { Link as RouterLink } from 'react-router-dom';

export interface LinkBaseProps {
  /** The tooltip to display on hover. If true, the tooltip will be the link's text. */
  tooltip?: string | boolean;
  location?: 'full' | 'split-left' | 'split-right' | 'split-top' | 'split-bottom' | 'window';
  activityID?: string | ((item: any) => string);
  activityTitle?: string | ((item: any, t: any) => string);
}

export interface LinkProps extends LinkBaseProps {
  /** A key in the default routes object (given by router.tsx's getDefaultRoutes). */
  routeName: string;
  /** An object with corresponding params for the pattern to use. */
  params?: Router.RouteURLProps;
  /** A string representation of query parameters. */
  search?: string;
  /** Cluster name of the resource. Set this parameter to not override selected clusters param */
  activeCluster?: string;
  /** State to persist to the location. */
  state?: {
    [prop: string]: any;
  };
}

export interface DetailComponentProps {
  name: string;
  namespace?: string;
  cluster?: string;
  resource?: any;
  detailComponentProps?: any;
}

export interface LinkObjectProps extends LinkBaseProps {
  kubeObject?: KubeObject | null;
  /** Custom detail component to render in Activity. If not specified, uses default component. */
  detailComponent?: React.ComponentType<DetailComponentProps>;
  [prop: string]: any;
}

function KubeObjectLink(props: {
  kubeObject: KubeObject;
  /** if onClick callback is provided navigation is disabled */
  onClick?: () => void;
  [prop: string]: any;
}) {
  const { kubeObject, onClick, ...otherProps } = props;

  // const client = useQueryClient();
  // const { namespace, name } = kubeObject.metadata;
  // const { endpoint } = useEndpoints(kubeObject._class().apiEndpoint.apiInfo, kubeObject.cluster);

  return (
    <MuiLink
      onClick={e => {
        // const key = kubeObjectQueryKey({
        //  cluster: kubeObject.cluster,
        //  endpoint,
        //  namespace,
        //  name,
        // });
        // // prepopulate the query cache with existing object
        // client.setQueryData(key, kubeObject);
        // // and invalidate it (mark as stale)
        // // so that the latest version will be downloaded in the background
        // client.invalidateQueries({ queryKey: key });

        if (onClick) {
          e.preventDefault();
          onClick();
        }
      }}
      component={RouterLink}
      to={kubeObject.getDetailsLink()}
      {...otherProps}
    >
      {props.children || kubeObject!.getName()}
    </MuiLink>
  );
}

function PureLink(
  props: React.PropsWithChildren<LinkProps | LinkObjectProps> & {
    /** if onClick callback is provided navigation is disabled */
    onClick?: () => void;
  }
) {
  if ((props as LinkObjectProps).kubeObject) {
    const { kubeObject, ...otherProps } = props as LinkObjectProps;
    return <KubeObjectLink kubeObject={kubeObject!} {...otherProps} />;
  }
  const {
    routeName,
    params = {},
    search,
    state,
    // eslint-disable-next-line no-unused-vars -- make sure not to pass it to the link
    kubeObject,
    ...otherProps
  } = props as LinkObjectProps;

  return (
    <MuiLink
      component={RouterLink}
      to={{
        pathname: Router.createRouteURL(routeName, params),
        search,
        state,
      }}
      {...otherProps}
      onClick={e => {
        if (otherProps.onClick) {
          e.preventDefault();
          otherProps.onClick();
        }
      }}
    >
      {props.children}
    </MuiLink>
  );
}

export function Link(props: React.PropsWithChildren<LinkProps | LinkObjectProps>) {
  const { tooltip, location, activityID, activityTitle, detailComponentProps, ...propsRest } =
    props as LinkObjectProps;

  const kind = 'kubeObject' in props ? props.kubeObject?._class().kind : props?.routeName;
  const resObj = 'kubeObject' in props ? props.kubeObject : null;
  const detailComponent = 'detailComponent' in props ? props.detailComponent : null;
  const cluster =
    'kubeObject' in props && props.kubeObject?.cluster
      ? props.kubeObject?.cluster
      : props.activeCluster ?? getCluster() ?? '';
  const { t } = useTranslation('kube-ovn-plugin');

  const openDrawer = () => {
    // Object information can be provided throught kubeObject or route parameters
    const name = 'kubeObject' in props ? props.kubeObject?.getName() : props.params?.name;
    const namespace =
      'kubeObject' in props ? props.kubeObject?.getNamespace() : props.params?.namespace;

    const selectedResource =
      kind === 'customresource'
        ? {
            // Custom resource links don't follow the same convention
            // so we need to create a different object
            kind,
            metadata: {
              name: props.params?.crName,
              namespace,
            },
            cluster,
            customResourceDefinition: props.params?.crd,
          }
        : { kind, metadata: { name, namespace }, cluster };

    // Activity 位置选项: 'full' | 'split-left' | 'split-right' | 'split-top' | 'split-bottom' | 'window'
    const activity_id =
      typeof activityID === 'function'
        ? activityID(resObj || selectedResource)
        : activityID ||
          'details' +
            selectedResource.kind +
            ' ' +
            selectedResource.metadata.name +
            selectedResource.cluster;
    const activity_title =
      typeof activityTitle === 'function'
        ? activityTitle(resObj || selectedResource, t)
        : activityTitle || selectedResource.kind + ' ' + selectedResource.metadata.name;

    const detailProps = detailComponentProps || {
      name: selectedResource.metadata.name,
      namespace: selectedResource.metadata.namespace,
      cluster: selectedResource.cluster,
      resource: resObj,
    };
    Activity.launch({
      id: activity_id,
      title: activity_title,
      hideTitleInHeader: true,
      location: location || 'split-right',
      cluster: selectedResource.cluster,
      temporary: true,
      content: detailComponent ? (
        React.createElement(detailComponent, detailProps)
      ) : (
        <>缺失 detailComponent 组件</>
      ),
    });
    // <KubeObjectDetails
    //   resource={{
    //     kind: selectedResource.kind,
    //     metadata: {
    //       name: selectedResource.metadata.name,
    //       namespace: selectedResource.metadata.namespace,
    //     },
    //     cluster: selectedResource.cluster,
    //   }}
    //   customResourceDefinition={selectedResource.customResourceDefinition}
    // />
    // <>这是个测试</>
    // icon: <KubeIcon kind={selectedResource.kind} width="100%" height="100%" />,
  };

  const link = <PureLink {...propsRest} onClick={openDrawer} />;

  if (tooltip) {
    let tooltipText = '';
    if (typeof tooltip === 'string') {
      tooltipText = tooltip;
    } else if ((props as LinkObjectProps).kubeObject) {
      tooltipText = (props as LinkObjectProps).getName();
    } else if (typeof props.children === 'string') {
      tooltipText = props.children;
    }

    // if (!!tooltipText) {
    //   return { link };
    // }
    return link;
  }

  return link;
}
