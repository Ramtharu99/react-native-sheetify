import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';
import type {
  SheetHeaderConfig,
  SheetHeaderRenderProps,
} from '../types/header.types';
import { Slot } from './Slot';

interface Props {
  config: SheetHeaderConfig;
  renderProps: SheetHeaderRenderProps;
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

export function BottomSheetHeader({ config, renderProps }: Props) {
  const isCentered = config.align === 'center';
  const hasRight = Boolean(config.rightComponent || config.showCloseButton);
  // Both sides take the same space, which keeps a centered title centered.
  const sideStyle = isCentered && styles.equalSide;

  return (
    <View
      style={[
        styles.container,
        { height: config.height, backgroundColor: config.backgroundColor },
        config.style,
      ]}
    >
      {(config.leftComponent || isCentered) && (
        <View style={sideStyle}>{config.leftComponent}</View>
      )}
      <View style={isCentered ? styles.centeredTitle : styles.title}>
        {renderText(
          config.title,
          [
            styles.titleText,
            isCentered && styles.centeredText,
            config.titleStyle,
          ],
          true
        )}
        {renderText(
          config.subtitle,
          [
            styles.subtitleText,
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
              <Pressable
                onPress={renderProps.onClosePress}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={
                  config.closeButtonAccessibilityLabel ?? 'Close'
                }
                style={({ pressed }) => [
                  styles.closeButton,
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.closeLine, styles.closeLineDown]} />
                <View style={[styles.closeLine, styles.closeLineUp]} />
              </Pressable>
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
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
  },
  titleText: { fontSize: 18, fontWeight: '600', color: '#1C1C1E' },
  subtitleText: { fontSize: 14, color: '#6C6C70', marginTop: 2 },
  centeredText: { textAlign: 'center' },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEEEF0',
  },
  pressed: { opacity: 0.6 },
  closeLine: {
    position: 'absolute',
    width: 13,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#5A5A5F',
  },
  closeLineDown: { transform: [{ rotate: '45deg' }] },
  closeLineUp: { transform: [{ rotate: '-45deg' }] },
});
