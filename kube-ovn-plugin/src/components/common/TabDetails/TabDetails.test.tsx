import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';
import { TabContentProps, TabDetails, TabItem } from './TabDetails';

describe('TabDetails 组件测试', () => {
  const basicTabs: TabItem[] = [
    { id: 'tab1', label: 'Tab 1', content: <div>Tab 1 内容</div> },
    { id: 'tab2', label: 'Tab 2', content: <div>Tab 2 内容</div> },
    { id: 'tab3', label: 'Tab 3', content: <div>Tab 3 内容</div> },
  ];

  describe('基础功能', () => {
    it('应正确渲染 Tab 标题', () => {
      render(<TabDetails tabs={basicTabs} />);
      expect(screen.getByRole('tab', { name: /Tab 1/i })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: /Tab 2/i })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: /Tab 3/i })).toBeInTheDocument();
    });

    it('应默认显示第一个 Tab 的内容', () => {
      render(<TabDetails tabs={basicTabs} />);
      expect(screen.getByText('Tab 1 内容')).toBeInTheDocument();
    });

    it('点击 Tab 应切换内容', () => {
      render(<TabDetails tabs={basicTabs} />);

      fireEvent.click(screen.getByRole('tab', { name: /Tab 2/i }));
      expect(screen.getByText('Tab 2 内容')).toBeInTheDocument();
      expect(screen.queryByText('Tab 1 内容')).not.toBeInTheDocument();
    });

    it('应支持 defaultTab 属性', () => {
      render(<TabDetails tabs={basicTabs} defaultTab="tab2" />);
      expect(screen.getByText('Tab 2 内容')).toBeInTheDocument();
    });
  });

  describe('position 属性', () => {
    it('position="top" 应正确渲染', () => {
      const { container } = render(<TabDetails tabs={basicTabs} position="top" />);
      const tabs = container.querySelector('.MuiTabs-root');
      expect(tabs).not.toHaveClass('MuiTabs-vertical');
    });

    it('position="left" 应正确渲染垂直 Tab', () => {
      const { container } = render(<TabDetails tabs={basicTabs} position="left" />);
      const tabs = container.querySelector('.MuiTabs-root');
      expect(tabs).toHaveClass('MuiTabs-vertical');
    });
  });

  describe('Header 功能', () => {
    it('应正确渲染 Header 标题', () => {
      render(<TabDetails tabs={basicTabs} header={{ title: '测试标题' }} />);
      expect(screen.getByText('测试标题')).toBeInTheDocument();
    });

    it('header.show=false 应隐藏 Header', () => {
      render(<TabDetails tabs={basicTabs} header={{ show: false, title: '测试标题' }} />);
      expect(screen.queryByText('测试标题')).not.toBeInTheDocument();
    });

    it('应正确渲染自定义 Header', () => {
      const CustomHeader = ({
        title,
        customMessage,
      }: {
        title?: string;
        customMessage?: string;
      }) => (
        <div>
          <h1>自定义: {title}</h1>
          <p>{customMessage}</p>
        </div>
      );

      render(
        <TabDetails
          tabs={basicTabs}
          header={{
            title: '测试标题',
            customRenderer: CustomHeader,
            customProps: { customMessage: '自定义消息' },
          }}
        />
      );

      expect(screen.getByText('自定义: 测试标题')).toBeInTheDocument();
      expect(screen.getByText('自定义消息')).toBeInTheDocument();
    });
  });

  describe('Badge 功能', () => {
    it('应正确渲染静态 badge', () => {
      const tabsWithBadge: TabItem[] = [
        { id: 'tab1', label: 'Tab 1', badge: 5, content: <div>内容</div> },
      ];
      render(<TabDetails tabs={tabsWithBadge} />);
      expect(screen.getByText('5')).toBeInTheDocument();
    });

    it('应正确渲染函数 badge', () => {
      const tabsWithBadge: TabItem[] = [
        { id: 'tab1', label: 'Tab 1', badge: () => 10, content: <div>内容</div> },
      ];
      render(<TabDetails tabs={tabsWithBadge} />);
      expect(screen.getByText('10')).toBeInTheDocument();
    });

    it('badge 为 0 时不显示', () => {
      const tabsWithBadge: TabItem[] = [
        { id: 'tab1', label: 'Tab 1', badge: 0, content: <div>内容</div> },
      ];
      render(<TabDetails tabs={tabsWithBadge} />);
      expect(screen.queryByText('0')).not.toBeInTheDocument();
    });

    it('badge 超过 99 应显示 99+', () => {
      const tabsWithBadge: TabItem[] = [
        { id: 'tab1', label: 'Tab 1', badge: 100, content: <div>内容</div> },
      ];
      render(<TabDetails tabs={tabsWithBadge} />);
      expect(screen.getByText('99+')).toBeInTheDocument();
    });
  });

  describe('disabled 功能', () => {
    it('disabled Tab 应有 disabled 类', () => {
      const tabsWithDisabled: TabItem[] = [
        { id: 'tab1', label: 'Tab 1', content: <div>Tab 1 内容</div> },
        { id: 'tab2', label: 'Tab 2', disabled: true, content: <div>Tab 2 内容</div> },
      ];
      render(<TabDetails tabs={tabsWithDisabled} />);

      const disabledTab = screen.getByRole('tab', { name: /Tab 2/i });
      expect(disabledTab).toHaveClass('Mui-disabled');
    });

    it('第一个 Tab disabled 时应自动选择第一个启用的 Tab', () => {
      const tabsWithDisabled: TabItem[] = [
        { id: 'tab1', label: 'Tab 1', disabled: true, content: <div>Tab 1 内容</div> },
        { id: 'tab2', label: 'Tab 2', content: <div>Tab 2 内容</div> },
      ];
      render(<TabDetails tabs={tabsWithDisabled} />);
      expect(screen.getByText('Tab 2 内容')).toBeInTheDocument();
    });
  });

  describe('contentRenderer 功能', () => {
    it('应正确使用 contentRenderer 渲染内容', () => {
      const TestContent = ({ message }: TabContentProps) => <div>渲染器内容: {message}</div>;

      const tabs: TabItem[] = [
        {
          id: 'tab1',
          label: 'Tab 1',
          contentRenderer: TestContent,
          contentProps: { message: 'Hello World' },
        },
      ];

      render(<TabDetails tabs={tabs} />);
      expect(screen.getByText('渲染器内容: Hello World')).toBeInTheDocument();
    });

    it('contentRenderer 应接收 contentProps 中的所有参数', () => {
      const TestContent = ({ name, count, active }: TabContentProps) => (
        <div>
          <span>{name}</span>
          <span>{count}</span>
          <span>{active ? '是' : '否'}</span>
        </div>
      );

      const tabs: TabItem[] = [
        {
          id: 'tab1',
          label: 'Tab 1',
          contentRenderer: TestContent,
          contentProps: { name: '测试', count: 42, active: true },
        },
      ];

      render(<TabDetails tabs={tabs} />);
      expect(screen.getByText('测试')).toBeInTheDocument();
      expect(screen.getByText('42')).toBeInTheDocument();
      expect(screen.getByText('是')).toBeInTheDocument();
    });
  });

  describe('嵌套 TabDetails', () => {
    it('应支持嵌套 TabDetails', () => {
      const InnerTabs = () => (
        <TabDetails
          position="left"
          tabs={[
            { id: 'inner1', label: '内部 Tab 1', content: <div>内部内容 1</div> },
            { id: 'inner2', label: '内部 Tab 2', content: <div>内部内容 2</div> },
          ]}
        />
      );

      render(<TabDetails tabs={[{ id: 'outer', label: '外部 Tab', content: <InnerTabs /> }]} />);

      expect(screen.getByRole('tab', { name: /内部 Tab 1/i })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: /内部 Tab 2/i })).toBeInTheDocument();
      expect(screen.getByText('内部内容 1')).toBeInTheDocument();
    });

    it('嵌套 TabDetails 可以有不同的 position', () => {
      const InnerTabs = () => (
        <TabDetails
          position="left"
          tabs={[{ id: 'inner1', label: '内部 Tab', content: <div>内部内容</div> }]}
        />
      );

      const { container } = render(
        <TabDetails
          position="top"
          tabs={[{ id: 'outer', label: '外部 Tab', content: <InnerTabs /> }]}
        />
      );

      const allTabs = container.querySelectorAll('.MuiTabs-root');
      expect(allTabs[0]).not.toHaveClass('MuiTabs-vertical');
      expect(allTabs[1]).toHaveClass('MuiTabs-vertical');
    });
  });

  describe('空状态处理', () => {
    it('Tab 无内容时应显示提示', () => {
      const tabsWithEmpty: TabItem[] = [{ id: 'tab1', label: 'Tab 1' }];
      render(<TabDetails tabs={tabsWithEmpty} />);
      expect(screen.getByText('无内容')).toBeInTheDocument();
    });

    it('disabled Tab 无内容时应显示禁用提示', () => {
      const tabsWithDisabled: TabItem[] = [{ id: 'tab1', label: 'Tab 1', disabled: true }];
      render(<TabDetails tabs={tabsWithDisabled} />);
      expect(screen.getByText('此 Tab 已禁用')).toBeInTheDocument();
    });
  });

  describe('Tab 切换行为', () => {
    it('点击已激活的 Tab 不应改变内容', () => {
      render(<TabDetails tabs={basicTabs} />);

      const tab1 = screen.getByRole('tab', { name: /Tab 1/i });
      fireEvent.click(tab1);
      expect(screen.getByText('Tab 1 内容')).toBeInTheDocument();
    });

    it('切换 Tab 后再切回应显示原内容', () => {
      render(<TabDetails tabs={basicTabs} />);

      fireEvent.click(screen.getByRole('tab', { name: /Tab 2/i }));
      expect(screen.getByText('Tab 2 内容')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('tab', { name: /Tab 1/i }));
      expect(screen.getByText('Tab 1 内容')).toBeInTheDocument();
    });
  });
});
