import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, View } from 'react-native';
import { COLORS, SIZES } from '../../constants/theme';

const Button = ({
  title,
  onPress,
  variant = 'primary', // primary | secondary | outline | ghost | danger
  size = 'md', // sm | md | lg
  loading = false,
  disabled = false,
  icon,
  fullWidth = true,
  style,
  textStyle,
}) => {
  const getContainerStyle = () => {
    const base = [styles.base, styles[size]];
    if (fullWidth) base.push(styles.fullWidth);
    
    switch (variant) {
      case 'secondary': base.push(styles.secondary); break;
      case 'outline': base.push(styles.outline); break;
      case 'ghost': base.push(styles.ghost); break;
      case 'danger': base.push(styles.danger); break;
      default: base.push(styles.primary);
    }
    
    if (disabled || loading) base.push(styles.disabled);
    if (style) base.push(style);
    return base;
  };
  
  const getTextStyle = () => {
    const base = [styles.text, styles[`text_${size}`]];
    switch (variant) {
      case 'outline': base.push(styles.outlineText); break;
      case 'ghost': base.push(styles.ghostText); break;
      default: base.push(styles.primaryText);
    }
    if (textStyle) base.push(textStyle);
    return base;
  };
  
  return (
    <TouchableOpacity
      style={getContainerStyle()}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' ? COLORS.primary : COLORS.white} size="small" />
      ) : (
        <View style={styles.row}>
          {icon && <View style={styles.icon}>{icon}</View>}
          <Text style={getTextStyle()}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: SIZES.radiusMD,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullWidth: { width: '100%' },
  sm: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: SIZES.radiusSM },
  md: { paddingVertical: 13, paddingHorizontal: 20 },
  lg: { paddingVertical: 16, paddingHorizontal: 24 },
  
  primary: { backgroundColor: COLORS.primary },
  secondary: { backgroundColor: COLORS.secondary },
  outline: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: COLORS.primary },
  ghost: { backgroundColor: 'transparent' },
  danger: { backgroundColor: COLORS.error },
  disabled: { opacity: 0.6 },
  
  text: { fontWeight: '600', letterSpacing: 0.3 },
  text_sm: { fontSize: SIZES.sm },
  text_md: { fontSize: SIZES.base },
  text_lg: { fontSize: SIZES.lg },
  
  primaryText: { color: COLORS.white },
  outlineText: { color: COLORS.primary },
  ghostText: { color: COLORS.primary },
  
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { marginRight: 8 },
});

export default Button;
