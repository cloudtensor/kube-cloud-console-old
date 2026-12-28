import Link from '@kinvolk/headlamp-plugin/lib/CommonComponents/Link';
import { Link as LocalLink } from '../components/common/Link/Link';
import { getJsonPathValue, getJsonPathValueStr } from './jsonUtil';

function getLinkParams(linkStr: string, resource: any, resName: string) {
  let params = {};
  let routeName = 'customresource';

  let namespaceValue = resource.metadata.namespace || 'default';
  // if ('kubeovn.io' in linkStr)
  if (linkStr.includes('kubeovn.io')) {
    namespaceValue = '-';
  }

  params = { crd: linkStr, namespace: namespaceValue, crName: resName };

  if (linkStr === 'pod') {
    routeName = 'Pod';
    params = { namespace: namespaceValue, name: resName };
  }

  // /configmaps/:namespace/:name
  if (linkStr === 'ConfigMap') {
    routeName = 'ConfigMap';
    params = { namespace: namespaceValue, name: resName };
  }

  // cloud:/cloud/networking/routeTable/:name
  if (linkStr.startsWith('cloud:')) {
    // 去除 cloud:
    routeName = linkStr.substring(6);
    params = {};
    if (routeName.includes(':name')) {
      params['name'] = resName;
      // routeName 中移除 :name
      routeName = routeName.replace(':name', '');
    }
    if (routeName.includes(':namespace')) {
      params['namespace'] = namespaceValue;
      routeName = routeName.replace(':namespace', '');
    }
  }

  return { routeName, params };
}

// export function pushClos(tupleList: string[][], cols: ResourceTableColumn<KubeObject<KubeCRD>>[], t: any) {
export function pushClos(tupleList: any[][], cols: any[], t: any) {
  // for (const [label, jsonPath, type, linkStr] of tupleList) {
  for (const cloItem of tupleList) {
    // 获取 item 前四个参数
    const [label, jsonPath, type, linkStr] = cloItem;
    // 如果有第五个参数，则使用第五个参数作为 linkStr
    const valuePrefix = cloItem.length > 4 ? cloItem[4] : '';
    const getLinkValueN = v => (valuePrefix ? valuePrefix + v : v);

    const linkParams = cloItem.length > 5 ? cloItem[5] : {};

    cols.push({
      label: t(label),
      getValue: resource => {
        let value = getJsonPathValueStr(resource, jsonPath);
        if (valuePrefix) {
          value = valuePrefix + value;
        }
        // console.log('label value valuePrefix: ', label, value, valuePrefix);
        return value;
      },
      render: resource => {
        const value = getJsonPathValueStr(resource, jsonPath);
        if (!linkStr) {
          return <>{value}</>;
        }
        if (!value) {
          return <>{value}</>;
        }
        if (type === 'stringList') {
          const items = value.split(',');
          return items.map((item, index) => {
            const { routeName, params } = getLinkParams(linkStr, resource, item);
            return (
              <Link
                key={index}
                // path: '/customresources/:crd/:namespace/:crName',
                routeName={routeName}
                params={params}
                activeCluster={resource.cluster}
                tooltip
                style={{ display: 'block' }}
              >
                {getLinkValueN(item)}
              </Link>
            );
          });
        } else if (type === 'list') {
          const listItems = getJsonPathValue(resource, jsonPath);
          // return <>{listType} {listItems}</>;
          if (!listItems) {
            return <>{value} listItems</>;
          }
          if (!Array.isArray(listItems)) {
            return <>{value} isArray</>;
          }
          const listItemsFlat = listItems.flat(Infinity);
          return (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {listItemsFlat.map((item, index) => {
                const { routeName, params } = getLinkParams(linkStr, resource, item);
                return (
                  <Link
                    key={index}
                    // path: '/customresources/:crd/:namespace/:crName',
                    routeName={routeName}
                    params={params}
                    activeCluster={resource.cluster}
                    tooltip
                    style={{ display: 'block', marginBottom: '8px' }}
                  >
                    {getLinkValueN(item)}
                  </Link>
                );
              })}
            </div>
          );
        } else if (type === 'string') {
          const { routeName, params } = getLinkParams(linkStr, resource, value);
          return (
            <Link
              // path: '/customresources/:crd/:namespace/:crName',
              routeName={routeName}
              params={params}
              activeCluster={resource.cluster}
              tooltip
              style={{ display: 'block' }}
            >
              {getLinkValueN(value)}
            </Link>
          );
        } else if (type === 'local-link') {
          let detailComponentProps = null;
          if (linkParams && linkParams?.getComponentProps) {
            detailComponentProps = linkParams.getComponentProps(resource);
          }
          return (
            // LocalLink 使用 params 参数， 但 params 可能是 {}
            <LocalLink
              kubeObject={resource}
              detailComponent={linkStr}
              detailComponentProps={detailComponentProps}
              {...linkParams}
            >
              {getLinkValueN(value)}
            </LocalLink>
          );
        } else if (type === 'function') {
          return linkStr(resource);
        }
      },
    });
  }
}
