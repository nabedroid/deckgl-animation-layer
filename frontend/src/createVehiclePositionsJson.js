import { promises as fs } from "fs";
import path from "path";

// GTFS-RT vehicle データを読み込む
async function fetchGtfsVehicleFile(filePath) {
  const data = await fs.readFile(filePath, "utf8");
  return JSON.parse(data);
}

// ディレクトリ内のすべての vehicle JSON をまとめて TripsLayer 形式に変換
async function fetchAndTransformVehicleFiles(dirPath = "/app/public/snapshots/vehicle") {
  const allData = {};
  const allFilePathList = await fs.readdir(dirPath);
  const jsonFilePathList = allFilePathList.filter(f => f.endsWith(".json"));

  for (const jsonFilePath of jsonFilePathList) {
    const data = await fetchGtfsVehicleFile(path.join(dirPath, jsonFilePath));
    for (const entity of data.entity ?? []) {
      const vehicleId = entity.vehicle.vehicle.id;
      if (!allData[vehicleId]) allData[vehicleId] = [];
      allData[vehicleId].push({
        position: [entity.vehicle.position.longitude, entity.vehicle.position.latitude],
        timestamp: parseInt(entity.vehicle.timestamp),
      });
    }
  }

  // TripsLayer 形式に整形（timestamp 重複削除、ソート）
  const result = [];
  for (const vehicleId in allData) {
    const sorted = allData[vehicleId].sort((a, b) => a.timestamp - b.timestamp);
    const uniqued = sorted.filter((el, i, arr) => i === 0 || el.timestamp !== arr[i - 1].timestamp);
    result.push({
      id: vehicleId,
      path: uniqued.map(d => d.position),
      timestamps: uniqued.map(d => d.timestamp),
    });
  }

  return result;
}

// メイン処理
async function main() {
  const vehiclePositions = await fetchAndTransformVehicleFiles();
  const outPath = "/app/public/vehiclepositions.json";
  await fs.writeFile(outPath, JSON.stringify(vehiclePositions, null, 2));
  console.log(`Saved TripsLayer JSON to ${outPath}`);
}

await main();