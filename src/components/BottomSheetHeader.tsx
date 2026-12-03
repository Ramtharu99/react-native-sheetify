import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';
import type {
  SheetHeaderConfig,
  SheetHeaderRenderProps,
} from '../types/header.types';
import type { SheetTheme } from '../utils/appearance';
import { SheetHeaderButton } from './SheetHeaderButton';
import { Slot } from './Slot';

interface Props {
  config: SheetHeaderConfig;
  renderProps: SheetHeaderRenderProps;
  theme: SheetTheme;
}

export function isHeaderVisible(config: SheetHeaderConfig | undefined) {
  return (
    config?.visible ??
    Boolean(
      config?.title ||
      config?.subtitle ||
      config?.leftComponent ||
      config?.rightComponent ||
      config?.showCloseButton
    )
  );
}

function renderText(
  content: ReactNode,
  style: StyleProp<TextStyle>,
  isTitle: boolean
) {
  if (typeof content !== 'string' && typeof content !== 'number') {
    return content;
  }
  return (
    <Text
      style={style}
      numberOfLines={isTitle ? 1 : 2}
      accessibilityRole={isTitle ? 'header' : undefined}
    >
      {content}
    </Text>
  );
}

export function BottomSheetHeader({ config, renderProps, theme }: Props) {
  const { headerButton } = theme;
  const isCentered = (config.align ?? theme.header.align) === 'center';
  const hasRight = Boolean(config.rightComponent || config.showCloseButton);
  // Both sides take the same space, which keeps a centered title centered.
  const sideStyle = isCentered && [
    styles.equalSide,
    config.showCloseButton && { minWidth: headerButton.size },
  ];
  const lineStyle = {
    width: headerButton.closeIconSize,
    backgroundColor: headerButton.color,
  };

  return (
    <View
      style={[
        styles.container,
        { height: config.height, backgroundColor: config.backgroundColor },
        config.style,
      ]}
    >
      {(config.leftComponent || isCentered) && (
        <View style={[styles.left, sideStyle]}>{config.leftComponent}</View>
      )}
      <View style={isCentered ? styles.centeredTitle : styles.title}>
        {renderText(
          config.title,
          [
            styles.titleText,
            { fontSize: theme.header.titleSize },
            isCentered && styles.centeredText,
            config.titleStyle,
          ],
          true
        )}
        {renderText(
          config.subtitle,
          [
            styles.subtitleText,
            { fontSize: theme.header.subtitleSize },
            isCentered && styles.centeredText,
            config.subtitleStyle,
          ],
          false
        )}
      </View>
      {(hasRight || isCentered) && (
        <View style={[styles.right, sideStyle]}>
          {config.rightComponent}
          {config.showCloseButton &&
            (config.closeButtonComponent ? (
              <Slot content={config.closeButtonComponent} props={renderProps} />
            ) : (
              <SheetHeaderButton
                onPress={renderProps.onClosePress}
                accessibilityLabel={
                  config.closeButtonAccessibilityLabel ?? 'Close'
                }
              >
                <View
                  style={[styles.closeLine, lineStyle, styles.closeLineDown]}
                />
                <View
                  style={[styles.closeLine, lineStyle, styles.closeLineUp]}
                />
              </SheetHeaderButton>
            ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
  },
  title: { flex: 1 },
  centeredTitle: { flexShrink: 1 },
  equalSide: { flex: 1 },
  left: { alignItems: 'flex-start' },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
  },
  titleText: { fontWeight: '600', color: '#1C1C1E' },
  subtitleText: { color: '#6C6C70', marginTop: 2 },
  centeredText: { textAlign: 'center' },
  closeLine: {
    position: 'absolute',
    height: 2,
    borderRadius: 1,
  },
  closeLineDown: { transform: [{ rotate: '45deg' }] },
  closeLineUp: { transform: [{ rotate: '-45deg' }] },
});
