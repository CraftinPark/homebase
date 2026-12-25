import type { Art } from '@homebase/core';
import { View } from 'react-native';

// Pixel art, `size` points per art pixel.
export function Pixels({ art, size, color = '#efefef' }: { art: Art; size: number; color?: string }) {
  return (
    <View style={{ width: art.rows[0].length * size, height: art.rows.length * size }}>
      {art.rows.flatMap((row, y) => [...row.matchAll(/([^.])\1*/g)].map(run => {
        const fill = art.colors[run[1]];
        return <View key={`${run.index},${y}`} style={{
          position: 'absolute', left: run.index * size, top: y * size, width: run[0].length * size, height: size,
          backgroundColor: fill === 'currentColor' ? color : fill,
        }} />;
      }))}
    </View>
  );
}
