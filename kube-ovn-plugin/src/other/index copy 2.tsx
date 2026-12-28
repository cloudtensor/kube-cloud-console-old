/*
 * Copyright 2025 The Kubernetes Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import {
  registerAppBarAction,
  registerRoute,
  registerSidebarEntry,
  useTranslation,
} from '@kinvolk/headlamp-plugin/lib';
import { SectionBox } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import Typography from '@mui/material/Typography';
import React, { useEffect, useState } from 'react';

// Below are some imports you may want to use.
//   See README.md for links to plugin development documentation.
// import { Headlamp, K8s, useTranslation } from '@kinvolk/headlamp-plugin/lib';
// import { SectionBox } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
// import { K8s } from '@kinvolk/headlamp-plugin/lib/K8s';
// import { Typography } from '@mui/material';

// registerAppBarAction(<span>Hello</span>);

// Example of using i18n (internationalization):
// function MyComponent() {
//   const { t } = useTranslation();
//   return <div>{t('translation_key')}</div>;
// }

/*
  "Cloud": "云",
  "Storage": "存储",
  "Shared Storage": "共享存储",
  "Backup": "备份",
  "Disks": "硬盘",
  "Networking": "网络",
  "VPC Network": "VPC网络",
  "Load Balancer": "负载均衡器",
  "Private Network": "私有网络",
  "Route Table": "路由表",
  "Public IPs": "公网IP",
  "NAT Gateway": "NAT网关",
  "Edge Router": "边界路由器",
  "Intranet DNS Aliases": "内网域名别名",
  "Network Traffic Mirroring": "网络流量镜像",
  "Compute": "计算",
  "Cloud Servers": "云服务器",
  "Images": "镜像",
  "SSH Keys": "SSH密钥",
  "Devices": "设备",
  "Network Interfaces": "网卡",
  "Access Control": "访问控制",
  "Security Groups": "安全组",
  "Network Access Control": "网络访问控制"
*/
// function MyComponent() {
const MyComponent = () => {
  // const { t, i18n } = useTranslation('kube-ovn-plugin');
  // 打印出 t 中所有的值
  // console.log("test 001");
  // console.log(Object.keys(t).map(key => t[key]));
  const { t, ready } = useTranslation('kube-ovn-plugin');
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (ready && !initialized) {
      try {
        registerSidebarEntry({
          parent: null,
          name: 'cloud',
          label: t('Cloud'),
          url: '/cloud',
          icon: 'mdi:comment-quote',
        });

        registerRoute({
          path: '/cloud',
          sidebar: 'cloud',
          name: 'cloud',
          exact: true,
          component: () => (
            <SectionBox title={t('Cloud')} textAlign="center" paddingTop={2}>
              <Typography>{t('This is cloud')}</Typography>
            </SectionBox>
          ),
        });
        setInitialized(true);
      } catch (error) {
        console.error('Error registering sidebar entry:', error);
      }
    }
  }, [ready, initialized, t]);

  if (!ready) {
    return null; // 等待翻译资源加载
  }

  return null;
};

registerAppBarAction(<MyComponent />);

// registerAppBarAction((props: RegisterAppBarActionProps) => {
//   return <MyComponent {...props} />;
// });
