[Neon DB] Query failed (attempt 1/3). Retrying in 1s... syntax error at or near "$"
[Neon DB] Query failed (attempt 2/3). Retrying in 1s... syntax error at or near "$"
API Error /api/posts: error: syntax error at or near "$"
    at B:\react-native\companion\node_modules\@neondatabase\serverless\index.mjs:1087:33
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at Proxy._pool.query (B:\react-native\companion\db.ts:23:18)
    at GET (B:\react-native\companion\app\api\posts+api.ts:84:20)
    at respondAPI (B:\react-native\companion\node_modules\expo-server\src\vendor\abstract.ts:297:22)
    at requestHandler (B:\react-native\companion\node_modules\expo-server\src\vendor\abstract.ts:154:14)
    at B:\react-native\companion\node_modules\expo-server\src\runtime\index.ts:83:13
    at requestHandler (B:\react-native\companion\node_modules\expo-server\src\vendor\http.ts:47:14)
    at B:\react-native\companion\node_modules\expo-server\src\vendor\http.ts:67:24 {
  length: 91,
  severity: 'ERROR',
  code: '42601',
  detail: undefined,
  hint: undefined,
  position: '641',
  internalPosition: undefined,
  internalQuery: undefined,
  where: undefined,
  schema: undefined,
  table: undefined,
  column: undefined,
  dataType: undefined,
  constraint: undefined,
  file: 'scan.l',
  line: '1236',
  routine: 'scanner_yyerror'
}
 ERROR  [loadPosts] API error 500 {"error":"syntax error at or near \"$\""} 

Call Stack
  construct (<native>)
  apply (<native>)
  _construct (node_modules\@babel\runtime\helpers\construct.js)
  Wrapper (node_modules\@babel\runtime\helpers\wrapNativeSuper.js)
  construct (<native>)
  _callSuper (node_modules\@babel\runtime\helpers\callSuper.js)
  NamelessError (node_modules\@expo\metro-runtime\src\metroServerLogs.native.ts)
  captureCurrentStack (node_modules\@expo\metro-runtime\src\metroServerLogs.native.ts)
  HMRClient.log (node_modules\@expo\metro-runtime\src\metroServerLogs.native.ts)
  console.level (node_modules\react-native\Libraries\Core\setUpDeveloperTools.js)
  loadPosts (features\posts\PostManager.ts)
  next (<native>)
  asyncGeneratorStep (node_modules\@babel\runtime\helpers\asyncToGenerator.js)
  _next (node_modules\@babel\runtime\helpers\asyncToGenerator.js)
  tryCallOne (address at (InternalBytecode.js:1:1180)
  anonymous (address at (InternalBytecode.js:1:1874)