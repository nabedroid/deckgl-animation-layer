import React from 'react';

import {APIProvider, Map} from '@vis.gl/react-google-maps';
import {useMap} from '@vis.gl/react-google-maps';
import {GoogleMapsOverlay} from '@deck.gl/google-maps';
import {TripsLayer} from '@deck.gl/geo-layers';

import TimeController from './components/TimeController';
import TimestampView from './components/TimestampView';
import LoadingSpinner from './components/LoadingSpinner';
import TripsIconLayer from './layers/TripsIconLayer';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const GOOGLE_MAP_ID = import.meta.env.VITE_GOOGLE_MAP_ID;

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

function App() {

  const [visibles, setVisibles] = React.useState({ tripsLayer: true, tripsiconlayer: true });
  const [isLoading, setIsLoading] = React.useState(false);
  const [data, setData] = React.useState([]);
  const [currentTime, setCurrentTime] = React.useState(0);
  const [minTime, setMinTime] = React.useState(0);
  const [maxTime, setMaxTime] = React.useState(3000);
  const [step, setStep] = React.useState(10);

  React.useEffect(() => {
    const fetchData = async () => {
      const res = await fetch("vehiclepositions.json");
      const vehiclepositions = await res.json();
      const min = Math.min(...vehiclepositions.map(data => data.timestamps[0]));
      const max = Math.max(...vehiclepositions.map(data => data.timestamps.at(-1)))
      setData(vehiclepositions);
      setIsLoading(false);
      setCurrentTime(min);
      setMinTime(min);
      setMaxTime(max);
    };
    setIsLoading(true);
    fetchData();
  }, [setIsLoading, setData, setCurrentTime, setMinTime, setMaxTime]);

  const layers = [
    // new TripsIconLayer({
    //   id: 'TripsIconLayer',
    //   data: data,
    //   currentTime: currentTime,
    //   getPath: d => d.path,
    //   getTimestamps: d => d.timestamps,
    //   getTooltip: d => d.id,
    //   getSize: 40,
    //   getColor: [0, 128, 50],
    //   widthMinPixels: 5,
    //   getIcon: d => "bus",
    //   iconAtlas: "icon-atlas.png",
    //   iconMapping: {
    //     bus: { x: 0, y: 0, width: 256, height: 256, mask: true }
    //   },
    //   pickable: true,
    //   // visible: visibles.tripsiconlayer,
    // }),
    new TripsLayer({
      id: "tripsLayer",
      data: data,
      currentTime: currentTime,
      getPath: d => d.path,
      getTimestamps: d => d.timestamps,
      getTooltip: d => d.id,
      getColor: [128, 0, 50],
      widthMinPixels: 5,
      trailLength: 300,
      capRounded: true,
      jointRounded: true,
      visible: visibles.tripsLayer,
    }),
  ];

  // const getTooltip = React.useCallback(({ picked, index, layer, sourceLayer, object, x, y, coordinate, viewport }) => {
  //   return object && object.tooltip;
  // }, []);
  const getTooltip = () => null;

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      {/* <LoadingSpinner isLoading={isLoading} message="データロード中..." /> */}
      <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
        <Map defaultCenter={{lat: 33.57, lng: 130.25}} defaultZoom={11} mapId={GOOGLE_MAP_ID}>
          <DeckGLOverlay layers={layers} getTooltip={getTooltip}/>
        </Map>
      </APIProvider>
      <TimestampView unixtime={currentTime} />
      <TimeController
        currentTime={currentTime}
        setCurrentTime={setCurrentTime}
        minTime={minTime}
        maxTime={maxTime}
        step={step}
        style={{
          position: 'absolute',
          bottom: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '90%', // 横幅を画面の90%までに
          maxWidth: '800px', // デスクトップでの上限
          background: 'rgba(255,255,255,0.8)',
          borderRadius: '12px',
          padding: '8px 16px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.3)',
          zIndex: 1000
        }}
      />
    </div>
  );
}

export default App;