import { IconLayer } from '@deck.gl/layers';
import {CompositeLayer} from '@deck.gl/core';

// propsの加工を管理するクラス
// 実際の描画は _TripsIconLayer を使用する
export default class TripsIconLayer extends CompositeLayer {
  static layerName = 'TripsIconLayer';

  updateState({props, oldProps, changeFlags}) {
    // アイコンの移動経路とタイムスタンプを1区間の移動ごとに分割する
    //
    // { path: [[lon1, lat1], [lon2, lat2], [lon3, lat3]], timstamps: [t1, t2, t3] }
    // ↓
    // [
    //   pos1 から pos2 への移動
    //   { instancePositions: [lon1, lat1], instanceNextPositions: [lon2, lat2], instanceTimestamp: t1, instanceNextTimestamp: t2 },
    //   pos2 から pos3 への移動
    //   { instancePositions: [lon2, lat2], instanceNextPositions: [lon3, lat3], instanceTimestamp: t2, instanceNextTimestamp: t3 },
    // ]
    if (changeFlags.dataChanged) {
      const data = [];
      for (const d of this.props.data) {
        const tooltip = this.props.getTooltip(d);
        const path = this.props.getPath(d);
        const timestamps = this.props.getTimestamps(d);
        const length = Math.min(path.length, timestamps.length);
        for (let i = 0; i < length - 1; i++) {
          data.push({
            tooltip: tooltip,
            instancePositions: [...path[i], 0],
            instanceNextPositions: [...path[i + 1], 0],
            instanceTimestamp: timestamps[i],
            instanceNextTimestamp: timestamps[i + 1],
          });
        }
      }
      this.setState({data});
    }
  }

  renderLayers() {
    const {data} = this.state;

    // 加工したデータをレイヤーに渡す
    return new _TripsIconLayer({
      ...this.props,
      id: `${this.props.id}-_TripsIconLayer`,
      data,
      getInstancePositions: d => d.instancePositions,
      getInstanceNextPositions: d => d.instanceNextPositions,
      getInstanceTimestamp: d => d.instanceTimestamp,
      getInstanceNextTimestamp: d => d.instanceNextTimestamp,
    });
  }
}

// IconLayer にアイコンの移動処理を追加したカスタムレイヤー
class _TripsIconLayer extends IconLayer {
  static layerName = '_TripsIconLayer';

  initializeState() {
    super.initializeState();
    const attributeManager = this.getAttributeManager();

    // GLSL へ引き渡す変数を追加する
    attributeManager.addInstanced({
      instancePositions: { size: 3, type: 'float64', fp64: this.use64bitPositions(), transition: true, accessor: "getInstancePositions" },
      instanceNextPositions: { size: 3, type: 'float64', fp64: this.use64bitPositions(), transition: true, accessor: "getInstanceNextPositions" },
      instanceTimestamp: { size: 1, accessor: "getInstanceTimestamp" },
      instanceNextTimestamp: { size: 1, accessor: "getInstanceNextTimestamp" },
    });
  }


  getShaders() {
    const shaders = super.getShaders();
    // shader にアイコンの移動処理を注入
    shaders.inject = {
      "vs:#decl": `\
        in vec3 instanceNextPositions;
        in vec3 instanceNextPositions64Low;
        in float instanceTimestamp;
        in float instanceNextTimestamp;
        out float vProgress; // 移動の進捗率、0未満は移動未済、1以上は移動完了
        vec3 offsetCommon;
        vec3 progressPosition; // 進捗率に応じた移動位置
        vec3 progressPosition64Low;
      `,
      "vs:#main-start": `\
        // 現在時間から移動の進捗率を計算する
        vProgress = (trips.currentTime - instanceTimestamp) / (instanceNextTimestamp - instanceTimestamp);
        // 移動の進捗率に応じて移動場所を線形補間する
        progressPosition = mix(instancePositions, instanceNextPositions, vProgress);
        progressPosition64Low = mix(instancePositions64Low, instanceNextPositions64Low, vProgress);
      `,
      "vs:DECKGL_FILTER_SIZE": `\
        // icon.billboard = fales の場合に使用する size (= offset_common )を保存しておく
        offsetCommon = size;
      `,
      "vs:DECKGL_FILTER_GL_POSITION": `\
        // 補間した移動場所を設定
        geometry.worldPosition = progressPosition;
        if (icon.billboard) {
          // 補間した場所を元に座標を計算
          position = project_position_to_clipspace(progressPosition, progressPosition64Low, vec3(0.0), geometry.position);
        } else {
          // 補間した場所と保存した offset_common を元に座標を計算
          position = project_position_to_clipspace(progressPosition, progressPosition64Low, offsetCommon, geometry.position);
        }
      `,
      "fs:#decl": `\
        // vs から受け取った進捗率
        in float vProgress;
      `,
      "fs:#main-start": `
        // 登場していないアイコン及び登場し終わったアイコンは非表示にする
        if (vProgress < 0.0 || vProgress > 1.0) {
          discard;
        }
      `,
    };
    shaders.modules = [...shaders.modules, {
      name: 'trips',
      vs: `uniform tripsUniforms { float currentTime; } trips;`,
      uniformTypes: {
        currentTime: 'f32',
      },
    }];

    return shaders;
  }

  draw(params) {
    const { currentTime } = this.props;
    const model = this.state.model;
    // shader に currentTime を渡す
    model.shaderInputs.setProps({ trips: { currentTime } });
    super.draw(params);
  }
}
