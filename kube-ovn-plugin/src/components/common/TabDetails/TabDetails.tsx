import { NameValueTable, NameValueTableRow } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import Empty from '@kinvolk/headlamp-plugin/lib/CommonComponents/EmptyContent';
import Loader from '@kinvolk/headlamp-plugin/lib/CommonComponents/Loader';
import { CopyButton, PageGrid } from '@kinvolk/headlamp-plugin/lib/CommonComponents/Resource';
import CRD, { KubeCRD } from '@kinvolk/headlamp-plugin/lib/k8s/crd';
import { KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import React, { useEffect, useMemo, useState } from 'react';

export type TabPosition = 'top' | 'left';

export type TabAreaActionsPosition = 'top' | 'bottom';

export interface TabContentProps {
  resource?: KubeObjectInterface | null;
  [key: string]: any;
}

export interface ResourceLoaderConfig {
  crd: string;
  name: string;
  namespace?: string;
  cluster?: string;
}

export interface TabItem {
  id: string;
  label: string | ((resource: KubeObjectInterface) => string);
  icon?: React.ReactNode | ((resource: KubeObjectInterface) => React.ReactNode);
  badge?: number | ((resource: KubeObjectInterface) => number);
  disabled?: boolean;
  content?: React.ReactNode | ((resource: KubeObjectInterface) => React.ReactNode);
  contentRenderer?: React.ComponentType<TabContentProps>;
  contentProps?: Omit<TabContentProps, 'resource'>;
}

export interface HeaderConfig {
  show?: boolean;
  title?: string | ((resource: KubeObjectInterface) => string);
  extraInfo?: NameValueTableRow[] | ((resource: KubeObjectInterface) => NameValueTableRow[]);
  actions?: React.ReactNode[] | ((resource: KubeObjectInterface) => React.ReactNode[]);
  customRenderer?: React.ComponentType<HeaderRendererProps>;
  customProps?: Record<string, any>;
}

export interface HeaderRendererProps {
  title?: string;
  extraInfo?: NameValueTableRow[];
  actions?: React.ReactNode[];
  resource?: KubeObjectInterface | null;
  [key: string]: any;
}

export interface TabAreaActionsConfig {
  show?: boolean;
  position?: TabAreaActionsPosition;
  actions?: React.ReactNode[] | ((resource: KubeObjectInterface) => React.ReactNode[]);
}

export interface TabDetailsProps {
  position?: TabPosition;
  header?: HeaderConfig;
  tabAreaActions?: TabAreaActionsConfig;
  tabs: TabItem[];
  defaultTab?: string;
  resourceLoader?: ResourceLoaderConfig;
  resource?: KubeObjectInterface | null;
  sharedProps?: Omit<TabContentProps, 'resource'>;
  onTabChange?: (newTabId: string, currentTabId: string) => boolean | Promise<boolean>;
}

function DefaultHeaderRenderer({ title, extraInfo, actions, resource }: HeaderRendererProps) {
  return (
    <Paper variant="outlined" sx={{ mb: 2 }}>
      <Box sx={{ p: 2 }}>
        {title && (
          <Box sx={{ display: 'flex', alignItems: 'center', mb: extraInfo ? 2 : 0 }}>
            <Typography variant="h6" sx={{ flexGrow: 1 }}>
              {title}
            </Typography>
            {resource && <CopyButton text={resource.metadata?.name || ''} />}
          </Box>
        )}
        {extraInfo && extraInfo.length > 0 && <NameValueTable rows={extraInfo} />}
        {actions && actions.length > 0 && (
          <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>{actions}</Box>
        )}
      </Box>
    </Paper>
  );
}

function TabBadge({ count }: { count: number }) {
  if (count <= 0) return null;

  return (
    <Box
      component="span"
      sx={{
        ml: 1,
        px: 1,
        py: 0.25,
        borderRadius: 10,
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        fontSize: '0.75rem',
        minWidth: 20,
        textAlign: 'center',
      }}
    >
      {count > 99 ? '99+' : count}
    </Box>
  );
}

function TabContent({
  tab,
  resource,
  sharedProps,
}: {
  tab: TabItem;
  resource?: KubeObjectInterface | null;
  sharedProps?: Omit<TabContentProps, 'resource'>;
}) {
  if (tab.disabled) {
    return (
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography color="textSecondary">此 Tab 已禁用</Typography>
      </Paper>
    );
  }

  if (tab.contentRenderer) {
    const ContentComponent = tab.contentRenderer;
    return <ContentComponent resource={resource} {...sharedProps} {...tab.contentProps} />;
  }

  if (tab.content !== undefined) {
    if (typeof tab.content === 'function') {
      return <>{tab.content(resource!)}</>;
    }
    return <>{tab.content}</>;
  }

  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Typography color="textSecondary">无内容</Typography>
    </Paper>
  );
}

