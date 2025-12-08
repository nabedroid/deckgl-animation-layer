# TripsIconLayer
IconLayer のアイコンをアニメーションさせる TripsIconLayer を作成する。

# 使用方法
frontend コンテナを立ち上げ、http://localhost:3000 を開く。

```cmd
docker compose up frontend
```

注意：backend は立ち上げないこと。

# backend について
backend は佐賀バスから GTFS Realtime を定期的に取得しローカルに貯め続けます。
サーバーへ負荷をかけるので、立ち上げないでください。