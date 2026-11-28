import { View } from 'react-native';

import { useTheme } from '../theme/theme-provider';
import { Button } from './Button';
import { useScreenInsets } from './screen-insets';

/** Thanh đáy nằm trong bố cục màn hình, không phủ lên nội dung danh sách. */
export function ScrollTopBar({ onPress }: { onPress: () => void }) {
  const { colors, spacing } = useTheme();
  const insets = useScreenInsets();
  return (
    <View style={{ backgroundColor: colors.surface1, borderTopWidth: 1, borderTopColor: colors.border, padding: spacing.sm, paddingBottom: spacing.sm + insets.bottom }}>
      <Button label="Về đầu trang" variant="outline" size="sm" onPress={onPress} />
    </View>
  );
}
