import React from 'react';
import { Image } from 'react-native';

export default function BrandMark({ size = 34 }) {
  return (
    <Image
      source={require('../../assets/warung-rumahan.png')}
      accessibilityLabel="Logo Warung Rumahan"
      resizeMode="contain"
      style={{ width: size, height: size, borderRadius: size * 0.2 }}
    />
  );
}
