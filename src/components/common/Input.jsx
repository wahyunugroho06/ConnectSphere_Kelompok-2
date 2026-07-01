import React, { useState } from 'react';
import { View, TextInput, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';

const Input = ({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType = 'default',
  autoCapitalize = 'none',
  error,
  leftIcon,
  rightIcon,
  multiline = false,
  numberOfLines = 1,
  maxLength,
  editable = true,
  style,
  isDark = false,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  
  const bg = isDark ? COLORS.darkInputBg : COLORS.inputBg;
  const textColor = isDark ? COLORS.darkText : COLORS.text;
  const borderColor = error ? COLORS.error : isFocused ? COLORS.primary : 'transparent';
  
  return (
    <View style={[styles.wrapper, style]}>
      {label && (
        <Text style={[styles.label, { color: isDark ? COLORS.darkTextSecondary : COLORS.textSecondary }]}>
          {label}
        </Text>
      )}
      <View style={[
        styles.container,
        { backgroundColor: bg, borderColor, borderWidth: isFocused || error ? 1.5 : 0 }
      ]}>
        {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={isDark ? COLORS.darkTextSecondary : COLORS.textSecondary}
          secureTextEntry={secureTextEntry && !showPassword}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          multiline={multiline}
          numberOfLines={numberOfLines}
          maxLength={maxLength}
          editable={editable}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={[
            styles.input,
            { color: textColor },
            leftIcon && styles.inputWithLeft,
            (secureTextEntry || rightIcon) && styles.inputWithRight,
            multiline && { height: numberOfLines * 24, textAlignVertical: 'top' },
          ]}
        />
        {secureTextEntry && (
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.rightIcon}>
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={isDark ? COLORS.darkTextSecondary : COLORS.textSecondary}
            />
          </TouchableOpacity>
        )}
        {rightIcon && !secureTextEntry && <View style={styles.rightIcon}>{rightIcon}</View>}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { marginBottom: 12 },
  label: { fontSize: SIZES.sm, fontWeight: '500', marginBottom: 6 },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: SIZES.radiusMD,
    paddingHorizontal: SIZES.padding,
    minHeight: 50,
  },
  input: { flex: 1, fontSize: SIZES.base, paddingVertical: 12 },
  inputWithLeft: { paddingLeft: 8 },
  inputWithRight: { paddingRight: 8 },
  leftIcon: { marginRight: 8 },
  rightIcon: { marginLeft: 8 },
  error: { color: COLORS.error, fontSize: SIZES.sm, marginTop: 4, marginLeft: 4 },
});

export default Input;
