import React from 'react';

export const enableScreens = () => {};
export const ScreenContainer = ({ children, ...props }: any) => <div {...props}>{children}</div>;
export const Screen = ({ children, ...props }: any) => <div {...props}>{children}</div>;
export const ScreenStack = ({ children, ...props }: any) => <div {...props}>{children}</div>;
export const ScreenStackHeaderConfig = ({ children, ...props }: any) => <div {...props}>{children}</div>;
export const ScreenStackHeaderSubview = ({ children, ...props }: any) => <div {...props}>{children}</div>;
export const ScreenStackHeaderLeftView = ({ children, ...props }: any) => <div {...props}>{children}</div>;
export const ScreenStackHeaderRightView = ({ children, ...props }: any) => <div {...props}>{children}</div>;
export const ScreenStackHeaderTitleView = ({ children, ...props }: any) => <div {...props}>{children}</div>;
export const ScreenStackHeaderCenterView = ({ children, ...props }: any) => <div {...props}>{children}</div>;
export const NativeScreen = ({ children, ...props }: any) => <div {...props}>{children}</div>;
export const NativeScreenContainer = ({ children, ...props }: any) => <div {...props}>{children}</div>;
export const NativeScreenNavigationContainer = ({ children, ...props }: any) => <div {...props}>{children}</div>;

const mock = {
  enableScreens,
  ScreenContainer,
  Screen,
  ScreenStack,
  ScreenStackHeaderConfig,
  ScreenStackHeaderSubview,
  ScreenStackHeaderLeftView,
  ScreenStackHeaderRightView,
  ScreenStackHeaderTitleView,
  ScreenStackHeaderCenterView,
  NativeScreen,
  NativeScreenContainer,
  NativeScreenNavigationContainer,
};

export default mock;
