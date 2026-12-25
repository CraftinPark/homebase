import { Canvas, Picture, type SkPicture } from '@shopify/react-native-skia';

export const Screen = ({ picture }: { picture: SkPicture; width: number; height: number }) => (
  <Canvas style={{ flex: 1 }}><Picture picture={picture} /></Canvas>
);
