 LOG  [apiBase] → http://192.168.1.2:8081
 LOG  [loadPosts] fetching: http://192.168.1.2:8081/api/posts?userId=7112d6dc-cbaa-4a31-9e65-e6368d71102c&limit=15
API Error /api/posts: Error: Database query timed out after 15s
    at Timeout._onTimeout (B:\react-native\companion\app\api\posts+api.ts:92:22)
    at listOnTimeout (node:internal/timers:588:17)
    at processTimers (node:internal/timers:523:7)
API Error /api/posts: Error: Database query timed out after 15s
    at Timeout._onTimeout (B:\react-native\companion\app\api\posts+api.ts:92:22)
    at listOnTimeout (node:internal/timers:588:17)
    at processTimers (node:internal/timers:523:7)
 WARN  [loadPosts] API error 500 {"error":"Database query timed out after 15s"}
 WARN  [loadPosts] API error 500 {"error":"Database query timed out after 15s"}