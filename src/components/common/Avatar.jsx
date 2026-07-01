import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { COLORS, SIZES } from '../../constants/theme';

const Avatar = ({
  uri,
  size = SIZES.avatarMD,
  username = '',
  showOnline = false,
  isOnline = false,
  onPress,
  hasStory = false,
  style,
}) => {
  const initials = username ? username.charAt(0).toUpperCase() : '?';
  
  const content = (
    <View style={[styles.container, { width: size + (hasStory ? 4 : 0), height: size + (hasStory ? 4 : 0) }]}>
      {hasStory && (
        <View style={[styles.storyRing, { width: size + 4, height: size + 4, borderRadius: (size + 4) / 2 }]} />
      )}
      {uri ? (
        <Image
          source={{ uri }}
          style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }, style]}
          contentFit="cover"
          transition={200}
        />
      ) : (
        <View style={[styles.placeholder, { width: size, height: size, borderRadius: size / 2 }, style]}>
          <Text style={[styles.initials, { fontSize: size * 0.4 }]}>{initials}</Text>
        </View>
      )}
      {showOnline && (
        <View style={[
          styles.onlineDot,
          { backgroundColor: isOnline ? COLORS.online : COLORS.offline },
          { width: size * 0.28, height: size * 0.28, borderRadius: size * 0.14 },
        ]} />
      )}
    </View>
  );
  
  if (onPress) {
    return <TouchableOpacity onPress={onPress} activeOpacity={0.8}>{content}</TouchableOpacity>;
  }
  return content;
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatar: {
    backgroundColor: COLORS.border,
  },
  placeholder: {
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    color: COLORS.white,
    fontWeight: '700',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  storyRing: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
});

export default Avatar;
