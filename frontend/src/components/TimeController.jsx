import React from 'react';
import Slider from '@mui/material/Slider';
import Grid from '@mui/material/Grid';
import PauseRounded from '@mui/icons-material/PauseRounded';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import IconButton from '@mui/material/IconButton';

function TimeController({
  currentTime,
  setCurrentTime,
  minTime,
  maxTime,
  step, // 更新間隔ごとに加算する値
  style,
}) {
  // スライダーをドラッグ中か
  const [dragging, setDragging] = React.useState(false);
  // 再生中か
  const [playing, setPlaying] = React.useState(false);
  // 経過フレーム数
  const frameCountRef = React.useRef(0);
  // 最新のcurrentTimeへの参照
  const currentTimeRef = React.useRef(currentTime);
  // 最新のreqeustAnimationFrameへの参照
  const frameRef = React.useRef(null);

  // currentTime が外部（親）によって更新された時、ref も同期させる
  React.useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  // 再生処理（requestAnimationFrame）をセットする Effect
  // 再生中かつスライダーに触れていないときだけループさせる
  React.useEffect(() => {
    const update = () => {
      setCurrentTime((prev) => {
        // 経過フレーム数を更新
        frameCountRef.current += 1;
        // 現在時間を step 分だけ進める（maxTime を超えないよう調整）
        currentTimeRef.current = Math.min(prev + step, maxTime)
        // 毎フレーム更新すると描画が重くなるため、2フレームに1回だけ更新する
        return frameCountRef.current % 2 === 0 ? currentTimeRef.current : prev;
      });

      if (playing && !dragging) {
        // 再生中かつスライダーに触っていない場合は続行
        frameRef.current = requestAnimationFrame(update);
      }
    };

    if (playing && !dragging) {
      // 再生中かつスライダーに触っていない場合は続行
      frameRef.current = requestAnimationFrame(update);
    }

    return () => cancelAnimationFrame(frameRef.current);
  }, [playing, dragging, step, maxTime, setCurrentTime]);

  // 最大時間に達したら再生を停止
  React.useEffect(() => {
    if (currentTime >= maxTime) {
      setPlaying(false);
    }
  } , [currentTime, maxTime, playing]);

  return (
    <div style={style}>
      <Grid container>
        <Grid item xs={12}>
          <Slider
            value={currentTime}
            onChange={(e, v) => { setDragging(true); setCurrentTime(v); }}
            onChangeCommitted={(e, v) => { setDragging(false); setCurrentTime(v); }}
            min={minTime}
            max={maxTime}
          />
        </Grid>
        <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'start' }}>          
          <IconButton color="primary" onClick={() => setPlaying(!playing)}>
            {playing 
              ? <PauseRounded fontSize="large" />
              : <PlayArrowRounded fontSize="large" />
            }
          </IconButton>
        </Grid>
      </Grid>
    </div>
  );
}

export default TimeController;