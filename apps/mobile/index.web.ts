import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { registerRootComponent } from 'expo';

// Only to look at the app in a browser while developing. Skia has to load first there.
LoadSkiaWeb({ locateFile: file => `/${file}` }).then(async () => registerRootComponent((await import('./src/App')).App));
