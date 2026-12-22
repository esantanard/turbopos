import { StyleSheet, View } from 'react-native';
import TicketPanel from '../../components/pos/TicketPanel';
import { useTheme } from '../../theme/ThemeProvider';

export default function TicketScreen() {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <TicketPanel />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
