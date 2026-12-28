import { Activity } from '@kinvolk/headlamp-plugin/lib';

export function ActivityLaunch({ id, title, cluster, chaildren }) {
  // Activity 位置选项: 'full' | 'split-left' | 'split-right' | 'split-top' | 'split-bottom' | 'window'
  return Activity.launch({
    id: id,
    title: title,
    hideTitleInHeader: true,
    location: 'full',
    cluster: cluster,
    temporary: true,
    content: chaildren,
  });
}
