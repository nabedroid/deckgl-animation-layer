import React from 'react';

import {APIProvider, Map} from '@vis.gl/react-google-maps';
import {useMap} from '@vis.gl/react-google-maps';
import {GoogleMapsOverlay} from '@deck.gl/google-maps';
import {animate} from "popmotion";
import {TripsLayer} from '@deck.gl/geo-layers';
import {IconLayer} from '@deck.gl/layers';
import TripsIconLayer from './layers/TripsIconLayer';
import {AmbientLight, PointLight, LightingEffect} from '@deck.gl/core';
import {DataFilterExtension} from '@deck.gl/extensions';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const GOOGLE_MAP_ID = import.meta.env.VITE_GOOGLE_MAP_ID;

const lightningEffect = new LightingEffect({
  ambientLight: new AmbientLight({color: [255, 255, 255], intensity: 1.0}),
  pointLight: new PointLight({color: [255, 255, 255], intensity: 2.0, position: [-74.05, 40.7, 8000]})
});

function DeckGLOverlay(props) {
  const map = useMap();
  const overlay = React.useMemo(() => new GoogleMapsOverlay(props), []);

  React.useEffect(() => {
    overlay.setMap(map);
    return () => overlay.setMap(null);
  }, [map])

  overlay.setProps(props);
  return null;
}

function findSegment(arr, num) {
  if (arr.length === 0 || num < arr[0]) return [null, 0];
  for (let i = 0; i < arr.length - 1; i++) {
    if (num >= arr[i] && num < arr[i + 1]) return [i, i + 1];
  }
  return [arr.length - 1, null];
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function App({
  trailLength = 180,
  loopLength = 1800,
  animationSpeed = 5,
}) {

  const [data, setData] = React.useState([]);
  const [time, setTime] = React.useState(0);

  React.useEffect(() => {
    const fetchData = async () => {
      const response = await fetch('https://raw.githubusercontent.com/visgl/deck.gl-data/master/examples/trips/trips-v7.json');
      setData(await response.json());
    };
    fetchData();
  }, []);

  React.useEffect(() => {
    const animation = animate({
      from: 0,
      to: loopLength,
      duration: (loopLength * 60) / animationSpeed,
      repeat: Infinity,
      onUpdate: setTime,
    });
    return () => animation.stop();
  }, [loopLength, animationSpeed]);

  const layers = [
    new TripsLayer({
      id: "trips-layer",
      data: data,
      getPath: d => d.path,
      getTimestamps: d => d.timestamps,
      getColor: d => (d.vendor === 0 ? [253, 128, 93] : [23, 184, 190]),
      opacity: 0.5,
      widthMinPixels: 2,
      jointRounded: true,
      capRounded: true,
      trailLength,
      currentTime: time,
      shadowEnabled: false,
    }),
    // new IconLayer({
    //   id: "icon-layer",
    //   data: data,
    //   getSize: 40,
    //   getIcon: "bus",
    //   getPosition: d => {
    //     // 移動区間を取得
    //     const [start, end] = findSegment(d.timestamps, time);
    //     // 現在時間が区間外の場合は null island
    //     if (start === null || end === null) return [0, 0];
    //     // 現在地を線形補間
    //     const t = (time - d.timestamps[start]) / (d.timestamps[end] - d.timestamps[start]);
    //     return [mix(d.path[start][0], d.path[end][0], t), mix(d.path[start][1], d.path[end][1], t)];
    //   },
    //   getColor: d => d.vendor === 0 ? [253, 128, 93] : [23, 184, 190],
    //   iconAtlas: "icon-atlas.png",
    //   iconMapping: {bus: {x: 0, y: 0, width: 256, height: 256, mask: true}},
    //   // 時間外のデータを除外する
    //   getFilterValue : d => d.timestamps[0] <= time && time <= d.timestamps[d.timestamps.length - 1] ? 1 : 0,
    //   filterRange: [1, 1],
    //   extensions: [new DataFilterExtension({filterSize: 1})],
    //   // date, time 更新時に getPosition、getFilterValue を再評価する
    //   updateTriggers: {
    //     getPosition: [data, time],
    //     getFilterValue: [data, time],
    //   },
    // }),
    new TripsIconLayer({
      id: "trips-icon-layer",
      data: data,
      getSize: 40,
      getIcon: "bus",
      getPath: d => d.path,
      getTimestamps: d => d.timestamps,
      currentTime: time,
      getColor: d => d.vendor === 0 ? [253, 128, 93] : [23, 184, 190],
      iconAtlas: "icon-atlas.png",
      iconMapping: {bus: {x: 0, y: 0, width: 256, height: 256, mask: true}},
    }),
  ];

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
        <Map reuseMap defaultCenter={{lng: -74.00, lat: 40.72}} defaultZoom={13} mapId={GOOGLE_MAP_ID} colorScheme="DARK">
          <DeckGLOverlay layers={layers} effects={[lightningEffect]} />
        </Map>
      </APIProvider>
    </div>
  );
}

export default App;