function ResourceLoader({
  config,
  children,
}: {
  config: ResourceLoaderConfig;
  children: (resource: KubeObjectInterface | null, error: Error | null) => React.ReactNode;
}) {
  const [crd, crdError] = CRD.useGet(config.crd, undefined, { cluster: config.cluster });

  const namespace = config.namespace === '-' ? undefined : config.namespace;

  if (!crd) {
    if (crdError) {
      return (
        <Empty color="error">
          加载 CRD 失败: {config.crd} - {crdError.message}
        </Empty>
      );
    }
    return <Loader title="加载 CRD 信息..." />;
  }

  return (
    <ResourceLoaderWithCrd crd={crd} config={config} namespace={namespace} children={children} />
  );
}

function ResourceLoaderWithCrd({
  crd,
  config,
  namespace,
  children,
}: {
  crd: KubeCRD;
  config: ResourceLoaderConfig;
  namespace?: string;
  children: (resource: KubeObjectInterface | null, error: Error | null) => React.ReactNode;
}) {
  const CRClass = useMemo(() => crd.makeCRClass(), [crd]);
  const [item, error] = CRClass.useGet(config.name, namespace, { cluster: config.cluster });

  if (!item) {
    if (error) {
      return (
        <Empty color="error">
          加载资源失败: {config.name} - {error.message}
        </Empty>
      );
    }
    return <Loader title="加载资源信息..." />;
  }

  return <>{children(item, null)}</>;
}

