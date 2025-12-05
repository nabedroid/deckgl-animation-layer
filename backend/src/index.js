import cron from "node-cron";
import fetch from "node-fetch";
import protobuf from "protobufjs";
import fs from "fs";

// GTFS Realtime の取得先
const URLS = {
  route: "http://opendata.sagabus.info/route.pb",
  vehicle: "http://opendata.sagabus.info/vehicle.pb",
  alert: "http://opendata.sagabus.info/alert.pb",
}

// プロトファイルを読み込み
const root = await protobuf.load("/app/public/gtfs-realtime.proto");
const FeedMessage = root.lookupType("transit_realtime.FeedMessage");

// GTFS realtime の fetch 及び変換
async function fetchGtfsRealtimeData(url) {
  const response = await fetch(url);
  const buffer = await response.arrayBuffer();
  const message = FeedMessage.decode(new Uint8Array(buffer));
  return FeedMessage.toObject(message, {
    longs: String,
    enums: String,
    bytes: String,
  });
}

// 0埋め
const pad = (n) => String(n).padStart(2, "0");
// Date を YYYYMMDDhhmmss に変換
const date2string = (date = new Date()) => {
  const YYYY = date.getFullYear();
  const MM   = pad(date.getMonth() + 1);
  const DD   = pad(date.getDate());
  const hh   = pad(date.getHours());
  const mm   = pad(date.getMinutes());
  const ss   = pad(date.getSeconds());

  return `${YYYY}${MM}${DD}${hh}${mm}${ss}`;
}

// GTFS Realtime を取得し、ローカルに保存する
async function job() {

  try {
    for (const [key, url] of Object.entries(URLS)) {
      const gtfsData = await fetchGtfsRealtimeData(url);
      const dest = `/app/public/snapshots/${key}/${date2string()}.json`;
      fs.writeFileSync(dest, JSON.stringify(gtfsData, null, 2));
      console.log(`saved: ${dest}`);
    }
  } catch (err) {
    console.error("fetch error:", err.message);
  }
}

await job();
// 30秒おきに job を実行
cron.schedule("*/30 * * * * *", job);
