import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { formatCurrencyShort } from '../../data/posCatalog';
import { useTheme } from '../../theme/ThemeProvider';
import { FONTS, RADII, SPACING } from '../../theme/tokens';
import Button from '../Button';

const NUMPAD_KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', 'C', '0', 'BS'];

export default function TactileNumpad({ context, onApply, onClose }) {
  const { colors, isDark } = useTheme();
  const [buffer, setBuffer] = useState('');

  useEffect(() => {
    if (context) {
      setBuffer(
        context.initialValue !== undefined && context.initialValue !== null
          ? String(context.initialValue)
          : '',
      );
    }
  }, [context]);

  if (!context) return null;

  const handleKey = (key) => {
    if (key === 'C') {
      setBuffer('');
      return;
    }
    if (key === 'BS') {
      setBuffer((prev) => prev.slice(0, -1));
      return;
    }
    setBuffer((prev) => {
      if (prev === '0') return key;
      return prev.length < 7 ? prev + key : prev;
    });
  };

  const rawValue = buffer || '0';
  const displayValue = context.isCurrency
    ? formatCurrencyShort(Number(rawValue))
    : rawValue;

  return (
    <Modal
      visible={Boolean(context)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.backdrop, { backgroundColor: colors.scrim }]}
        onPress={onClose}
      >
        <Pressable
          onPress={() => {}}
          style={[
            styles.dialog,
            {
              backgroundColor: isDark
                ? colors.surfaceContainerLow
                : colors.surfaceContainerLowest,
              borderColor: colors.outlineVariant,
            },
          ]}
        >
          <View style={styles.header}>
            <Text
              numberOfLines={1}
              style={[styles.title, { color: colors.onSurface }]}
            >
              {context.title || 'Ingresar cantidad'}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Cerrar teclado numérico"
              style={[
                styles.closeBtn,
                {
                  borderColor: colors.outlineVariant,
                  backgroundColor: isDark
                    ? colors.surfaceContainerLow
                    : colors.surfaceContainerLowest,
                },
              ]}
            >
              <MaterialIcons name="close" size={20} color={colors.onSurface} />
            </Pressable>
          </View>

          <View
            style={[
              styles.display,
              {
                backgroundColor: isDark
                  ? colors.surfaceContainer
                  : colors.surfaceContainerLow,
                borderColor: colors.primary,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[styles.hint, { color: colors.onSurfaceVariant }]}
            >
              {context.hint || ''}
            </Text>
            <Text style={[styles.value, { color: colors.onSurface }]}>
              {displayValue}
            </Text>
          </View>

          <View style={styles.grid}>
            {NUMPAD_KEYS.map((key) => {
              const isAction = key === 'C' || key === 'BS';
              return (
                <Pressable
                  key={key}
                  onPress={() => handleKey(key)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    key === 'BS' ? 'Borrar dígito' : key === 'C' ? 'Limpiar' : key
                  }
                  style={({ pressed }) => [
                    styles.key,
                    {
                      backgroundColor: isAction
                        ? colors.secondaryContainer
                        : isDark
                          ? colors.surfaceContainer
                          : colors.surfaceContainerLow,
                      borderColor: isAction ? colors.secondaryContainer : colors.outlineVariant,
                      borderWidth: isAction ? 0 : 1,
                      transform: [{ scale: pressed ? 0.95 : 1 }],
                    },
                  ]}
                >
                  {key === 'BS' ? (
                    <MaterialIcons
                      name="backspace"
                      size={20}
                      color={
                        isDark ? colors.onSecondaryContainer : colors.onSurface
                      }
                    />
                  ) : key === 'C' ? (
                    <Text
                      style={[
                        styles.actionText,
                        {
                          color: isDark
                            ? colors.onSecondaryContainer
                            : colors.onSurface,
                        },
                      ]}
                    >
                      Limpiar
                    </Text>
                  ) : (
                    <Text style={[styles.digitText, { color: colors.onSurface }]}>
                      {key}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>

          <Button
            title="Aplicar"
            size="md"
            fullWidth
            haptic
            onPress={() => onApply(Math.max(0, parseInt(buffer || '0', 10)))}
            style={styles.applyBtn}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.md,
  },
  dialog: {
    width: '100%',
    maxWidth: 320,
    borderRadius: RADII.xl,
    borderWidth: 1,
    padding: SPACING.md,
    gap: 12,
    shadowColor: '#0F2638',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  title: {
    flex: 1,
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 16,
    lineHeight: 20,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  display: {
    minHeight: 58,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  hint: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 12,
    flexShrink: 1,
  },
  value: {
    fontFamily: FONTS.monoBold,
    fontSize: 28,
    lineHeight: 32,
    fontVariant: ['tabular-nums'],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  key: {
    width: '31.3%',
    minHeight: 52,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitText: {
    fontFamily: FONTS.headlineBold,
    fontSize: 20,
  },
  actionText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
  },
  applyBtn: {
    minHeight: 50,
  },
});
