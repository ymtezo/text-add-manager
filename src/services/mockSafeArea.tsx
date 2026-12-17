import React from 'react';

export const SafeAreaProvider = ({ children }: any) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, height: '100%', width: '100%' }}>
      {children}
    </div>
  );
};

export const SafeAreaView = ({ children, style, ...props }: any) => {
  // Flatten style array to prevent CSSStyleDeclaration error in React DOM
  const flatStyle = Array.isArray(style) ? Object.assign({}, ...style) : style;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', ...flatStyle }} {...props}>
      {children}
    </div>
  );
};

export const useSafeAreaInsets = () => {
  return { top: 0, bottom: 0, left: 0, right: 0 };
};

export const initialWindowMetrics = {
  frame: { x: 0, y: 0, width: 375, height: 812 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

export const useSafeAreaFrame = () => {
  return initialWindowMetrics.frame;
};

// Context mocks to prevent export missing errors
export const SafeAreaFrameContext = React.createContext(initialWindowMetrics.frame);
export const SafeAreaInsetsContext = React.createContext(initialWindowMetrics.insets);
export const SafeAreaContext = React.createContext(initialWindowMetrics.insets);

export const SafeAreaConsumer = SafeAreaInsetsContext.Consumer;

const mock = {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
  useSafeAreaFrame,
  initialWindowMetrics,
  SafeAreaFrameContext,
  SafeAreaInsetsContext,
  SafeAreaContext,
  SafeAreaConsumer,
};

export default mock;
