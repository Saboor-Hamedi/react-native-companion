λ Bundled 72ms node_modules\expo-router\node\render.js (1 module)
Web Bundled 750ms node_modules\expo-router\entry.js (1 module)

Metro error: Font.resetServerContext is not a function

  TypeError: Font.resetServerContext is not a function
    at apply (B:\react-native\companion\node_modules\react-native-web\node_modules\memoize-one\dist\memoize-one.cjs.js:38:9)
    at getStaticContent (B:\react-native\companion\node_modules\expo\node_modules\@expo\cli\src\start\server\getStaticRenderFunctions.ts:116:25)
    at bundleStaticHtml (B:\react-native\companion\node_modules\expo\node_modules\@expo\cli\src\start\server\metro\MetroBundlerDevServer.ts:495:20)
    at async Promise.all (index 1)
    at MetroBundlerDevServer.getStaticPageAsync (B:\react-native\companion\node_modules\expo\node_modules\@expo\cli\src\start\server\metro\MetroBundlerDevServer.ts:498:52)
    at getHtml (B:\react-native\companion\node_modules\expo\node_modules\@expo\cli\src\start\server\metro\createServerRouteMiddleware.ts:78:31)
    at requestHandler (B:\react-native\companion\node_modules\expo-server\src\vendor\abstract.ts:165:28)
    at B:\react-native\companion\node_modules\expo-server\src\runtime\index.ts:83:13
    at requestHandler (B:\react-native\companion\node_modules\expo-server\src\vendor\http.ts:47:14)
    at B:\react-native\companion\node_modules\expo-server\src\vendor\http.ts:67:24