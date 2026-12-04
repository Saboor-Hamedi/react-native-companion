Supabase Edge Function companion-deepseek-ai error: FunctionsHttpError: Edge Function returned a non-2xx status code
    at FunctionsClient.<anonymous> (B:\react-native\companion\node_modules\@supabase\functions-js\dist\main\FunctionsClient.js:274:27)
    at Generator.next (<anonymous>)
    at fulfilled (B:\react-native\companion\node_modules\tslib\tslib.js:167:62)
    at process.processTicksAndRejections (node:internal/process/task_queues:104:5) {
  context: Response {
    status: 404,
    statusText: 'Not Found',
    headers: Headers {
      Date: 'Thu, 03 Dec 2026 12:46:52 GMT',
      'Content-Type': 'application/json',
      'Transfer-Encoding': 'chunked',
      Connection: 'keep-alive',
      'CF-Ray': 'a642ad39b8e6602d-SIN',
      'CF-Cache-Status': 'DYNAMIC',
      'Access-Control-Allow-Origin': '*',
      'set-cookie': '__cf_bm=0LRto2ad3wI8HJ0V2yHo.pYGDZU.BYraWU7ed8KpO98-1796302012.4417207-1.0.1.1-BPQv7wkgJpyUUbODqJDQOTZ7R6s4KQkKHD1nTSe.Xg8d7LBRaiSuTbVztde8M28JAhNvcuodw5Z4RlvpGMPwwR2yAW9AbTRy.nzNWC3KLHIeGNO8mu7UEsWT.JcINgnn; HttpOnly; Secure; Path=/; Domain=supabase.co; Expires=Thu, 03 Dec 2026 13:16:52 GMT',
      Server: 'cloudflare',
      Vary: 'Accept-Encoding',
      'access-control-allow-headers': 'authorization, x-client-info, apikey',
      'access-control-expose-headers': 'sb-error-code',
      'sb-error-code': 'NOT_FOUND',
      'sb-gateway-version': '1',
      'sb-project-ref': 'fxazprepmjlhnchkcykq',
      'sb-request-id': '01a23bf1-8020-728b-b93e-97a691c6831c',
      'x-envoy-upstream-service-time': '5',
      'x-sb-edge-region': 'ap-southeast-1',
      'x-served-by': 'supabase-edge-runtime',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
      'alt-svc': 'h3=":443"; ma=86400'
    },
    body: ReadableStream { locked: false, state: 'readable', supportsBYOB: true },
    bodyUsed: false,
    ok: false,
    redirected: false,
    type: 'default',
    url: 'https://fxazprepmjlhnchkcykq.supabase.co/functions/v1/companion-deepseek-ai'
  }
}