function TabDetailsInner(props: TabDetailsProps & { resource: KubeObjectInterface | null }) {
  const { position = 'top', header, tabAreaActions, tabs, defaultTab, resource, sharedProps, onTabChange } =
    props;

  const [activeTabId, setActiveTabId] = useState<string>(() => {
    if (defaultTab) {
      const tabExists = tabs.find(tab => tab.id === defaultTab);
      if (tabExists) return defaultTab;
    }
    const firstEnabledTab = tabs.find(tab => !tab.disabled);
    return firstEnabledTab?.id || tabs[0]?.id || '';
  });

  useEffect(() => {
    const tabExists = tabs.find(tab => tab.id === activeTabId);
    if (!tabExists && tabs.length > 0) {
      const firstEnabledTab = tabs.find(tab => !tab.disabled);
      setActiveTabId(firstEnabledTab?.id || tabs[0]?.id || '');
    }
  }, [tabs, activeTabId]);

  const activeTab = tabs.find(tab => tab.id === activeTabId);

  const handleTabChange = async (_: React.SyntheticEvent, newValue: string) => {
    if (onTabChange) {
      const canChange = await onTabChange(newValue, activeTabId);
      if (!canChange) {
        return;
      }
    }
    setActiveTabId(newValue);
  };

  const showHeader = header?.show !== false && header !== undefined;

  const renderHeader = () => {
    if (!showHeader || !header) return null;

    const title = typeof header.title === 'function' ? header.title(resource!) : header.title;
    const extraInfo =
      typeof header.extraInfo === 'function' ? header.extraInfo(resource!) : header.extraInfo;
    const actions =
      typeof header.actions === 'function' ? header.actions(resource!) : header.actions;

    if (header.customRenderer) {
      const CustomHeader = header.customRenderer;
      return (
        <CustomHeader
          title={title}
          extraInfo={extraInfo}
          actions={actions}
          resource={resource}
          {...header.customProps}
        />
      );
    }

    return (
      <DefaultHeaderRenderer
        title={title}
        extraInfo={extraInfo}
        actions={actions}
        resource={resource}
      />
    );
  };

  const showTabAreaActions = tabAreaActions?.show !== false && tabAreaActions !== undefined;
  const tabAreaActionsPosition = tabAreaActions?.position || 'top';

  const renderTabAreaActions = () => {
    if (!showTabAreaActions || !tabAreaActions?.actions) return null;

    const actions =
      typeof tabAreaActions.actions === 'function'
        ? tabAreaActions.actions(resource!)
        : tabAreaActions.actions;

    if (!actions || actions.length === 0) return null;

    return (
      <Box
        sx={{
          p: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
        }}
      >
        {actions.map((action, index) => (
          <React.Fragment key={index}>{action}</React.Fragment>
        ))}
      </Box>
    );
  };

  const renderTabs = () => {
    const tabElements = tabs.map(tab => {
      const label = typeof tab.label === 'function' ? tab.label(resource!) : tab.label;
      const icon = typeof tab.icon === 'function' ? tab.icon(resource!) : tab.icon;
      const badgeCount = typeof tab.badge === 'function' ? tab.badge(resource!) : tab.badge;

      return (
        <Tab
          key={tab.id}
          value={tab.id}
          disabled={tab.disabled}
          label={
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              {icon}
              <span>{label}</span>
              {badgeCount !== undefined && <TabBadge count={badgeCount} />}
            </Box>
          }
        />
      );
    });

    if (position === 'left') {
      const tabAreaActionsElement = renderTabAreaActions();
      const showTopActions = showTabAreaActions && tabAreaActionsPosition === 'top';
      const showBottomActions = showTabAreaActions && tabAreaActionsPosition === 'bottom';

      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 150 }}>
          {showTopActions && tabAreaActionsElement}
          {showTopActions && <Divider />}
          <Tabs
            orientation="vertical"
            value={activeTabId}
            onChange={handleTabChange}
            sx={{
              borderRight: 1,
              borderColor: 'divider',
              flex: 1,
              '& .MuiTabs-indicator': {
                left: 0,
                right: 'auto',
              },
            }}
          >
            {tabElements}
          </Tabs>
          {showBottomActions && <Divider />}
          {showBottomActions && tabAreaActionsElement}
        </Box>
      );
    }

    return (
      <Tabs value={activeTabId} onChange={handleTabChange}>
        {tabElements}
      </Tabs>
    );
  };

  const renderContent = () => {
    if (!activeTab) return null;

    return (
      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          ...(position === 'left' && { pl: 2 }),
        }}
      >
        <TabContent tab={activeTab} resource={resource} sharedProps={sharedProps} />
      </Box>
    );
  };

  if (position === 'left') {
    return (
      <PageGrid>
        {renderHeader()}
        <Box sx={{ display: 'flex', minHeight: 400 }}>
          {renderTabs()}
          {renderContent()}
        </Box>
      </PageGrid>
    );
  }

  return (
    <PageGrid>
      {renderHeader()}
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>{renderTabs()}</Box>
      {renderContent()}
    </PageGrid>
  );
}

export function TabDetails(props: TabDetailsProps) {
  const { resourceLoader, resource: externalResource, ...rest } = props;

  if (resourceLoader) {
    return (
      <ResourceLoader config={resourceLoader}>
        {(loadedResource, error) => {
          if (error || !loadedResource) {
            return null;
          }
          return <TabDetailsInner {...rest} resource={loadedResource} />;
        }}
      </ResourceLoader>
    );
  }

  if (externalResource) {
    return <TabDetailsInner {...rest} resource={externalResource} />;
  }

  return <Empty color="error">TabDetails 需要提供 resourceLoader 或 resource 属性</Empty>;
}
