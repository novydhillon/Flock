const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./renderer-switch-XoDWIDot.js","./index-CENUJ0Ch.js","./index-Dc98lgwP.css","./qa-CuKfh2jM.js","./SkeletonUtils-DQeVXa2r.js","./model-assets-CcY4qLUo.js","./qa-D8crxaBW.css"])))=>i.map(i=>d[i]);
import { r as requireGraphics, _ as __vitePreload } from "./index-CENUJ0Ch.js";
import { Q as Quaternion, V as Vector3, M as Matrix4, c as clone, G as Group, a as Vector2, b as Matrix3, C as Color, W as WebGLRenderer, S as Scene, O as OrthographicCamera, D as DirectionalLight, H as HemisphereLight, d as CircleGeometry, e as MeshBasicMaterial, f as Mesh, B as BufferGeometry, F as Float32BufferAttribute, I as IcosahedronGeometry, g as ConeGeometry, m as mergeGeometries, h as ShaderChunk, P as PlaneGeometry, i as mergeVertices, j as MeshStandardMaterial, k as InstancedMesh, l as Object3D, n as Vector4, o as DoubleSide, p as ShaderMaterial, q as CylinderGeometry, r as BufferAttribute, s as DynamicDrawUsage, t as Sphere, T as TorusGeometry, u as DataTexture, R as RepeatWrapping, L as LinearFilter, v as SphereGeometry, E as Euler, w as LineBasicMaterial, x as LineSegments, y as Line3, z as Plane, A as Triangle, J as BoxGeometry, K as Sprite, N as SpriteMaterial, U as AdditiveBlending, X as Box3, Y as MeshDepthMaterial, Z as RGBADepthPacking, _ as CanvasTexture, $ as SRGBColorSpace, a0 as InstancedBufferAttribute, a1 as PCFShadowMap, a2 as ACESFilmicToneMapping, a3 as Frustum, a4 as Shape, a5 as ShapeGeometry, a6 as RingGeometry } from "./SkeletonUtils-DQeVXa2r.js";
import { getModelAsset, ensureModelAsset, getModelNode } from "./model-assets-CcY4qLUo.js";
const freeze = (value) => {
  if (value && typeof value === "object") {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};
const CONFIG_CONTRACTS = freeze({
  pasture: {
    roughChance: "number",
    roughClumps: "integer",
    roughPatches: "integer",
    roughRocks: "integer"
  },
  terrain: {
    unlockIndex: "integer",
    selectionProbability: "number",
    maximumRelief: "number",
    maximumSlopeDegrees: "number",
    waveAmplitude: "number",
    waveLengths: ["number", "number", "number"],
    waveWeights: ["number", "number", "number"],
    valleyLift: "number",
    bankShelfWidth: "number",
    bankVariation: "number",
    bankVariationLength: "number",
    compactBankLiftFraction: "number",
    soilStartDegrees: "number",
    soilFullDegrees: "number",
    maximumBankSlopeDegrees: "number",
    elevatedBridgeFieldClearance: "number",
    bankRiseScale: "number",
    bridgeShelfWidth: "number",
    bridgeBlendLength: "number",
    lowlandBlendWidth: "number",
    channelDepth: "number",
    waterDepth: "number",
    downstreamDrop: "number",
    waterEdgeInset: "number",
    bridgeLift: "number",
    elevatedBridgeChance: "number",
    elevatedBridgeMaximumLandingSlopeDegrees: "number",
    elevatedBridgeRiverSeparation: "number",
    elevatedBridgeApproachPadding: "number",
    elevatedBridgeBankSetback: "number",
    elevatedBridgeMinimumClearance: "number",
    elevatedBridgeCrown: "number",
    elevatedBridgeTangentPower: "integer",
    poolMaximumSlopeDegrees: "number",
    poolSearchOffsets: [
      "number",
      "number",
      "number",
      "number",
      "number",
      "number",
      "number",
      "number",
      "number",
      "number",
      "number",
      "number"
    ],
    poolMaximumHeightRange: "number",
    poolLowlandHeight: "number"
  },
  gameplay: {
    simulation: {
      maximumStepSeconds: "number",
      dogIdleWanderSeconds: "number",
      dogSocialRadius: "number",
      dogSpeed: "number",
      dogPivotRate: "number",
      dogRunTurnRate: "number",
      dogTurnBraking: "number",
      buddyBodyScale: "number",
      buddySpeedFraction: "number",
      dogRadius: "number",
      signalRadius: "number",
      barkRadiusBoost: "number",
      pressureExponent: "number",
      signalStrength: "number",
      sheepSpeed: "number",
      cowSpeed: "number",
      boltSpeed: "number",
      homeSpeed: "number",
      sheepResponse: "number",
      cowResponse: "number",
      holdResponse: "number",
      neighborRadius: "number",
      cohesionDistance: "number",
      cohesionStrength: "number",
      alignmentStrength: "number",
      admissionAttendance: "number"
    },
    bark: {
      cooldownSeconds: "number",
      durationSeconds: "number"
    },
    body: {
      sheepRadius: "number",
      cowRadius: "number"
    },
    companions: {
      clusterSeconds: "number",
      attendanceRadius: "number",
      resumeRadius: "number",
      initialRadius: "number",
      droneSpeed: "number"
    },
    saved: {
      reservationSeconds: "number",
      patchSpacing: "number",
      maximumSpeed: "number"
    },
    wander: {
      checkRange: ["number", "number"],
      cohortFraction: "number",
      unlockIndex: "integer",
      boltUnlockIndex: "integer",
      middleLevel: "integer",
      lateLevel: "integer",
      wanderChance: ["number", "number", "number"],
      boltChance: ["number", "number"],
      boltDurationEarly: ["number", "number"],
      boltDurationMiddle: ["number", "number"],
      boltDurationLate: ["number", "number"],
      ordinarySeconds: "number",
      ordinaryDistance: ["number", "number"]
    }
  },
  audio: {
    mix: {
      masterGain: "number",
      musicGain: "number",
      effectsGain: "number",
      ambienceGain: "number",
      smoothingSeconds: "number"
    },
    scheduler: {
      startLeadSeconds: "number",
      intervalMs: "number",
      lookAheadSeconds: "number",
      maxStepsPerTick: "integer"
    },
    birds: {
      clearDelaySeconds: "number",
      clearJitterSeconds: "number",
      rainDelaySeconds: "number",
      rainJitterSeconds: "number",
      frameCapSeconds: "number",
      rainSuppressionIntensity: "number",
      clearGain: "number",
      rainGain: "number"
    },
    livestock: {
      frameCapSeconds: "number",
      alertThreshold: "number",
      initialDelaySeconds: "number",
      initialJitterSeconds: "number",
      calmDelaySeconds: "number",
      calmJitterSeconds: "number",
      herdedDelaySeconds: "number",
      herdedJitterSeconds: "number",
      sheepIntervalScale: "number",
      maxStartsPerFrame: "integer",
      maxVoices: "integer",
      maxDistance: "number",
      attenuationDistance: "number",
      gain: "number",
      herdedGainScale: "number",
      cowPitchBase: "number",
      cowPitchSpread: "number",
      cowPitchVariation: "number",
      sheepPitchBase: "number",
      sheepPitchSpread: "number",
      sheepPitchVariation: "number",
      durationMinScale: "number",
      durationMaxScale: "number",
      durationBaseScale: "number",
      durationSpread: "number",
      durationVariation: "number"
    },
    voices: {
      loadTimeoutMs: "number",
      noiseBufferSeconds: "number",
      startLeadSeconds: "number",
      barkDurationSeconds: "number",
      cowDurationSeconds: "number",
      sheepDurationSeconds: "number",
      livestockFadeSeconds: "number",
      livestockFadeFraction: "number",
      livestockAttackSeconds: "number",
      livestockAttackFraction: "number",
      stopPaddingSeconds: "number"
    },
    weather: {
      defaultIntensity: "number",
      stormRainScale: "number",
      heavyRainScale: "number",
      lightRainScale: "number",
      rainGain: "number",
      windGain: "number",
      rainLowpassHz: "number",
      windLowpassHz: "number",
      gainChangeThreshold: "number",
      smoothingSeconds: "number"
    },
    thunder: {
      eventToleranceSeconds: "number",
      startLeadSeconds: "number",
      durationSeconds: "number",
      durationJitterSeconds: "number",
      duckMusicGain: "number",
      duckSeconds: "number",
      recoveryFraction: "number",
      recoverySeconds: "number"
    },
    effects: {
      maxVoices: "integer",
      barkGain: "number",
      pipPitch: "number",
      phraseSpacingSeconds: "number",
      noteDurationSeconds: "number",
      noteGain: "number"
    }
  },
  music: {
    transport: {
      tempo: "number"
    },
    score: {
      swing: "number",
      chordRollSeconds: "number",
      chordDurationEighths: "number",
      chordGain: "number",
      answerChordGain: "number",
      bassDurationEighths: "number",
      bassGain: "number",
      bassFillDurationEighths: "number",
      bassFillGain: "number",
      melodyDurationEighths: "number",
      melodyGain: "number",
      kickDurationSeconds: "number",
      kickGain: "number",
      pickupKickGain: "number",
      tapDelaySeconds: "number",
      tapDurationSeconds: "number",
      tapGain: "number",
      answerTapDurationSeconds: "number",
      answerTapGain: "number",
      keyPartialDurationScale: "number",
      keyPartialGainScale: "number"
    },
    voices: {
      maxActive: "integer",
      bassAttackSeconds: "number",
      percussionAttackSeconds: "number",
      melodyAttackSeconds: "number",
      keysAttackSeconds: "number",
      melodyLowpassHz: "number",
      keysLowpassHz: "number",
      bassLowpassHz: "number",
      releaseSeconds: "number",
      stopPaddingSeconds: "number",
      pauseReleaseSeconds: "number",
      pauseStopSeconds: "number"
    }
  },
  presentation: {
    terrain: {
      groundSpacing: "number",
      surfaceSpacing: "number",
      reliefLowBrightness: "number",
      reliefHighBrightness: "number"
    },
    waterVegetation: {
      bodyChance: "number",
      maximumClumps: "integer",
      areaPerClump: "number",
      edgeFalloffMeters: "number",
      grassInteriorAcceptance: "number",
      grassHeight: "number",
      reedHeight: "number"
    },
    renderer: {
      renderScale: "number",
      exposure: "number",
      environmentSaturation: "number",
      shadowMapSize: "integer",
      staticShadowMapSize: "integer",
      staticShadowDepthBias: "number",
      fogNear: "number",
      fogFar: "number"
    },
    lighting: {
      skyDay: "string",
      skyStorm: "string",
      hemisphereSky: "string",
      hemisphereGround: "string",
      sunColor: "string",
      hemisphereIntensity: "number",
      sunIntensity: "number",
      sunOffset: ["number", "number", "number"],
      hemisphereFlashScale: "number",
      stormSkyBlend: "number",
      shadowBias: "number",
      shadowNormalBias: "number"
    },
    camera: {
      previewPortraitHeight: "number",
      playPortraitHeight: "number",
      previewPortraitOffsetX: "number",
      previewLandscapeOffsetX: "number",
      previewOffsetZ: "number",
      followOffsetZ: "number",
      previewFollowRate: "number",
      playFollowRate: "number",
      playLagDogLengths: "number",
      positionY: "number",
      positionOffsetZ: "number",
      lookOffsetZ: "number",
      near: "number",
      far: "number"
    },
    culling: {
      sceneryMargin: "number",
      animalMargin: "number"
    },
    introduction: {
      durationSeconds: "number",
      fadeInSeconds: "number",
      fadeOutSeconds: "number",
      initialScale: "number",
      scaleGrowth: "number",
      signHoldSeconds: "number",
      signFadeSeconds: "number"
    },
    effects: {
      celebrationParticles: "integer",
      celebrationLifeSeconds: "number",
      particleGravity: "number",
      maxBarkRings: "integer",
      barkSeconds: "number",
      barkExpansion: "number",
      barkOpacity: "number"
    },
    minimap: {
      viewDepth: "number"
    }
  },
  weather: {
    unlock: {
      sunOnlyThrough: "integer",
      rainLevel: "integer",
      heavyRainLevel: "integer",
      stormLevel: "integer"
    },
    selection: {
      earlySunCutoff: "number",
      rainCutoffs: ["number", "number"],
      heavyRainCutoffs: ["number", "number", "number"],
      stormCutoffs: ["number", "number", "number", "number"]
    },
    presets: {
      sun: {
        rainIntensity: "number",
        windIntensity: "number",
        severity: "number",
        cloudCoverage: "number",
        daylight: "number"
      },
      wind: {
        rainIntensity: "number",
        windIntensity: "number",
        severity: "number",
        cloudCoverage: "number",
        daylight: "number"
      },
      rain: {
        rainIntensity: "number",
        windIntensity: "number",
        severity: "number",
        cloudCoverage: "number",
        daylight: "number"
      },
      "heavy-rain": {
        rainIntensity: "number",
        windIntensity: "number",
        severity: "number",
        cloudCoverage: "number",
        daylight: "number"
      },
      storm: {
        rainIntensity: "number",
        windIntensity: "number",
        severity: "number",
        cloudCoverage: "number",
        daylight: "number"
      }
    },
    ambience: {
      windBase: "number",
      windScale: "number",
      rainParticles: "integer",
      wetButterflies: "integer",
      dryButterflies: "integer",
      birds: "integer",
      squirrels: "integer"
    },
    lightning: {
      startSeconds: "number",
      intervalSeconds: "number",
      thunderDelaySeconds: "number",
      flashSeconds: "number",
      flashStrength: "number"
    }
  },
  controls: {
    pointer: {
      joystickRangePixels: "number",
      joystickFullSpeedFraction: "number",
      joystickSpeedExponent: "number",
      tapMovementPixels: "number",
      doubleTapDistancePixels: "number",
      doubleTapMs: "number",
      compatibilityClickMs: "number"
    },
    frame: {
      maxDeltaSeconds: "number",
      mapIntervalSeconds: "number"
    },
    feedback: {
      barkVibrationMs: "number",
      toastMs: "number",
      modalFocusDelayMs: "number",
      urgentCountdownSeconds: "number"
    },
    tips: {
      cycleSeconds: "number",
      initialSeconds: "number"
    }
  },
  delivery: {
    campaign: {
      maximumLevelNumber: "integer"
    },
    reward: {
      base: "integer",
      perLevel: "integer"
    },
    countdown: {
      minimumSeconds: "number",
      maximumSeconds: "number",
      baseRobots: "integer",
      extraRobotsPerSecond: "integer",
      extraRouteSeconds: "number",
      journeyMetersPerStep: "number",
      journeySecondsPerStep: "number"
    },
    profile: {
      maximumPoints: "integer"
    }
  },
  progression: {
    upgrades: {
      speed: {
        costs: ["integer", "integer", "integer"],
        unlockLevels: ["integer", "integer", "integer"]
      },
      flock: {
        costs: ["integer", "integer", "integer"],
        unlockLevels: ["integer", "integer", "integer"]
      },
      drone: {
        costs: ["integer", "integer", "integer"],
        unlockLevels: ["integer", "integer", "integer"]
      },
      helper: {
        costs: ["integer", "integer", "integer"],
        unlockLevels: ["integer", "integer", "integer"]
      },
      bark: {
        costs: ["integer", "integer", "integer"],
        unlockLevels: ["integer", "integer", "integer"]
      },
      cohesion: {
        costs: ["integer", "integer", "integer"],
        unlockLevels: ["integer", "integer", "integer"]
      }
    },
    effects: {
      speedBoost: ["number", "number", "number", "number"],
      signalBoost: ["number", "number", "number", "number"],
      cohesionBoost: ["number", "number", "number", "number"],
      droneStrength: ["number", "number", "number", "number"],
      helperStrength: ["number", "number", "number", "number"],
      bark: {
        baseMultiplier: "number",
        tierOneBoost: "number",
        advancedMultiplier: "number",
        charges: ["integer", "integer", "integer", "integer"]
      }
    }
  }
});
const pointer$1 = { "joystickRangePixels": { "value": 84, "_comment": "Maximum visual thumb displacement in CSS pixels; full speed begins at joystickFullSpeedFraction of this radius.", "min": 1, "max": 200 }, "tapMovementPixels": { "value": 9, "_comment": "Movement beyond this distance cancels tap recognition; movement input itself has no dead zone.", "min": 0, "max": 100 }, "doubleTapDistancePixels": { "value": 42, "_comment": "Maximum distance between the two taps of a bark gesture.", "min": 1, "max": 200 }, "doubleTapMs": { "value": 330, "_comment": "Maximum elapsed time between taps of a bark gesture.", "min": 50, "max": 1e3 }, "compatibilityClickMs": { "value": 500, "_comment": "Suppress the click generated after a touch bark for this interval.", "min": 0, "max": 2e3 }, "joystickFullSpeedFraction": { "value": 0.9, "_comment": "Fraction of joystick radius at which movement reaches maximum speed; outer 10% remains at maximum.", "min": 0.01, "max": 1 }, "joystickSpeedExponent": { "value": 1.65, "_comment": "Raise normalized radial travel to this power to give slow and brisk walking more thumb travel.", "min": 1, "max": 4 } };
const frame$1 = { "maxDeltaSeconds": { "value": 0.05, "_comment": "Variable simulation frame-step cap; keep physics-sensitive changes under regression review.", "min": 1e-3, "max": 0.1 }, "mapIntervalSeconds": { "value": 0.1, "_comment": "Minimum time between minimap redraws.", "min": 0.01, "max": 2 } };
const feedback$1 = { "barkVibrationMs": { "value": 20, "_comment": "Device vibration duration when Pip barks.", "min": 0, "max": 1e3 }, "toastMs": { "value": 2800, "_comment": "Toast visibility duration.", "min": 100, "max": 3e4 }, "modalFocusDelayMs": { "value": 30, "_comment": "Delay before focusing the first button in an opened modal.", "min": 0, "max": 1e3 }, "urgentCountdownSeconds": { "value": 10, "_comment": "Delivery time remaining at which the countdown becomes urgent.", "min": 0, "max": 120 } };
const tips = { "cycleSeconds": { "value": 14, "_comment": "Dwell time for manually shown or later automatic tips.", "min": 0.1, "max": 120 }, "initialSeconds": { "value": 5, "_comment": "Dwell time of the first automatic tutorial tip.", "min": 0.1, "max": 120 } };
const settings$9 = {
  pointer: pointer$1,
  frame: frame$1,
  feedback: feedback$1,
  tips
};
const renderer$1 = { "renderScale": { "value": 0.5, "_comment": "Fraction of native viewport pixels used per dimension by the WebGL canvas.", "min": 0.25, "max": 1 }, "exposure": { "value": 1.05, "_comment": "ACES tone-mapping exposure.", "min": 0, "max": 5 }, "shadowMapSize": { "value": 1024, "_comment": "Square sun-shadow map size in pixels; use a power of two.", "min": 128, "max": 4096 }, "staticShadowMapSize": { "value": 4096, "_comment": "One per-meadow cached static shadow map. Power-of-two dimensions512–4096; full-world coverage trades distant fine-detail resolution for fixed texture allocation.", "min": 512, "max": 4096 }, "staticShadowDepthBias": { "value": 5e-3, "_comment": "World-space depth comparison tolerance for baked static shadows, converted to normalized depth after fitting the full-level shadow camera.", "min": 0, "max": 0.05 }, "fogNear": { "value": 95, "_comment": "Retained legacy fog near distance; distance fog is currently disabled.", "min": 0, "max": 1e3 }, "fogFar": { "value": 195, "_comment": "Retained legacy fog far distance; distance fog is currently disabled.", "min": 1, "max": 2e3 }, "environmentSaturation": { "value": 1.125, "_comment": "Environment-only saturation multiplier before tone mapping; actors and UI retain their original colors.", "min": 0, "max": 2 } };
const lighting = { "skyDay": { "value": "#bdd6df", "_comment": "Clear-day scene background color." }, "skyStorm": { "value": "#899da7", "_comment": "Storm sky color blended by cloud coverage." }, "hemisphereSky": { "value": "#eaf7ff", "_comment": "Upper hemisphere-light color." }, "hemisphereGround": { "value": "#536747", "_comment": "Lower hemisphere-light color." }, "sunColor": { "value": "#fff4dc", "_comment": "Directional sunlight color." }, "hemisphereIntensity": { "value": 1.25, "_comment": "Hemisphere intensity before daylight scaling.", "min": 0, "max": 10 }, "sunIntensity": { "value": 2.65, "_comment": "Sun intensity before daylight scaling.", "min": 0, "max": 10 }, "sunOffset": { "value": [-24, 33, 28], "_comment": "Sun offset in world XYZ; experimental33m vertical component preserves the mobile shadow submission budget over doubled terrain while retaining directional relief lighting.", "min": -100, "max": 100 }, "hemisphereFlashScale": { "value": 0.6, "_comment": "Hemisphere contribution from the shared lightning flash.", "min": 0, "max": 5 }, "stormSkyBlend": { "value": 0.5, "_comment": "Sky-color interpolation amount per unit of cloud coverage.", "min": 0, "max": 1 }, "shadowBias": { "value": -7e-4, "_comment": "Directional shadow depth bias.", "min": -0.1, "max": 0.1 }, "shadowNormalBias": { "value": 0.035, "_comment": "Directional shadow normal bias.", "min": 0, "max": 1 } };
const camera$1 = { "previewPortraitHeight": { "value": 50, "_comment": "Reference orthographic preview height for the former portrait framing.", "min": 1, "max": 200 }, "playPortraitHeight": { "value": 39, "_comment": "Reference orthographic gameplay height for the former portrait framing.", "min": 1, "max": 200 }, "previewPortraitOffsetX": { "value": 2, "_comment": "Preview center X offset from spawn in portrait.", "min": -100, "max": 100 }, "previewLandscapeOffsetX": { "value": 10, "_comment": "Preview center X offset from spawn in landscape.", "min": -100, "max": 100 }, "previewOffsetZ": { "value": 1, "_comment": "Preview center Z offset from spawn.", "min": -100, "max": 100 }, "followOffsetZ": { "value": 2, "_comment": "Gameplay center Z offset that cancels the ground look-at offset.", "min": -100, "max": 100 }, "previewFollowRate": { "value": 0.8, "_comment": "Preview center interpolation rate per second.", "min": 0.01, "max": 30 }, "playFollowRate": { "value": 7, "_comment": "Gameplay center exponential follow rate per second.", "min": 0.01, "max": 30 }, "playLagDogLengths": { "value": 2, "_comment": "Maximum gameplay camera lag measured in player dog body lengths.", "min": 0, "max": 4 }, "positionY": { "value": 27, "_comment": "Fixed camera world height above the ground datum; lowered 25% from 36 while preserving the target and orbit radius.", "min": 1, "max": 200 }, "positionOffsetZ": { "value": 37.08964057138412, "_comment": "Camera Z offset from the followed center: sqrt(36^2 + (29 - (-2))^2 - 27^2) - 2 preserves the original camera-to-target distance with lookOffsetZ -2.", "min": 1, "max": 200 }, "lookOffsetZ": { "value": -2, "_comment": "Ground look-at Z offset from the followed center.", "min": -100, "max": 100 }, "near": { "value": 0.1, "_comment": "Orthographic near clip distance.", "min": 1e-3, "max": 10 }, "far": { "value": 180, "_comment": "Orthographic far clip distance.", "min": 1, "max": 2e3 } };
const culling = { "sceneryMargin": { "value": 2, "_comment": "Extra sphere radius preserving scenery silhouettes and shadows.", "min": 0, "max": 20 }, "animalMargin": { "value": 3, "_comment": "Extra animal sphere radius preserving limbs and short shadows.", "min": 0, "max": 20 } };
const introduction = { "durationSeconds": { "value": 3, "_comment": "Gameplay level-title introduction duration.", "min": 0.1, "max": 30 }, "fadeInSeconds": { "value": 0.65, "_comment": "Level-title opacity fade-in duration.", "min": 1e-3, "max": 10 }, "fadeOutSeconds": { "value": 1.2, "_comment": "Level-title opacity fade-out duration.", "min": 1e-3, "max": 10 }, "initialScale": { "value": 0.72, "_comment": "Initial level-title scale.", "min": 0.1, "max": 3 }, "scaleGrowth": { "value": 0.48, "_comment": "Additional eased level-title scale during the introduction.", "min": 0, "max": 3 }, "signHoldSeconds": { "value": 4, "_comment": "How long the destination label remains fully visible during play.", "min": 0, "max": 60 }, "signFadeSeconds": { "value": 1.2, "_comment": "Destination label fade-out duration.", "min": 1e-3, "max": 30 } };
const effects$2 = { "celebrationParticles": { "value": 36, "_comment": "Particle count in one completion celebration.", "min": 0, "max": 500 }, "celebrationLifeSeconds": { "value": 1.8, "_comment": "Completion particle lifetime.", "min": 0.1, "max": 20 }, "particleGravity": { "value": 6, "_comment": "Completion particle downward acceleration.", "min": 0, "max": 100 }, "maxBarkRings": { "value": 4, "_comment": "Hard retained bark-ring cap for repeated input and QA.", "min": 1, "max": 64 }, "barkSeconds": { "value": 0.6, "_comment": "Bark-ring lifetime.", "min": 0.01, "max": 5 }, "barkExpansion": { "value": 6, "_comment": "Bark-ring radius growth over its lifetime.", "min": 0, "max": 30 }, "barkOpacity": { "value": 0.8, "_comment": "Initial bark-ring opacity.", "min": 0, "max": 1 } };
const minimap = { "viewDepth": { "value": 120, "_comment": "Maximum world depth represented by the scrolling minimap.", "min": 1, "max": 1e3 } };
const waterVegetation = { "bodyChance": { "value": 0.2, "_comment": "Independent seeded chance that a persistent water body has standing grass or reeds.", "min": 0, "max": 1 }, "maximumClumps": { "value": 30, "_comment": "Maximum vegetation clumps per selected water body.", "min": 0, "max": 64 }, "areaPerClump": { "value": 22, "_comment": "Water surface area in square world metres per target clump.", "min": 1, "max": 500 }, "edgeFalloffMeters": { "value": 1.2, "_comment": "Distance from bank clearance over which placement acceptance decays; smaller values favor banks more strongly.", "min": 0.05, "max": 10 }, "grassHeight": { "value": 0.65, "_comment": "Typical standing grass blade height above water in world metres, before seeded variation.", "min": 0.1, "max": 3 }, "reedHeight": { "value": 1, "_comment": "Typical reed stem height above water in world metres, before seeded variation.", "min": 0.1, "max": 4 }, "grassInteriorAcceptance": { "value": 0.25, "_comment": "Baseline acceptance for water grass away from banks; higher values broaden landward-to-center distance variation while preserving edge preference.", "min": 0, "max": 1 } };
const terrain$1 = { "groundSpacing": { "value": 1.2, "_comment": "Rolling ground grid spacing in world units; dense samples bound steep-bank interpolation while analytic gradient normals keep lighting smooth.", "min": 0.5, "max": 2 }, "surfaceSpacing": { "value": 1.9, "_comment": "Starting horizontal edge scale for terrain-following surfaces; adaptive shared-edge refinement adds detail where support curvature requires it.", "min": 0.4, "max": 2 }, "reliefLowBrightness": { "value": 0.88, "_comment": "Rolling surface brightness in channel lowlands; shared by grass and roads. Flat levels bypass this shading.", "min": 0.5, "max": 1 }, "reliefHighBrightness": { "value": 1.08, "_comment": "Rolling surface brightness at the highest pasture crests; smooth elevation blend preserves texture and existing weather effects.", "min": 1, "max": 1.3 } };
const presentationSettings = {
  renderer: renderer$1,
  lighting,
  camera: camera$1,
  culling,
  introduction,
  effects: effects$2,
  minimap,
  waterVegetation,
  terrain: terrain$1
};
function resolveConfig(document2, name = "configuration", contract) {
  const fail = (path, message) => {
    throw new TypeError(`${path}: ${message}`);
  };
  const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  function checkShape(node, expected, path) {
    if (!object(node)) fail(path, "expected a documented setting or namespace");
    if (typeof expected === "string" || Array.isArray(expected)) {
      if (!Object.hasOwn(node, "value")) fail(path, "required setting is missing value");
      const checkValue = (value, shape, valuePath) => {
        if (Array.isArray(shape)) {
          if (!Array.isArray(value) || value.length !== shape.length)
            fail(valuePath, `expected an array of length ${shape.length}`);
          value.forEach((item, index) => checkValue(item, shape[index], `${valuePath}[${index}]`));
        } else if (shape === "integer" ? !Number.isInteger(value) : typeof value !== shape)
          fail(valuePath, `expected ${shape}`);
      };
      checkValue(node.value, expected, path);
      return;
    }
    for (const key of Object.keys(expected)) {
      if (!Object.hasOwn(node, key)) fail(`${path}.${key}`, "required setting is missing");
      checkShape(node[key], expected[key], `${path}.${key}`);
    }
    for (const key of Object.keys(node)) if (!Object.hasOwn(expected, key)) fail(`${path}.${key}`, "unknown setting");
  }
  if (contract !== void 0) checkShape(document2, contract, name);
  function setting(node, path) {
    if (!object(node)) fail(path, "expected a setting descriptor or namespace");
    if (Object.hasOwn(node, "value")) {
      if (typeof node._comment !== "string" || !node._comment.trim()) fail(path, "requires a nonempty _comment");
      for (const key of Object.keys(node))
        if (!["value", "_comment", "min", "max"].includes(key)) fail(path, `unknown descriptor field ${key}`);
      for (const key of ["min", "max"])
        if (Object.hasOwn(node, key) && !Number.isFinite(node[key])) fail(path, `${key} must be finite`);
      if (node.min !== void 0 && node.max !== void 0 && node.min > node.max) fail(path, "min exceeds max");
      const bounded = node.min !== void 0 || node.max !== void 0;
      const copy = (value, indexPath) => {
        if (Array.isArray(value))
          return Object.freeze(value.map((item, index) => copy(item, `${indexPath}[${index}]`)));
        if (!["number", "string", "boolean"].includes(typeof value))
          fail(indexPath, "value must be a primitive or array of primitives");
        if (typeof value === "number") {
          if (!Number.isFinite(value)) fail(indexPath, "value must be finite");
          if (node.min !== void 0 && value < node.min) fail(indexPath, `value is below min ${node.min}`);
          if (node.max !== void 0 && value > node.max) fail(indexPath, `value exceeds max ${node.max}`);
        } else if (bounded) fail(indexPath, "numeric bounds require numeric values");
        return value;
      };
      return copy(node.value, path);
    }
    const entries = Object.entries(node);
    if (!entries.length) fail(path, "namespace must contain settings");
    if (entries.some(([key]) => key.startsWith("_") || ["min", "max"].includes(key)))
      fail(path, "descriptor is missing value");
    return Object.freeze(Object.fromEntries(entries.map(([key, value]) => [key, setting(value, `${path}.${key}`)])));
  }
  return setting(document2, name);
}
const camera = { "position": [0, 1.15, 7], "target": [0, 0.8, 0], "minimumSoloSpan": 3.05, "minimumCrewSpan": 6.1, "spanPerAspectRatio": 1.95 };
const sun = { "color": "#fff0d9", "intensity": 2.25, "position": [-3, 5, 4] };
const ambient = { "sky": "#f1f9ff", "ground": "#9a855d", "intensity": 2.1 };
const shadow = { "circle": [1, 28], "color": "#52744c", "opacity": 0.18, "width": 0.57, "length": 0.82 };
const staging = {
  camera,
  sun,
  ambient,
  shadow
};
const clips$1 = { "stand": { "blend": 0.38 }, "sit": { "duration": 3.8, "hold": [2, 5], "height": 0.22, "pitch": -0.53, "tailPitch": 0.55, "foreReach": 0.1, "hindReach": 0.18, "stanceWidth": 0.035 }, "playBow": { "duration": 2.15, "hold": [2, 5], "height": 0.177, "pitch": 0.49, "tailPitch": 0.29, "tailFlair": 0.15, "earRoll": 0.11, "foreReach": 0.052, "hindReach": -0.07, "aimGain": 2, "aimSmoothing": 0.085 }, "lie": { "duration": 4.4, "hold": [3, 8], "height": 0.4, "headPitch": 0.24, "foreReach": 0.075, "hindReach": 0.13, "stanceWidth": 0.035 }, "scratch": { "duration": 2.8, "hold": [1, 3], "frequency": 21, "headDrop": 0.09, "headBack": 0.16, "headYaw": 1.42, "headRoll": -0.46, "pawUp": -0.07, "pawUpAmplitude": 0.055, "pawForward": 0.62, "pawForwardAmplitude": 0.06, "pawOut": 0.1 }, "roll": { "duration": 3.45, "hold": [2, 5], "height": 0.255, "heightArc": 0.125, "foldThreshold": 0.7, "headDrop": 0.16, "headPitch": 0.94, "headYaw": 0.4, "earRoll": 0.23, "pawOut": 0.055, "pawDrop": -0.22, "foreReach": -0.09, "hindReach": 0.17, "pawPitch": 0.6 }, "walk": { "stride": 0.97, "rightOffset": 0.5, "foreOffset": 0.75, "stance": 0.63, "lift": 0.13, "bounce": 0.019 }, "gallop": { "stride": 2.4, "rightOffset": 0.09, "foreOffset": 0.5, "stance": 0.32, "foreLift": 0.28, "hindLift": 0.38, "bounce": 0.049, "extensionPhase": 0.4, "backScale": [-0.08, 0.18], "shoulderDrop": 0.11, "rockPitch": 0.085, "headDrop": 0.12, "headDipExtension": 0.06, "headForward": 0.105, "headPitch": 0.16, "jawPitch": 0.16, "tailPitch": 0.12, "earPitch": -0.18, "followThrough": -0.33, "blendStart": 0.42, "blendSpan": 0.58 }, "bark": { "jawBias": 0.55, "jawAmplitude": 0.45, "frequency": 22, "smoothing": 0.039, "headPitch": -0.3, "jawPitch": 0.73, "earPitch": 0.12 } };
const idle$1 = { "poseBlend": 0.52, "puppyHoldScale": 0.82, "adultDelay": 1.7, "puppyDelay": 0.75, "arrivalBowChance": 0.35, "headSwayFrequency": 1.7, "headSwayAmplitude": 0.07, "tailFrequency": { "adult": 5.6, "puppy": 9.8 }, "tailAmplitude": { "adult": 0.29, "puppy": 0.48 } };
const rig = { "height": 0.736, "footHeight": 0.074, "jawPitch": 0.045, "tailPitch": -0.12, "headPitchFollow": 0.66, "earBounce": 0.17, "earPhase": 0.29 };
const turn$1 = { "pivotStrideRate": 0.27, "normalizedRate": 4, "leanSpeed": 4, "leanAmount": 0.25, "headYaw": 0.44, "tailYaw": 0.17, "insideStride": 0.22 };
const contactRecovery$1 = { "duration": 0.105, "stanceAllowance": 0.23, "lift": 0.1 };
const preview$1 = { "walkOnSpeed": 5.8, "crewSpacing": 1.43, "offscreenMargin": 1.3, "startingHeading": 0.28, "standingHeadingBias": 0.29, "standingYawLimit": 0.5235987755982988, "turnSmoothing": 12, "walkHeadingThreshold": 0.2 };
const motion$1 = {
  clips: clips$1,
  idle: idle$1,
  rig,
  turn: turn$1,
  contactRecovery: contactRecovery$1,
  preview: preview$1
};
const material$1 = { "palette": { "coat": "#35353b", "cheek": "#49474a", "muzzle": "#757273", "cream": "#f4ede1", "eyeWhite": "#f4ede1", "ivory": "#dbd4c9", "brow": "#97918b", "leather": "#242225", "eye": "#41342e", "ear": "#786166", "tongue": "#c98889" } };
const coats = { "blonde-white": ["#b6894b", "#c7a465"], "brown-white": ["#875840", "#875840"], "auburn-white": ["#a7523b", "#9c4836"], "black-blonde": ["#35353b", "#49474a", "#c7a465"], "black-brown-white": ["#35353b", "#875840"], "blonde-auburn": ["#c7a465", "#b6894b", "#a7523b"], "brown-auburn": ["#875840", "#84553d", "#aa5a44"], "black-auburn-white": ["#35353b", "#a7523b"] };
const head$1 = { "pivot": [0, 0.245, 0.42] };
const tail = { "pivot": [0, 0.082, -0.54] };
const source = {
  material: material$1,
  coats,
  head: head$1,
  tail
};
const simulation$1 = { "maximumStepSeconds": { "value": 0.1, "_comment": "Maximum accepted simulation or saved-roaming step in seconds.", "min": 1e-3, "max": 0.25 }, "dogIdleWanderSeconds": { "value": 60, "_comment": "Seconds with released controls before Pip may take a short idle walk.", "min": 1, "max": 600 }, "dogSocialRadius": { "value": 8, "_comment": "Distance at which livestock and idle dogs can socialize (world units).", "min": 3, "max": 24 }, "dogSpeed": { "value": 8.8, "_comment": "Base Pip running speed in world units per second before upgrades.", "min": 0, "max": 30 }, "dogPivotRate": { "value": 12, "_comment": "Maximum Pip turning rate near standstill, in radians per second.", "min": 0.1, "max": 24 }, "dogRunTurnRate": { "value": 8, "_comment": "Maximum Pip turning rate at base running speed and above, in radians per second.", "min": 0.1, "max": 24 }, "dogTurnBraking": { "value": 30, "_comment": "Maximum speed lost per second while turning sharply at a held stick magnitude, in world units per second squared.", "min": 1, "max": 100 }, "buddyBodyScale": { "value": 0.82, "_comment": "Buddy's body size relative to Pip for rendering and idle livestock spacing.", "min": 0.5, "max": 2 }, "buddySpeedFraction": { "value": 0.94, "_comment": "Buddy's maximum ground speed as a fraction of Pip's base speed. Turbo paws upgrades Pip alone.", "min": 0, "max": 0.99 }, "dogRadius": { "value": 0.62, "_comment": "Pip collision radius in world units; preserve generated passage clearance.", "min": 0.1, "max": 1 }, "signalRadius": { "value": 7.6, "_comment": "Base player herding signal radius in world units.", "min": 0, "max": 30 }, "barkRadiusBoost": { "value": 3.3, "_comment": "Additional herding radius during an active Pip bark in world units.", "min": 0, "max": 20 }, "pressureExponent": { "value": 0.65, "_comment": "Falloff exponent on normalized player signal proximity.", "min": 0.01, "max": 4 }, "signalStrength": { "value": 5.2, "_comment": "Outward herd velocity contribution at full player pressure.", "min": 0, "max": 20 }, "sheepSpeed": { "value": 4.2, "_comment": "Maximum ordinary sheep speed in world units per second.", "min": 0, "max": 20 }, "cowSpeed": { "value": 3.3, "_comment": "Maximum ordinary cow speed in world units per second.", "min": 0, "max": 20 }, "boltSpeed": { "value": 6, "_comment": "Maximum bolting speed and safe bolt target reach basis.", "min": 0, "max": 30 }, "homeSpeed": { "value": 0.75, "_comment": "Maximum settled wandering-home speed in world units per second.", "min": 0, "max": 5 }, "sheepResponse": { "value": 5.5, "_comment": "Sheep velocity smoothing response per second.", "min": 0.01, "max": 30 }, "cowResponse": { "value": 3.5, "_comment": "Cow velocity smoothing response per second.", "min": 0.01, "max": 30 }, "holdResponse": { "value": 12, "_comment": "Velocity smoothing response while held by a companion per second.", "min": 0.01, "max": 50 }, "neighborRadius": { "value": 18, "_comment": "Visible neighbor search radius within one connected flock.", "min": 0, "max": 50 }, "cohesionDistance": { "value": 2.6, "_comment": "Neighbor-center distance in world units before cohesion begins.", "min": 0, "max": 10 }, "cohesionStrength": { "value": 0.7, "_comment": "Multiplier on connected-flock cohesion force.", "min": 0, "max": 3 }, "alignmentStrength": { "value": 0.45, "_comment": "Visible neighbors average velocity fraction applied as alignment.", "min": 0, "max": 2 }, "admissionAttendance": { "value": 12, "_comment": "Player attendance distance beyond destination radius in world units.", "min": 0, "max": 30 } };
const bark$3 = { "cooldownSeconds": { "value": 2.1, "_comment": "Gameplay seconds to refill all charges after the final bark charge.", "min": 0.01, "max": 30 }, "durationSeconds": { "value": 0.65, "_comment": "Gameplay seconds of sustained pressure for each accepted bark.", "min": 0.01, "max": 5 } };
const body = { "sheepRadius": { "value": 0.55, "_comment": "Sheep physical clearance radius in world units.", "min": 0.1, "max": 1 }, "cowRadius": { "value": 0.78, "_comment": "Base cow clearance radius before its discrete size multiplier.", "min": 0.1, "max": 1.2 } };
const companions = { "clusterSeconds": { "value": 0.25, "_comment": "Seconds between main-herd reclustering with unchanged membership.", "min": 0.01, "max": 2 }, "attendanceRadius": { "value": 18, "_comment": "Maximum clear Pip distance sustaining companion assistance.", "min": 0, "max": 50 }, "resumeRadius": { "value": 12, "_comment": "Pip distance below which a holding companion assists again.", "min": 0, "max": 50 }, "initialRadius": { "value": 14, "_comment": "Initial distance threshold for assistance versus holding.", "min": 0, "max": 50 }, "droneSpeed": { "value": 6, "_comment": "Airborne helper centroid travel speed in world units per second.", "min": 0, "max": 30 } };
const saved = { "reservationSeconds": { "value": 32, "_comment": "Saved-animal interior patch reservation duration in seconds.", "min": 1, "max": 120 }, "patchSpacing": { "value": 2.3, "_comment": "Interior resting patch candidate grid spacing in world units.", "min": 0.1, "max": 10 }, "maximumSpeed": { "value": 0.65, "_comment": "Maximum saved-animal drift speed in world units per second.", "min": 0, "max": 5 } };
const wander$1 = { "checkRange": { "value": [5, 8], "_comment": "Minimum/maximum independent wander opportunity interval in seconds.", "min": 0.01, "max": 60 }, "cohortFraction": { "value": 0.2, "_comment": "Eligible fraction of unsaved animals rounded down.", "min": 0, "max": 1 }, "unlockIndex": { "value": 7, "_comment": "Zero-based index at which ordinary wandering starts.", "min": 0, "max": 99 }, "boltUnlockIndex": { "value": 16, "_comment": "Zero-based index at which eligible wandering may bolt.", "min": 0, "max": 99 }, "middleLevel": { "value": 40, "_comment": "Public-level boundary used by middle wandering tuning.", "min": 1, "max": 100 }, "lateLevel": { "value": 70, "_comment": "Public-level boundary used by late wandering tuning.", "min": 1, "max": 100 }, "wanderChance": { "value": [0.33, 0.2, 0.25], "_comment": "Early/middle/late success chance preserving existing strict comparisons.", "min": 0, "max": 1 }, "boltChance": { "value": [0.1, 0.2], "_comment": "Early/late conditional bolt chance for a successful opportunity.", "min": 0, "max": 1 }, "boltDurationEarly": { "value": [3, 5], "_comment": "Early minimum/maximum bolt duration in seconds.", "min": 0.01, "max": 60 }, "boltDurationMiddle": { "value": [4, 6], "_comment": "Middle minimum/maximum bolt duration in seconds.", "min": 0.01, "max": 60 }, "boltDurationLate": { "value": [5, 10], "_comment": "Late minimum/maximum bolt duration in seconds.", "min": 0.01, "max": 60 }, "ordinarySeconds": { "value": 2.5, "_comment": "Ordinary non-bolting wandering duration in seconds.", "min": 0.01, "max": 60 }, "ordinaryDistance": { "value": [4, 7], "_comment": "Minimum/maximum ordinary target reach in world units.", "min": 0.01, "max": 50 } };
const settings$8 = {
  simulation: simulation$1,
  bark: bark$3,
  body,
  companions,
  saved,
  wander: wander$1
};
const GAMEPLAY$6 = resolveConfig(settings$8, "gameplay", CONFIG_CONTRACTS.gameplay);
const DOG_SOCIAL_RADIUS = GAMEPLAY$6.simulation.dogSocialRadius;
const BUDDY_BODY_SCALE = GAMEPLAY$6.simulation.buddyBodyScale;
const { clips, idle, rig: rest, turn: turning, contactRecovery } = motion$1;
const { stand, sit: sitPose, playBow, lie, scratch: scratchPose, roll: rollPose, walk: walk$3, gallop, bark: bark$2 } = clips;
const clamp$d = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const mix$1 = (a, b, w) => a + (b - a) * w;
const smooth$2 = (x) => {
  const u = clamp$d(x);
  return u * u * (3 - 2 * u);
};
const follow = (value, target2, dt, tau2) => mix$1(value, target2, -Math.expm1(-dt / tau2));
const STAND = -1, SIT = 0, BOW = 1, LIE = 2, SCRATCH = 3, ROLL = 4;
const idleClips = [sitPose, playBow, lie, scratchPose, rollPose];
const poseBlend = idle.poseBlend;
const moveBlend = stand.blend;
const tau = Math.PI * 2;
const strideLengthAt = (run) => mix$1(walk$3.stride, gallop.stride, run);
function createPipMotionState(puppy = false, random = null) {
  return {
    puppy,
    time: 0,
    previous: null,
    speed: 0,
    localSpeed: 0,
    turnRate: 0,
    stride: 0,
    effort: 0,
    run: 0,
    idle: 0,
    poseIndex: STAND,
    poseWeights: idleClips.map(() => 0),
    blendFrom: idleClips.map(() => 0),
    blendTime: moveBlend,
    poseTime: 0,
    poseDuration: 0,
    bowReturn: STAND,
    bowYaw: 0,
    idleWeight: 0,
    nearAnimal: false,
    nearbyAnimals: /* @__PURE__ */ new Set(),
    random,
    randomSeed: puppy ? 2229368109 : 2654435769,
    bark: 0,
    barkTime: 0,
    barking: false
  };
}
function idleRandom(state) {
  if (state.random) return state.random();
  let seed = state.randomSeed;
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  state.randomSeed = seed >>> 0;
  return state.randomSeed / 4294967296;
}
function startPose(state, pose, bowReturn = STAND) {
  for (let i = 0; i < state.poseWeights.length; i++) state.blendFrom[i] = state.poseWeights[i];
  state.poseIndex = pose;
  state.blendTime = 0;
  state.poseTime = 0;
  state.poseDuration = 0;
  state.bowReturn = bowReturn;
  if (pose === STAND) return;
  const clip = idleClips[pose];
  const [min, max] = clip.hold;
  state.poseDuration = clip.duration * (state.puppy ? idle.puppyHoldScale : 1) * mix$1(min, max, idleRandom(state));
}
function nextIdlePose(state) {
  if (state.poseIndex === SCRATCH) return SIT;
  if (state.poseIndex === BOW && state.bowReturn !== STAND) return state.bowReturn;
  const poses = [SIT, LIE, ROLL];
  if (state.nearAnimal) poses.push(BOW);
  if (state.poseIndex === SIT) poses.push(SCRATCH);
  const choices = poses.filter((pose) => pose !== state.poseIndex);
  return choices[Math.floor(idleRandom(state) * choices.length)];
}
function updateIdle(state, sample, dt, activity) {
  const nearbyAnimals = sample.nearbyAnimals;
  const nearAnimal = nearbyAnimals ? nearbyAnimals.length > 0 : sample.nearAnimal === true;
  const arrived = nearbyAnimals ? nearbyAnimals.some((id) => !state.nearbyAnimals.has(id)) : nearAnimal && !state.nearAnimal;
  state.nearAnimal = nearAnimal;
  state.nearbyAnimals.clear();
  if (nearbyAnimals) {
    for (const id of nearbyAnimals) state.nearbyAnimals.add(id);
  }
  const pose = state.poseIndex;
  if (activity > 0.12 || sample.barking || sample.suppressIdlePoses) {
    state.idle = 0;
    if (pose !== STAND) startPose(state, STAND);
  } else if (pose === STAND) {
    if (state.blendTime >= moveBlend) state.idle += dt;
    if (state.idle > (state.puppy ? idle.puppyDelay : idle.adultDelay))
      startPose(state, state.puppy && nearAnimal && idleRandom(state) < idle.arrivalBowChance ? BOW : SIT);
  } else if (pose === BOW && !nearAnimal) {
    startPose(state, nextIdlePose(state));
  } else if (arrived && (pose === SIT || pose === LIE) && state.poseWeights[SCRATCH] === 0) {
    if (idleRandom(state) < idle.arrivalBowChance) startPose(state, BOW, pose === SIT ? LIE : SIT);
  }
  const duration = state.poseIndex === STAND ? moveBlend : poseBlend;
  if (state.blendTime < duration) {
    const previousTime = state.blendTime;
    state.blendTime = Math.min(previousTime + dt, duration);
    const weight = smooth$2(state.blendTime / duration);
    state.idleWeight = 0;
    for (let i = 0; i < state.poseWeights.length; i++) {
      state.poseWeights[i] = mix$1(state.blendFrom[i], i === state.poseIndex ? 1 : 0, weight);
      state.idleWeight += state.poseWeights[i];
    }
    dt -= state.blendTime - previousTime;
  }
  if (state.poseIndex === STAND) return;
  state.poseTime += dt;
  if (state.poseTime >= state.poseDuration) startPose(state, nextIdlePose(state));
}
function updatePipMotion(state, sample, dt, modelScale = state.puppy ? BUDDY_BODY_SCALE : 1) {
  if (!(dt > 0) || !Number.isFinite(dt)) return state;
  const { x, z, heading = Math.PI / 2 } = sample;
  const speed = Math.hypot(sample.vx || 0, sample.vz || 0);
  const prev = state.previous;
  if (prev && Math.hypot(x - prev.x, z - prev.z) > 3) {
    const { random, randomSeed } = state;
    Object.assign(state, createPipMotionState(state.puppy, random), { randomSeed });
    state.previous = { x, z, heading };
    return state;
  }
  const delta = heading - (prev?.heading ?? heading);
  const rate = Math.atan2(Math.sin(delta), Math.cos(delta)) / dt;
  state.turnRate = follow(state.turnRate, clamp$d(rate, -9, 9), dt, 0.075);
  state.speed = follow(state.speed, speed, dt, 0.085);
  const pivotSpeed = Math.abs(state.turnRate) * turning.pivotStrideRate;
  const gaitSpeed = Math.max(speed, state.speed);
  state.localSpeed = gaitSpeed / modelScale;
  const activity = state.localSpeed + pivotSpeed;
  state.effort = smooth$2(activity / 0.65);
  const runSpeed = GAMEPLAY$6.simulation.dogSpeed * (state.puppy ? GAMEPLAY$6.simulation.buddySpeedFraction : 1);
  state.run = smooth$2((gaitSpeed / runSpeed - gallop.blendStart) / gallop.blendSpan);
  const strideLength = strideLengthAt(state.run);
  state.stride = (state.stride + dt * activity / strideLength) % 1;
  state.time += dt;
  updateIdle(state, sample, dt, activity);
  const bowHeading = sample.bowHeading;
  const deltaToAnimal = Number.isFinite(bowHeading) ? bowHeading - heading : state.bowYaw;
  const facing = Math.atan2(Math.sin(deltaToAnimal), Math.cos(deltaToAnimal));
  const visualTurn = state.poseWeights[BOW] > 0 ? facing * smooth$2(state.poseWeights[BOW] * playBow.aimGain) : 0;
  const visualDelta = visualTurn - state.bowYaw;
  state.bowYaw += Math.atan2(Math.sin(visualDelta), Math.cos(visualDelta)) * -Math.expm1(-dt / playBow.aimSmoothing);
  if (sample.barking && !state.barking) state.barkTime = 0;
  if (sample.barking) state.barkTime += dt;
  state.barking = Boolean(sample.barking);
  const jaw = sample.barking ? bark$2.jawBias + bark$2.jawAmplitude * Math.sin(state.barkTime * bark$2.frequency) : 0;
  state.bark = follow(state.bark, jaw, dt, bark$2.smoothing);
  state.previous ??= {};
  state.previous.x = x;
  state.previous.z = z;
  state.previous.heading = heading;
  return state;
}
const target = new Vector3();
const inverse = new Quaternion();
const tuckedPaw = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), rollPose.pawPitch);
const hip = new Vector3();
const rootInverse = new Matrix4();
const localMatrix = new Matrix4();
const skinVertex = new Vector3();
function groundRoll(dog2, rig2) {
  const skin = dog2.userData.skin;
  if (skin) {
    dog2.updateWorldMatrix(true, false);
    dog2.updateMatrixWorld(true);
    const e = localMatrix.copy(dog2.matrixWorld).invert().multiply(skin.matrixWorld).elements;
    let lowest2 = Infinity;
    for (let i = 0; i < skin.geometry.attributes.position.count; i++) {
      const p = skin.getVertexPosition(i, skinVertex);
      lowest2 = Math.min(lowest2, e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13]);
    }
    rig2.position.y -= lowest2;
    return;
  }
  rig2.updateWorldMatrix(true, true);
  rootInverse.copy(dog2.matrixWorld).invert();
  let lowest = Infinity;
  rig2.traverse((joint) => {
    if (!joint.isMesh) return;
    const e = localMatrix.multiplyMatrices(rootInverse, joint.matrixWorld).elements;
    const p = joint.geometry.attributes.position;
    for (let i = 0; i < p.count; i++)
      lowest = Math.min(lowest, e[1] * p.getX(i) + e[5] * p.getY(i) + e[9] * p.getZ(i) + e[13]);
  });
  rig2.position.y -= lowest;
}
function holdContact(leg, motion2, scale, inStance, swing) {
  const foot = leg.target;
  if (!motion2.previous || motion2.effort < 0.05 && leg.liftOff == null || motion2.time === 0 || motion2.idleWeight > 0.01) {
    leg.planted = false;
    leg.liftOff = null;
    leg.release.set(0, 0);
    return;
  }
  const { x, z, heading } = motion2.previous;
  const sin = Math.sin(heading), cos = Math.cos(heading);
  if (leg.liftOff != null && motion2.time - leg.liftOff >= contactRecovery.duration) leg.liftOff = null;
  if (inStance && !leg.planted && leg.liftOff == null) {
    leg.anchor.set(x + (foot.x * cos + foot.z * sin) * scale, z + (foot.z * cos - foot.x * sin) * scale);
  }
  if (inStance || leg.liftOff != null) {
    const dx = (leg.anchor.x - x) / scale, dz = (leg.anchor.y - z) / scale;
    leg.release.set(dx * cos - dz * sin - foot.x, dx * sin + dz * cos - foot.z);
    if (leg.planted && leg.release.lengthSq() > contactRecovery.stanceAllowance ** 2) leg.liftOff = leg.contactTime;
    if (leg.liftOff != null) {
      const progress = clamp$d((motion2.time - leg.liftOff) / contactRecovery.duration);
      const carry = 1 - smooth$2(progress);
      foot.x += carry * leg.release.x;
      foot.z += carry * leg.release.y;
      foot.y += contactRecovery.lift * Math.sin(Math.PI * progress);
      leg.release.set(0, 0);
      leg.planted = false;
      return;
    }
    leg.contactTime = motion2.time;
  }
  const weight = inStance ? 1 : 1 - smooth$2(swing);
  foot.x += leg.release.x * weight;
  foot.z += leg.release.y * weight;
  leg.planted = inStance;
}
function plantLeg(leg, x, y, z, rig2, fold, scratch, scratchBeat) {
  target.set(x, y, z).sub(rig2.position).applyQuaternion(inverse).sub(leg.upper.position);
  target.x = mix$1(target.x, leg.side * rollPose.pawOut, fold);
  target.y = mix$1(target.y, rollPose.pawDrop, fold);
  target.z = mix$1(target.z, leg.fore ? rollPose.foreReach : rollPose.hindReach, fold);
  if (!leg.fore && leg.side > 0) {
    target.y = mix$1(target.y, scratchPose.pawUp + scratchPose.pawUpAmplitude * scratchBeat, scratch);
    target.z = mix$1(target.z, scratchPose.pawForward + scratchPose.pawForwardAmplitude * scratchBeat, scratch);
    target.x += scratch * scratchPose.pawOut;
  }
  const down = Math.hypot(target.x, target.y);
  const distance2 = clamp$d(Math.hypot(down, target.z), 0.025, leg.upperLength + leg.lowerLength - 1e-4);
  const bend = (leg.fore ? 1 : -1) * Math.acos(clamp$d(distance2 / (2 * leg.upperLength), -1, 1));
  leg.upper.rotation.order = "ZXY";
  leg.upper.rotation.z = Math.atan2(target.x, -target.y);
  leg.upper.rotation.x = -Math.atan2(target.z, down) + bend;
  leg.lower.rotation.x = -2 * bend;
  leg.paw.quaternion.copy(rig2.quaternion).multiply(leg.upper.quaternion).multiply(leg.lower.quaternion).invert().slerp(tuckedPaw, fold);
}
function applyDogPose(dog2) {
  const s = dog2.userData.motion;
  const { rig: rig2, body: body2, head: head2, jaw, tail: tail2, ears, legs } = dog2.userData.parts;
  const [seated, bow, lay, scratch, roll2] = s.poseWeights;
  const sit = seated + scratch;
  const fold = smooth$2(roll2 / rollPose.foldThreshold);
  const beat = s.stride * tau, scratchBeat = Math.sin(s.time * scratchPose.frequency);
  const turn2 = clamp$d(s.turnRate / turning.normalizedRate, -1, 1);
  const lean = -turn2 * smooth$2(s.speed / turning.leanSpeed) * turning.leanAmount;
  const bounce = s.effort * (walk$3.bounce * Math.cos(2 * beat) + s.run * gallop.bounce * Math.sin(beat));
  const extension = (1 + Math.cos(beat - tau * gallop.extensionPhase)) / 2;
  const backLength = 1 + s.run * mix$1(...gallop.backScale, extension);
  body2.scale.z = backLength;
  tail2.position.z = source.tail.pivot[2] * backLength;
  rig2.position.y = rest.height + bounce - gallop.shoulderDrop * s.run - sit * sitPose.height - lay * lie.height - bow * playBow.height - rollPose.height * roll2 - rollPose.heightArc * Math.sin(Math.PI * roll2) ** 2;
  rig2.rotation.set(
    sitPose.pitch * sit + playBow.pitch * bow + gallop.rockPitch * s.run * Math.sin(beat),
    0,
    lean + roll2 * Math.PI
  );
  head2.position.set(
    source.head.pivot[0],
    source.head.pivot[1] - s.run * (gallop.headDrop + gallop.headDipExtension * extension) - roll2 * rollPose.headDrop - scratch * scratchPose.headDrop,
    source.head.pivot[2] * backLength + gallop.headForward * s.run - scratch * scratchPose.headBack
  );
  head2.rotation.set(
    -rig2.rotation.x * rest.headPitchFollow + gallop.headPitch * s.run + bark$2.headPitch * s.bark + lie.headPitch * lay + rollPose.headPitch * fold,
    turn2 * turning.headYaw + scratchPose.headYaw * scratch + rollPose.headYaw * roll2,
    scratchPose.headRoll * scratch + idle.headSwayAmplitude * Math.sin(s.time * idle.headSwayFrequency) * (1 - s.effort)
  );
  jaw.rotation.x = rest.jawPitch + s.bark * bark$2.jawPitch + s.run * gallop.jawPitch;
  const wag = Math.sin(s.time * (s.puppy ? idle.tailFrequency.puppy : idle.tailFrequency.adult));
  tail2.rotation.set(
    rest.tailPitch + sitPose.tailPitch * sit + playBow.tailPitch * bow + gallop.tailPitch * s.run + playBow.tailFlair * wag * bow,
    wag * (s.puppy ? idle.tailAmplitude.puppy : idle.tailAmplitude.adult) + turn2 * turning.tailYaw,
    0
  );
  ears.forEach((ear, i) => {
    ear.rotation.x = gallop.earPitch * s.run + rest.earBounce * s.effort * Math.sin(beat + i * rest.earPhase) + bark$2.earPitch * s.bark;
    ear.rotation.z = (i ? -1 : 1) * (playBow.earRoll * bow + rollPose.earRoll * fold);
  });
  inverse.copy(rig2.quaternion).invert();
  for (const leg of legs) {
    leg.upper.position.z = leg.restZ * backLength;
    const left = leg.side < 0;
    const walkOffset = (left ? 0 : walk$3.rightOffset) + (leg.fore ? walk$3.foreOffset : 0);
    const gallopOffset = (leg.fore ? gallop.foreOffset : 0) + (left ? 0 : gallop.rightOffset);
    const phaseDelta = gallopOffset - walkOffset;
    const offset = walkOffset + s.run * (phaseDelta - Math.round(phaseDelta));
    const phase = (s.stride + offset + 2) % 1;
    const stance = mix$1(walk$3.stance, gallop.stance, s.run);
    const swing = clamp$d((phase - stance) / (1 - stance));
    const travel = s.localSpeed - leg.side * turning.insideStride * s.turnRate;
    const activity = Math.max(0.01, s.localSpeed + Math.abs(s.turnRate) * turning.pivotStrideRate);
    const strideRatio = clamp$d(travel / activity, -1, 1.4);
    const stanceTravel = strideLengthAt(s.run) * stance * s.effort;
    const placement = stanceTravel * (phase < stance ? 0.5 - phase / stance : smooth$2(swing) - 0.5);
    const footX = leg.upper.position.x + placement * leg.upper.position.z * s.turnRate / activity;
    const arc = Math.sin(Math.PI * swing);
    const followThrough = gallop.followThrough * Math.sin(tau * swing) * s.run * s.effort;
    const footZ = leg.upper.position.z + (placement + followThrough) * strideRatio + (leg.fore ? sitPose.foreReach * sit + lie.foreReach * lay + playBow.foreReach * bow : sitPose.hindReach * sit + lie.hindReach * lay + playBow.hindReach * bow);
    const lift = arc * arc * s.effort * mix$1(walk$3.lift, leg.fore ? gallop.foreLift : gallop.hindLift, s.run);
    const foot = leg.target.set(
      footX + leg.side * (lie.stanceWidth * lay + sitPose.stanceWidth * sit),
      rest.footHeight + lift,
      footZ
    );
    holdContact(leg, s, dog2.scale.x, phase < stance, swing);
    if (s.effort > 0 && !fold) {
      hip.copy(leg.upper.position).applyQuaternion(rig2.quaternion);
      const span = (leg.upperLength + leg.lowerLength - 2e-4) ** 2;
      const vertical = Math.sqrt(Math.max(0, span - (foot.x - hip.x) ** 2 - (foot.z - hip.z) ** 2));
      rig2.position.y = Math.min(rig2.position.y, foot.y + vertical - hip.y);
    }
  }
  for (const leg of legs) {
    const { x, y, z } = leg.target;
    plantLeg(leg, x, y, z, rig2, fold, scratch, scratchBeat);
  }
  if (roll2 > 0) groundRoll(dog2, rig2);
}
function updatePipPose(dog2, sample, dt) {
  if (!(dt > 0) || !Number.isFinite(dt)) return;
  updatePipMotion(dog2.userData.motion, sample, dt, dog2.scale.x);
  applyDogPose(dog2);
}
const PATCH_KEY = "flockTsl";
const shared = /* @__PURE__ */ new Map();
function addMaterialPatch(material2, patch) {
  const patches = material2.userData[PATCH_KEY] ??= [];
  if (!patches.some((p) => p.name === patch.name)) patches.push(patch);
  return material2;
}
const materialPatches = (material2) => material2.userData?.[PATCH_KEY] ?? [];
function registerShared(name, value) {
  shared.set(name, value);
  return value;
}
function getShared(name) {
  if (!shared.has(name)) throw new Error(`Shared shader resource "${name}" is not registered`);
  return shared.get(name);
}
const hasShared = (name) => shared.has(name);
const slotMeadows$1 = [1, 20, 40];
const slotBoltPrices = [0, 600, 850];
const training = { "dogs": { "buddy": [[2, 3], [1, 3], [1, 3], [1, 3]], "pip": [[2, 4], [1, 3], [2, 4], [1, 5]], "dog-3": [[2, 5], [2, 4], [1, 3], [1, 3]], "dog-4": [[2, 3], [3, 4], [2, 4], [1, 3]], "dog-5": [[2, 4], [1, 3], [1, 3], [3, 5]], "dog-6": [[3, 5], [2, 5], [1, 3], [1, 3]], "dog-7": [[2, 3], [1, 3], [3, 5], [2, 4]], "dog-8": [[2, 4], [3, 5], [1, 3], [1, 4]], "dog-9": [[3, 4], [1, 3], [2, 4], [2, 5]], "dog-10": [[2, 3], [2, 4], [3, 5], [3, 4]] }, "advanced": { "costs": [360, 500], "unlockLevels": [24, 35] }, "maxSpeed": [4.4, 6.2, 8.8, 12.3, 12.9, 13.5, 14.1, 14.7], "advancedSignalBoost": [5, 6, 7, 8], "advancedBarkBonus": [0.12, 0.24, 0.36, 0.48], "turnMultiplier": [1, 1.2, 1.45, 1.75, 1.88, 2, 2.12, 2.24], "agility": { "costs": [80, 130, 210], "unlockLevels": [3, 7, 12] } };
const dogs = [{ "id": "buddy", "model": "buddy", "name": "Buddy", "coat": "buddy-original", "meadow": 1, "cost": null }, { "id": "pip", "model": "pip", "name": "Pip", "coat": "black-white", "meadow": 3, "cost": 100, "once": true }, { "id": "dog-3", "name": "Daisy", "model": "pip", "coat": "blonde-white", "meadow": 10, "cost": 600 }, { "id": "dog-4", "name": "Cooper", "model": "buddy", "coat": "brown-white", "meadow": 15, "cost": 800 }, { "id": "dog-5", "name": "Ruby", "model": "pip", "coat": "auburn-white", "meadow": 20, "cost": 1e3 }, { "id": "dog-6", "name": "Scout", "model": "buddy", "coat": "black-blonde", "meadow": 25, "cost": 1200 }, { "id": "dog-7", "name": "Clover", "model": "pip", "coat": "black-brown-white", "meadow": 30, "cost": 1400 }, { "id": "dog-8", "name": "Maple", "model": "buddy", "coat": "blonde-auburn", "meadow": 35, "cost": 1600 }, { "id": "dog-9", "name": "Rusty", "model": "pip", "coat": "brown-auburn", "meadow": 40, "cost": 1800 }, { "id": "dog-10", "name": "Rosie", "model": "buddy", "coat": "black-auburn-white", "meadow": 45, "cost": 2e3 }];
const settings$7 = {
  slotMeadows: slotMeadows$1,
  slotBoltPrices,
  training,
  dogs
};
const catalog$2 = new Map(settings$7.dogs.map((entry) => [entry.id, entry]));
const assetId = (dog2, variant) => `dog-${dog2.catalogId ?? dog2.model ?? "pip"}-${variant}`;
function loadDogModels(dogs2, variant = "gameplay") {
  const ids = new Set(dogs2.map((dog2) => assetId(dog2, variant)));
  const requests = [...ids].map(ensureModelAsset).filter(Boolean);
  if (requests.length) return Promise.all(requests);
}
const palette = Object.fromEntries(
  Object.entries(source.material.palette).map(([name, color]) => [name, new Color(color)])
);
function coatPalette(coat) {
  const colors = source.coats[coat];
  if (!colors) return palette;
  const [base, patch, light] = colors.map((color) => new Color(color));
  return {
    ...palette,
    coat: base,
    cheek: patch,
    muzzle: light ?? palette.cream,
    brow: patch,
    cream: light ?? palette.cream,
    ivory: light ?? palette.ivory
  };
}
function legMotion(upper, lower, paw, side, fore) {
  return {
    upper,
    lower,
    paw,
    restZ: upper.position.z,
    upperLength: -lower.position.y,
    lowerLength: -paw.position.y,
    side,
    fore,
    target: new Vector3(),
    planted: false,
    anchor: new Vector2(),
    release: new Vector2()
  };
}
function applyCoatVariation(material2, from, to) {
  const coatMatrix = (coat) => {
    const colors = coatPalette(coat);
    return new Matrix3().fromArray(
      ["coat", "cheek", "cream"].flatMap((key) => colors[key].clone().convertLinearToSRGB().toArray())
    );
  };
  const original = coatMatrix(from);
  const changed = coatMatrix(to);
  material2.onBeforeCompile = (shader) => {
    shader.uniforms.dogCoatFrom = { value: original };
    shader.uniforms.dogCoatTo = { value: changed };
    shader.vertexShader = `#ifndef USE_UV1
       attribute vec2 uv1;
       #endif
       #ifndef USE_UV2
       attribute vec2 uv2;
       #endif
       varying vec3 vDogCoatMask;
` + shader.vertexShader.replace(
      "#include <color_vertex>",
      "#include <color_vertex>\nvDogCoatMask = vec3(uv1, uv2.x);"
    );
    shader.fragmentShader = "uniform mat3 dogCoatFrom, dogCoatTo; varying vec3 vDogCoatMask;\n" + shader.fragmentShader.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
         // Match the baked atlas blend in sRGB, then transfer the shade in linear light.
         float coverage = dot(vDogCoatMask, vec3(1.0));
         vec3 coatWeights = vDogCoatMask / max(coverage, 0.00001);
         vec3 originalCoat = sRGBTransferEOTF(vec4(dogCoatFrom * coatWeights, 1.0)).rgb;
         vec3 changedCoat = sRGBTransferEOTF(vec4(dogCoatTo * coatWeights, 1.0)).rgb;
         diffuseColor.rgb *= mix(vec3(1.0), changedCoat / max(originalCoat, vec3(0.00001)), min(coverage, 1.0));`
    );
  };
  material2.customProgramCacheKey = () => "flock-dog-coat-mask";
  addMaterialPatch(material2, { name: "dogCoat", from: original.toArray(), to: changed.toArray() });
}
function createDogModel(dog2, { variant = "gameplay" } = {}) {
  const entry = catalog$2.get(dog2.catalogId ?? dog2.model ?? "pip");
  const puppy = (entry?.model ?? dog2.model) === "buddy";
  const id = assetId(dog2, variant);
  const asset2 = getModelAsset(id);
  if (!asset2) {
    throw new Error(`The dog asset "${id}" has not loaded.`);
  }
  const scene = clone(asset2.scene);
  const skin = scene.getObjectByName("DogMesh");
  const bone = (name) => skin.skeleton.getBoneByName(name);
  const legs = [];
  for (const fore of [true, false]) {
    for (const side of [-1, 1]) {
      const name = `${fore ? "Fore" : "Hind"}${side === -1 ? "Left" : "Right"}`;
      legs.push(legMotion(bone(`${name}Upper`), bone(`${name}Lower`), bone(`${name}Paw`), side, fore));
    }
  }
  skin.material = skin.material.clone();
  skin.userData.ownedMaterial = true;
  skin.castShadow = skin.receiveShadow = true;
  skin.frustumCulled = false;
  if (entry && dog2.coat && dog2.coat !== entry.coat && skin.userData.flockCoatMask === true && skin.geometry.hasAttribute("uv1") && skin.geometry.hasAttribute("uv2"))
    applyCoatVariation(skin.material, entry.coat, dog2.coat);
  const actor = new Group();
  actor.name = dog2.name ?? entry?.name ?? "Dog";
  actor.add(scene);
  actor.userData.assetId = id;
  actor.userData.skin = skin;
  actor.userData.parts = {
    rig: bone("Rig"),
    body: bone("Body"),
    head: bone("Head"),
    jaw: bone("Jaw"),
    tail: bone("Tail"),
    ears: [bone("EarLeft"), bone("EarRight")],
    legs
  };
  actor.userData.suggestedScale = puppy ? BUDDY_BODY_SCALE : 1;
  actor.userData.motion = createPipMotionState(puppy);
  applyDogPose(actor);
  return actor;
}
const { preview } = motion$1;
function removeDog(actor) {
  actor.mesh.removeFromParent();
  actor.mesh.traverse((part) => {
    if (part.userData.ownedGeometry) part.geometry.dispose();
    if (part.userData.ownedMaterial) part.material.dispose();
    if (part.isSkinnedMesh) part.skeleton.dispose();
  });
}
function mountDogPreview(container, { solo = false, createRenderer = (options) => new WebGLRenderer(options) } = {}) {
  const win = container.ownerDocument.defaultView;
  const noPreview = { show() {
  }, dispose() {
  } };
  if (!win?.WebGL2RenderingContext) return noPreview;
  const canvas = container.ownerDocument.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  let renderer2;
  try {
    renderer2 = createRenderer({ canvas, alpha: true, antialias: true });
  } catch {
    return noPreview;
  }
  renderer2.setPixelRatio(Math.min(win.devicePixelRatio || 1, 1.5));
  const scene = new Scene();
  const camera2 = new OrthographicCamera();
  camera2.position.set(...staging.camera.position);
  camera2.lookAt(...staging.camera.target);
  const sun2 = new DirectionalLight(staging.sun.color, staging.sun.intensity);
  sun2.position.set(...staging.sun.position);
  scene.add(new HemisphereLight(staging.ambient.sky, staging.ambient.ground, staging.ambient.intensity), sun2);
  const shadowGeo = new CircleGeometry(...staging.shadow.circle);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new MeshBasicMaterial({
    color: staging.shadow.color,
    transparent: true,
    opacity: staging.shadow.opacity
  });
  const reduceMotion = win.matchMedia("(prefers-reduced-motion: reduce)");
  const actors = /* @__PURE__ */ new Map();
  let requested = [];
  let outgoing = null;
  let requestId;
  let previousTime = null;
  let disposed = false;
  let needsRender = true;
  let reduced = reduceMotion.matches;
  let width = 0;
  let height = 0;
  let cameraSpan = 3;
  let selectionVersion = 0;
  function createActor(dog2) {
    const mesh2 = createDogModel(dog2, { variant: "preview" });
    mesh2.scale.setScalar(mesh2.userData.suggestedScale);
    mesh2.userData.motion.random = Math.random;
    const shadow2 = new Mesh(shadowGeo, shadowMat);
    shadow2.scale.set(staging.shadow.width * mesh2.scale.x, 1, staging.shadow.length * mesh2.scale.x);
    scene.add(mesh2, shadow2);
    return { mesh: mesh2, shadow: shadow2, x: 0, target: 0, heading: preview.startingHeading };
  }
  function release(actor) {
    removeDog(actor);
    actor.shadow.removeFromParent();
  }
  function layout() {
    const nextWidth = container.clientWidth;
    const nextHeight = container.clientHeight;
    if (!nextWidth || !nextHeight) return false;
    const ratio = nextWidth / nextHeight;
    cameraSpan = Math.max(
      solo ? staging.camera.minimumSoloSpan : staging.camera.minimumCrewSpan,
      staging.camera.spanPerAspectRatio * ratio
    );
    camera2.left = -cameraSpan / 2;
    camera2.right = cameraSpan / 2;
    camera2.top = cameraSpan / ratio / 2;
    camera2.bottom = -camera2.top;
    camera2.updateProjectionMatrix();
    if (width !== nextWidth || height !== nextHeight) {
      width = nextWidth;
      height = nextHeight;
      renderer2.setSize(width, height, false);
      needsRender = true;
    }
    return true;
  }
  function frame2(now) {
    requestId = win.requestAnimationFrame(frame2);
    if (container.ownerDocument.hidden || previousTime !== null && now - previousTime < 31) return;
    const dt = previousTime === null ? 1 / 30 : Math.min(0.05, (now - previousTime) / 1e3);
    previousTime = now;
    if (reduced !== reduceMotion.matches) {
      reduced = reduceMotion.matches;
      needsRender = true;
    }
    if (!layout() || reduced && !needsRender && !outgoing) return;
    if (outgoing && (reduceMotion.matches || outgoing.x > cameraSpan / 2 + preview.offscreenMargin)) {
      release(outgoing);
      outgoing = null;
      syncActors(true);
      if (!requested.length) container.classList.remove("dog-preview-active");
    }
    for (const actor of outgoing ? [...actors.values(), outgoing] : actors.values()) {
      const { mesh: mesh2, shadow: shadow2 } = actor;
      const departing = actor === outgoing;
      const standingUp = departing && mesh2.userData.motion.idleWeight > 0;
      const oldX = actor.x;
      if (!standingUp) {
        actor.x = departing ? actor.x + preview.walkOnSpeed * dt : reduced ? actor.target : Math.min(actor.target, actor.x + preview.walkOnSpeed * dt);
      }
      const vx = (actor.x - oldX) / dt;
      const facing = Math.atan2(-actor.x, camera2.position.z);
      const standingHeading = Math.max(
        -0.5235987755982988,
        Math.min(preview.standingYawLimit, facing + preview.standingHeadingBias)
      );
      const movingHeading = Math.PI / 2;
      const wanted = vx > preview.walkHeadingThreshold && !reduceMotion.matches ? movingHeading : standingHeading;
      if (reduced) actor.heading = standingHeading;
      else if (!standingUp) actor.heading += (wanted - actor.heading) * (1 - Math.exp(-dt * preview.turnSmoothing));
      mesh2.position.x = shadow2.position.x = actor.x;
      mesh2.rotation.y = actor.heading;
      shadow2.rotation.y = actor.heading;
      if (reduced) {
        mesh2.userData.motion = createPipMotionState(mesh2.userData.motion.puppy, Math.random);
        mesh2.userData.parts.legs.forEach((leg) => {
          leg.planted = false;
          leg.liftOff = null;
        });
        applyDogPose(mesh2);
        mesh2.userData.parts.head.rotation.y += facing - actor.heading;
      } else {
        updatePipPose(
          mesh2,
          {
            x: actor.x,
            z: 0,
            vx,
            vz: 0,
            heading: actor.heading,
            nearAnimal: true,
            bowHeading: facing,
            suppressIdlePoses: departing
          },
          dt
        );
        const motion2 = mesh2.userData.motion;
        mesh2.rotation.y += motion2.bowYaw;
        if (motion2.effort < 0.1 && motion2.poseWeights[3] + motion2.poseWeights[4] < 0.01)
          mesh2.userData.parts.head.rotation.y += facing - actor.heading - motion2.bowYaw;
      }
    }
    renderer2.render(scene, camera2);
    needsRender = false;
  }
  const keyFor = ({ id, catalogId, model, coat }) => JSON.stringify([id, catalogId ?? model, coat]);
  function syncActors(entering = false) {
    if (outgoing) return;
    requested.forEach((dog2, i) => {
      const key = keyFor(dog2);
      const target2 = (i - (requested.length - 1) / 2) * preview.crewSpacing;
      const actor = actors.get(key) ?? createActor(dog2);
      actor.target = target2;
      if (!solo) actor.x = target2;
      else if (entering && !reduceMotion.matches) actor.x = -cameraSpan / 2 - preview.offscreenMargin;
      actors.set(key, actor);
    });
  }
  function showLoaded(dogs2) {
    needsRender = true;
    const initial2 = requested.length === 0;
    requested = dogs2;
    const nextKeys = new Set(dogs2.map(keyFor));
    for (const [key, actor] of actors) {
      if (nextKeys.has(key)) continue;
      actors.delete(key);
      if (solo && !reduceMotion.matches) outgoing = actor;
      else release(actor);
    }
    syncActors(solo && !initial2);
    container.classList.toggle("dog-preview-active", dogs2.length > 0 || Boolean(outgoing));
  }
  function clearActors() {
    actors.forEach(release);
    actors.clear();
    if (outgoing) release(outgoing);
    outgoing = null;
    requested = [];
    container.classList.remove("dog-preview-active");
  }
  function show(dogs2) {
    if (disposed) return;
    const selection2 = ++selectionVersion;
    const pending = loadDogModels(dogs2, "preview");
    if (!pending) {
      showLoaded(dogs2);
      return;
    }
    if (outgoing) requested = [];
    pending.then(
      () => {
        if (!disposed && selection2 === selectionVersion) showLoaded(dogs2);
      },
      () => {
        if (!disposed && selection2 === selectionVersion) clearActors();
      }
    );
  }
  container.append(canvas);
  canvas.addEventListener("webglcontextlost", dispose, { once: true });
  requestId = win.requestAnimationFrame(frame2);
  function dispose() {
    if (disposed) return;
    disposed = true;
    canvas.removeEventListener("webglcontextlost", dispose);
    win.cancelAnimationFrame(requestId);
    clearActors();
    shadowGeo.dispose();
    shadowMat.dispose();
    renderer2.dispose();
    renderer2.forceContextLoss();
    canvas.remove();
  }
  return { show, dispose };
}
const campaign = { "maximumLevelNumber": { "value": 100, "_comment": "Fixed one-based campaign/save-format boundary; changing it requires coordinated UI, QA and profile migration.", "min": 100, "max": 100 } };
const reward = { "base": { "value": 80, "_comment": "Maximum bolts available for campaign index 0, independent of saved profile data.", "min": 0 }, "perLevel": { "value": 25, "_comment": "Additional maximum bolts for each zero-based campaign index.", "min": 0 } };
const countdown = { "minimumSeconds": { "value": 30, "_comment": "Recovery allowance after the first attended arrival; there is no travel deadline.", "min": 0 }, "maximumSeconds": { "value": 60, "_comment": "Upper bound on the recovery allowance in simulation seconds.", "min": 0 }, "baseRobots": { "value": 5, "_comment": "Robots included before the extra-flock-size allowance applies.", "min": 0 }, "extraRobotsPerSecond": { "value": 5, "_comment": "Each started group of this many extra robots adds one recovery second.", "min": 1 }, "extraRouteSeconds": { "value": 4, "_comment": "Recovery seconds added for each route after the first.", "min": 0 }, "journeyMetersPerStep": { "value": 40, "_comment": "Spawn-to-goal distance per complete journey allowance step, in world units.", "min": 1 }, "journeySecondsPerStep": { "value": 2, "_comment": "Recovery seconds added for each complete journey-distance step.", "min": 0 } };
const profile$1 = { "maximumPoints": { "value": 1e9, "_comment": "Maximum whole-number wallet balance accepted while validating an existing save.", "min": 0 } };
const settings$6 = {
  campaign,
  reward,
  countdown,
  profile: profile$1
};
const CONFIG$2 = resolveConfig(settings$6, "delivery", CONFIG_CONTRACTS.delivery);
if (CONFIG$2.countdown.minimumSeconds > CONFIG$2.countdown.maximumSeconds)
  throw new RangeError("delivery.countdown: minimumSeconds exceeds maximumSeconds");
const clamp$c = (value, min, max) => Math.max(min, Math.min(max, value));
const distance$9 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const MAX_LEVEL_NUMBER = CONFIG$2.campaign.maximumLevelNumber;
const MAX_LEVEL_INDEX = MAX_LEVEL_NUMBER - 1;
const maximumLevelReward = (index) => CONFIG$2.reward.base + index * CONFIG$2.reward.perLevel;
function deliveryCountdownSeconds(level2) {
  const policy = CONFIG$2.countdown;
  const extraRobots = Math.max(0, (level2.animals?.length || 0) - policy.baseRobots);
  const routes = Math.max(1, level2.routes?.length || 1);
  const journey = level2.spawn && level2.target ? distance$9(level2.spawn, level2.target) : 0;
  return clamp$c(
    policy.minimumSeconds + Math.ceil(extraRobots / policy.extraRobotsPerSecond) + (routes - 1) * policy.extraRouteSeconds + Math.floor(journey / policy.journeyMetersPerStep) * policy.journeySecondsPerStep,
    policy.minimumSeconds,
    policy.maximumSeconds
  );
}
function deliveryScore(level2, saved2 = level2.animals.filter((a) => a.saved).length) {
  const total = level2.animals.length;
  return total ? Math.floor(Math.max(0, level2.reward) * clamp$c(saved2, 0, total) / total) : 0;
}
function deliveryResult(level2, events = [], justCompleted = false, dogCollision = { blockedX: false, blockedZ: false }) {
  const saved2 = level2.result?.saved ?? level2.animals.filter((a) => a.saved).length;
  const total = level2.result?.total ?? level2.animals.length;
  const score2 = level2.result?.score ?? deliveryScore(level2, saved2);
  return {
    saved: saved2,
    total,
    score: score2,
    possibleScore: level2.reward,
    completed: Boolean(level2.completed),
    justCompleted,
    reward: justCompleted ? score2 : 0,
    remaining: level2.delivery?.remaining ?? null,
    countdownStarted: Boolean(level2.delivery?.started),
    events,
    helpers: level2.helpers || [],
    dogCollision
  };
}
function finishDelivery(level2, reason, events = [], dogCollision) {
  level2.completed = true;
  const saved2 = level2.animals.filter((a) => a.saved).length;
  level2.result = {
    saved: saved2,
    total: level2.animals.length,
    score: deliveryScore(level2, saved2),
    possibleScore: level2.reward,
    reason
  };
  events.push({ type: "levelCompleted", index: level2.index, reward: level2.result.score, reason });
  return deliveryResult(level2, events, true, dogCollision);
}
function advanceDeliveryCountdown(level2, dt, events = [], dogCollision) {
  if (level2.completed || !(dt > 0) || !level2.delivery?.started) return null;
  level2.delivery.remaining = Math.max(0, level2.delivery.remaining - dt);
  if (level2.delivery.remaining <= 1e-8) {
    level2.delivery.remaining = 0;
    return finishDelivery(level2, "timeout", events, dogCollision);
  }
  return null;
}
function startDeliveryCountdown(level2, events = []) {
  if (level2.completed || level2.delivery?.started || !events.some((event) => event.type === "animalSaved")) return false;
  const duration = deliveryCountdownSeconds(level2);
  level2.delivery = { started: true, duration, remaining: duration };
  events.push({ type: "countdownStarted", duration });
  return true;
}
function completeDelivery(level2, events = [], dogCollision) {
  if (level2.completed) return deliveryResult(level2, events, false, dogCollision);
  startDeliveryCountdown(level2, events);
  const saved2 = level2.animals.filter((a) => a.saved).length;
  if (saved2 === level2.animals.length && saved2 > 0) return finishDelivery(level2, "all-arrived", events, dogCollision);
  return deliveryResult(level2, events, false, dogCollision);
}
const upgrades = { "speed": { "costs": { "value": [80, 120, 200], "_comment": "Bolt prices for Turbo paws tiers 1–3; one tier is purchased at a time.", "min": 0 }, "unlockLevels": { "value": [2, 6, 11], "_comment": "One-based campaign levels that unlock Turbo paws tiers 1–3.", "min": 1, "max": 100 } }, "flock": { "costs": { "value": [120, 180, 260], "_comment": "Bolt prices for Friendly signal tiers 1–3.", "min": 0 }, "unlockLevels": { "value": [7, 10, 15], "_comment": "One-based campaign levels that unlock Friendly signal tiers 1–3.", "min": 1, "max": 100 } }, "drone": { "costs": { "value": [200, 360, 540], "_comment": "Bolt prices for Scout drone tiers 1–3.", "min": 0 }, "unlockLevels": { "value": [10, 14, 18], "_comment": "One-based campaign levels that unlock Scout drone tiers 1–3.", "min": 1, "max": 100 } }, "helper": { "costs": { "value": [600, 850, 1200], "_comment": "Bolt prices for Buddy dog tiers 1–3; Buddy stays a later campaign purchase.", "min": 0 }, "unlockLevels": { "value": [20, 24, 28], "_comment": "One-based campaign levels that unlock Buddy dog tiers 1–3.", "min": 1, "max": 100 } }, "bark": { "costs": { "value": [100, 160, 240], "_comment": "Bolt prices for Happy bark tiers 1–3.", "min": 0 }, "unlockLevels": { "value": [4, 8, 13], "_comment": "One-based campaign levels that unlock Happy bark tiers 1–3.", "min": 1, "max": 100 } }, "cohesion": { "costs": { "value": [160, 220, 320], "_comment": "Bolt prices for Flock harmony tiers 1–3.", "min": 0 }, "unlockLevels": { "value": [12, 14, 15], "_comment": "One-based campaign levels that unlock Flock harmony tiers 1–3.", "min": 1, "max": 100 } } };
const effects$1 = { "speedBoost": { "value": [0, 1.8, 2.7, 3.5], "_comment": "Additional Pip speed in world units/second for unowned and tiers 1–3.", "min": 0 }, "signalBoost": { "value": [0, 2, 3, 4], "_comment": "Additional herding radius in world units for unowned and tiers 1–3.", "min": 0 }, "cohesionBoost": { "value": [0, 0.12, 0.23, 0.35], "_comment": "Additional regrouping fraction for unowned and tiers 1–3.", "min": 0 }, "droneStrength": { "value": [0, 0.7, 0.93, 1.17], "_comment": "Absolute lateral-support strength for unowned and drone tiers 1–3.", "min": 0 }, "helperStrength": { "value": [0, 1, 1.3, 1.58], "_comment": "Absolute Buddy support strength for unowned and helper tiers 1–3.", "min": 0 }, "bark": { "baseMultiplier": { "value": 1.65, "_comment": "Unupgraded bark pressure multiplier; also the base used for additive bark boosts.", "min": 0 }, "tierOneBoost": { "value": 0.25, "_comment": "Added to base pressure for the first bark tier; later tiers multiply that combined pressure.", "min": 0 }, "advancedMultiplier": { "value": 1.33, "_comment": "Multiplier applied to first-tier pressure for tiers 2 and 3; both retain the same strength.", "min": 0 }, "charges": { "value": [1, 1, 1, 2], "_comment": "Available bark charges for unowned and tiers 1–3; the supported player capacities are one or two.", "min": 1, "max": 2 } } };
const settings$5 = {
  upgrades,
  effects: effects$1
};
const CONFIG$1 = resolveConfig(settings$5, "progression", CONFIG_CONTRACTS.progression);
for (const [id, policy] of Object.entries(CONFIG$1.upgrades)) {
  if (policy.unlockLevels.some(
    (level2, index) => level2 > MAX_LEVEL_NUMBER || index > 0 && level2 < policy.unlockLevels[index - 1]
  ))
    throw new RangeError(`progression.upgrades.${id}: tier unlock levels must be ordered within the campaign`);
}
const catalog$1 = [
  {
    id: "speed",
    name: "Turbo paws",
    icon: "paw",
    ...CONFIG$1.upgrades.speed,
    description: "Train Pip to circle a roaming flock faster.",
    tierNames: ["Quick paws", "Trail runner", "Meadow racer"],
    tierDescriptions: ["+1.8 m/s running speed", "+2.7 m/s running speed", "+3.5 m/s running speed"]
  },
  {
    id: "flock",
    name: "Friendly signal",
    icon: "signal",
    ...CONFIG$1.upgrades.flock,
    description: "Reach more of the flock with a wider herding range.",
    tierNames: ["Clear signal", "Pasture beacon", "Far-field beacon"],
    tierDescriptions: ["+2 m herding range", "+3 m herding range", "+4 m herding range"]
  },
  {
    id: "drone",
    name: "Scout drone",
    icon: "drone",
    ...CONFIG$1.upgrades.drone,
    description: "A hovering helper keeps the main herd together while you lead the way.",
    tierNames: ["Scout", "Shepherd scout", "Flock captain"],
    tierDescriptions: [
      "Keeps the main herd together; holds when you leave",
      "33% stronger drone support",
      "67% stronger drone support"
    ]
  },
  {
    id: "helper",
    name: "Buddy dog",
    icon: "dog",
    ...CONFIG$1.upgrades.helper,
    description: "Herds from the rear, supports split flocks, and learns to retrieve strays.",
    tierNames: ["Farm friend", "Trail partner", "Senior shepherd"],
    tierDescriptions: [
      "Herds from behind in the flock’s direction of travel",
      "Guides the smaller flock and passages; barks autonomously",
      "Also retrieves wanderers and bolters to the nearest flock"
    ]
  },
  {
    id: "bark",
    name: "Happy bark",
    icon: "bark",
    ...CONFIG$1.upgrades.bark,
    description: "A stronger bark gives wandering sheep and cows a cheerful nudge.",
    tierNames: ["Bright bark", "Resonant bark", "Meadow chorus"],
    tierDescriptions: [
      "Stronger bark · one bark before cooldown",
      "+33% strength versus level 1 · one bark before cooldown",
      "+33% strength versus level 1 · two barks before cooldown"
    ]
  },
  {
    id: "cohesion",
    name: "Flock harmony",
    icon: "harmony",
    ...CONFIG$1.upgrades.cohesion,
    description: "Sheep and cows regroup more readily when the flock stretches across a meadow.",
    tierNames: ["Stay together", "Close companions", "Perfect formation"],
    tierDescriptions: ["12% stronger regrouping", "23% stronger regrouping", "35% stronger regrouping"]
  }
];
const UPGRADE_CATALOG = Object.freeze(
  catalog$1.map(
    (item) => Object.freeze({
      ...item,
      cost: item.costs[0],
      maxLevel: item.costs.length,
      costs: Object.freeze(item.costs),
      unlockLevels: Object.freeze(item.unlockLevels),
      tierNames: Object.freeze(item.tierNames),
      tierDescriptions: Object.freeze(item.tierDescriptions)
    })
  )
);
const findUpgrade = (id) => UPGRADE_CATALOG.find((item) => item.id === id);
function upgradeLevel(upgrades2, id) {
  const upgrade = findUpgrade(id);
  if (!upgrade || !upgrades2 || typeof upgrades2 !== "object") return 0;
  const value = Object.hasOwn(upgrades2, id) ? upgrades2[id] : void 0;
  if (value === true) return 1;
  return Number.isInteger(value) && value > 0 ? Math.min(value, upgrade.maxLevel) : 0;
}
function validateUpgrades(raw) {
  const result = {};
  for (const upgrade of UPGRADE_CATALOG) {
    const level2 = upgradeLevel(raw, upgrade.id);
    if (level2) result[upgrade.id] = level2;
  }
  return result;
}
function progressionLevel(profileOrLevelNumber) {
  if (typeof profileOrLevelNumber === "number") {
    return Number.isInteger(profileOrLevelNumber) ? Math.max(1, Math.min(MAX_LEVEL_NUMBER, profileOrLevelNumber)) : 1;
  }
  const profile2 = profileOrLevelNumber;
  if (!profile2 || typeof profile2 !== "object") return 1;
  const highest = Number.isInteger(profile2.highestLevel) && profile2.highestLevel >= 0 ? Math.min(MAX_LEVEL_INDEX, profile2.highestLevel) : 0;
  const completed = Array.isArray(profile2.completedLevels) ? profile2.completedLevels : [];
  const completedLevel = completed.reduce(
    (highestNumber, index) => Number.isInteger(index) && index >= 0 && index <= MAX_LEVEL_INDEX ? Math.max(highestNumber, Math.min(MAX_LEVEL_NUMBER, index + 2)) : highestNumber,
    1
  );
  return Math.max(highest + 1, completedLevel);
}
function activeUpgrades(upgrades2, levelNumber = 1) {
  const currentLevelNumber = progressionLevel(levelNumber);
  const result = {};
  for (const upgrade of UPGRADE_CATALOG) {
    const owned = upgradeLevel(upgrades2, upgrade.id);
    const unlocked = upgrade.unlockLevels.filter((level2) => level2 <= currentLevelNumber).length;
    const tier = Math.min(owned, unlocked);
    if (tier) result[upgrade.id] = tier;
  }
  return result;
}
function upgradeEffects(upgrades2, levelNumber = 1) {
  const active = activeUpgrades(upgrades2, levelNumber);
  const tier = (id) => upgradeLevel(active, id);
  const bark2 = CONFIG$1.effects.bark;
  const firstTierBark = bark2.baseMultiplier + bark2.tierOneBoost;
  const advancedBark = firstTierBark * bark2.advancedMultiplier;
  const effects2 = {
    speedBoost: CONFIG$1.effects.speedBoost[tier("speed")],
    signalBoost: CONFIG$1.effects.signalBoost[tier("flock")],
    barkBoost: [0, bark2.tierOneBoost, advancedBark - bark2.baseMultiplier, advancedBark - bark2.baseMultiplier][tier("bark")],
    barkMultiplier: [bark2.baseMultiplier, firstTierBark, advancedBark, advancedBark][tier("bark")],
    barkCharges: bark2.charges[tier("bark")],
    cohesionBoost: CONFIG$1.effects.cohesionBoost[tier("cohesion")],
    droneStrength: CONFIG$1.effects.droneStrength[tier("drone")],
    helperStrength: CONFIG$1.effects.helperStrength[tier("helper")],
    drone: tier("drone") > 0,
    helper: tier("helper") > 0,
    helperTier: tier("helper")
  };
  return effects2;
}
const tuning = settings$7.training;
const policies = new Map(UPGRADE_CATALOG.map((item) => [item.id, item]));
const legacyEffects = Array.from(
  { length: 4 },
  (_, tier) => upgradeEffects({ flock: tier, bark: tier }, MAX_LEVEL_NUMBER)
);
const signalBoosts = [...legacyEffects.map((effect) => effect.signalBoost), ...tuning.advancedSignalBoost];
const maxLegacyBark = legacyEffects.at(-1);
const barkEffects = [
  ...legacyEffects,
  ...tuning.advancedBarkBonus.map((bonus) => ({
    barkBoost: maxLegacyBark.barkBoost + bonus,
    barkMultiplier: maxLegacyBark.barkMultiplier + bonus,
    barkCharges: maxLegacyBark.barkCharges
  }))
];
function attribute(id, name, policy, describe) {
  return Object.freeze({
    id,
    name,
    costs: Object.freeze([...policy.costs, ...tuning.advanced.costs]),
    unlockLevels: Object.freeze([...policy.unlockLevels, ...tuning.advanced.unlockLevels]),
    describe
  });
}
const DOG_TRAINING_CATALOG = Object.freeze([
  attribute("speed", "Speed", policies.get("speed"), (tier) => `Up to ${tuning.maxSpeed[tier]} m/s`),
  attribute(
    "agility",
    "Agility",
    tuning.agility,
    (tier) => `Turns ${Math.round((tuning.turnMultiplier[tier] - 1) * 100)}% faster while moving`
  ),
  attribute("influence", "Influence", policies.get("flock"), (tier) => `+${signalBoosts[tier]} m herding range`),
  attribute("bark", "Bark intensity", policies.get("bark"), (tier) => {
    const { barkMultiplier, barkCharges } = barkEffects[tier];
    return `×${Number(barkMultiplier.toFixed(2))} bark strength · ${barkCharges} ${barkCharges === 1 ? "charge" : "charges"}`;
  })
]);
const statRanges = new Map(
  Object.entries(tuning.dogs).map(([catalogId, ranges]) => [
    catalogId,
    Object.fromEntries(DOG_TRAINING_CATALOG.map(({ id }, index) => [id, ranges[index]]))
  ])
);
function trainingRange(catalogId, skillId) {
  return (statRanges.get(catalogId) ?? statRanges.get("buddy"))[skillId];
}
function dogStatRange(catalogId, skillId) {
  const [base, upgrades2] = trainingRange(catalogId, skillId);
  return { base, upgrades: upgrades2 };
}
function trainingTier(raw, id, upgrades2) {
  const value = raw && Object.hasOwn(raw, id) ? raw[id] : 0;
  return Number.isInteger(value) ? Math.min(upgrades2, Math.max(0, value)) : 0;
}
function validateTraining(raw, catalogId) {
  return Object.fromEntries(
    DOG_TRAINING_CATALOG.map(({ id }) => [id, trainingTier(raw, id, trainingRange(catalogId, id)[1])])
  );
}
function trainingAvailability(profile2, dogId, skillId) {
  const skill = DOG_TRAINING_CATALOG.find(({ id }) => id === skillId);
  const dog2 = profile2?.kennel?.dogs?.find((entry) => entry.id === dogId);
  const [base, upgrades2] = skill ? trainingRange(dog2?.catalogId, skillId) : [0, 0];
  const level2 = trainingTier(dog2?.training, skillId, upgrades2);
  const cost = level2 < upgrades2 ? skill.costs[level2] : null;
  const meadow = level2 < upgrades2 ? skill.unlockLevels[level2] : null;
  let reason = null;
  if (!skill) reason = "unknown";
  else if (!dog2) reason = "dog";
  else if (cost === null) reason = "max";
  else if (progressionLevel(profile2) < meadow) reason = "locked";
  else if (!Number.isSafeInteger(profile2.points) || profile2.points < cost) reason = "points";
  return { available: reason === null, reason, level: level2, meadow, cost, base, upgrades: upgrades2 };
}
function buyDogTraining(profile2, dogId, skillId, expectedLevel) {
  const status = trainingAvailability(profile2, dogId, skillId);
  if (!status.available) return { ok: false, reason: status.reason };
  if (expectedLevel !== void 0 && expectedLevel !== status.level) return { ok: false, reason: "stale" };
  const dog2 = profile2.kennel.dogs.find((entry) => entry.id === dogId);
  dog2.training = { ...validateTraining(dog2.training, dog2.catalogId), [skillId]: status.level + 1 };
  profile2.points -= status.cost;
  return { ok: true, level: status.level + 1, cost: status.cost };
}
function dogTrainingEffects(dog2) {
  const training2 = validateTraining(dog2?.training, dog2?.catalogId);
  const tier = (id) => trainingRange(dog2?.catalogId, id)[0] - 1 + training2[id];
  const { barkBoost, barkMultiplier, barkCharges } = barkEffects[tier("bark")];
  return {
    maxSpeed: tuning.maxSpeed[tier("speed")],
    turnMultiplier: tuning.turnMultiplier[tier("agility")],
    signalBoost: signalBoosts[tier("influence")],
    barkBoost,
    barkMultiplier,
    barkCharges
  };
}
const KENNEL_CATALOG = Object.freeze(settings$7.dogs.map(Object.freeze));
const catalog = new Map(KENNEL_CATALOG.map((entry) => [entry.id, entry]));
const slotMeadows = settings$7.slotMeadows;
const slotCount = slotMeadows.length;
const coatModels = new Map(KENNEL_CATALOG.map(({ coat, model }) => [coat, model]));
const validSlot = (number) => Number.isInteger(number) && number >= 1 && number <= slotCount;
function openedSlots(kennel2) {
  if (kennel2?.openedSlots === 4) return slotCount;
  return validSlot(kennel2?.openedSlots) ? kennel2.openedSlots : 1;
}
function createDog(id, entry, name, coat, training2) {
  const cleanName = typeof name === "string" ? name.trim().slice(0, 40).trim() : "";
  return {
    id,
    catalogId: entry.id,
    training: validateTraining(training2, entry.id),
    name: cleanName || entry.name || "Dog",
    coat: coatModels.get(coat) === entry.model ? coat : entry.coat
  };
}
function defaultKennel() {
  return {
    openedSlots: 1,
    dogs: [createDog("buddy", catalog.get("buddy"))],
    lineup: ["buddy", ...Array(slotCount - 1).fill(null)]
  };
}
function validateKennel(raw) {
  const kennel2 = defaultKennel();
  if (!raw || typeof raw !== "object") return kennel2;
  kennel2.openedSlots = openedSlots(raw);
  const dogs2 = /* @__PURE__ */ new Map();
  for (const dog2 of Array.isArray(raw.dogs) ? raw.dogs : []) {
    const entry = catalog.get(dog2?.catalogId);
    const id = dog2?.id;
    if (!entry || typeof id !== "string" || !id.trim() || dogs2.has(id) || id === "pip" && entry.id !== "pip" || id === "buddy" && entry.id !== "buddy")
      continue;
    dogs2.set(id, createDog(id, entry, dog2.name, dog2.coat, dog2.training));
  }
  if (!dogs2.size) dogs2.set("buddy", kennel2.dogs[0]);
  if (kennel2.openedSlots >= 2 && ![...dogs2.values()].some((dog2) => dog2.catalogId === "buddy"))
    dogs2.set("buddy", createDog("buddy", catalog.get("buddy")));
  kennel2.dogs = [...dogs2.values()];
  const lead = dogs2.has(raw.lineup?.[0]) ? raw.lineup[0] : kennel2.dogs[0].id;
  kennel2.lineup[0] = lead;
  if (!Array.isArray(raw.lineup)) {
    if (kennel2.openedSlots >= 2 && lead !== "buddy" && dogs2.has("buddy")) kennel2.lineup[1] = "buddy";
    return kennel2;
  }
  const assigned = /* @__PURE__ */ new Set([lead]);
  for (let index = 1; index < kennel2.openedSlots; index++) {
    const id = raw.lineup[index];
    if (dogs2.has(id) && !assigned.has(id)) {
      kennel2.lineup[index] = id;
      assigned.add(id);
    }
  }
  return kennel2;
}
function priceReason(profile2, cost) {
  if (!Number.isSafeInteger(cost) || cost < 0) return "unpriced";
  if (!Number.isSafeInteger(profile2?.points) || profile2.points < cost) return "points";
  return null;
}
function slotAvailability(profile2, slotNumber, price) {
  const index = validSlot(slotNumber) ? slotNumber - 1 : -1;
  const meadow = slotMeadows[index] ?? null;
  const cost = settings$7.slotBoltPrices[index];
  const opened = openedSlots(profile2?.kennel);
  let reason = null;
  if (meadow === null) reason = "unknown";
  else if (slotNumber <= opened) reason = "owned";
  else if (progressionLevel(profile2) < meadow) reason = "locked";
  else if (slotNumber !== opened + 1) reason = "previous-slot";
  else reason = priceReason(profile2, cost);
  const grantsBuddy = slotNumber === 2 && opened < 2 && !validateKennel(profile2?.kennel).dogs.some((dog2) => dog2.catalogId === "buddy");
  return { available: reason === null, reason, meadow, cost: cost ?? null, grantsBuddy };
}
function buyKennelSlot(profile2, slotNumber, cost) {
  const status = slotAvailability(profile2, slotNumber);
  if (!status.available) return { ok: false, reason: status.reason };
  const kennel2 = validateKennel(profile2.kennel);
  kennel2.openedSlots = slotNumber;
  if (status.grantsBuddy) {
    kennel2.dogs.push(createDog("buddy", catalog.get("buddy")));
    kennel2.lineup[1] = "buddy";
  }
  Object.assign(profile2, { points: profile2.points - status.cost, kennel: kennel2 });
  return { ok: true, grantedBuddy: status.grantsBuddy };
}
function adoptionAvailability(profile2, catalogId) {
  const entry = catalog.get(catalogId);
  const meadow = entry?.meadow ?? null;
  const cost = entry?.cost ?? null;
  let reason = null;
  if (!entry) reason = "unknown";
  else if (entry.once && validateKennel(profile2?.kennel).dogs.some((dog2) => dog2.catalogId === entry.id))
    reason = "owned";
  else if (progressionLevel(profile2) < meadow) reason = "locked";
  else reason = priceReason(profile2, cost);
  return { available: reason === null, reason, meadow, cost };
}
function adoptKennelDog(profile2, catalogId, name, coat) {
  const status = adoptionAvailability(profile2, catalogId);
  if (!status.available) return { ok: false, reason: status.reason };
  const kennel2 = validateKennel(profile2.kennel);
  let sequence = kennel2.dogs.length;
  const ids = new Set(kennel2.dogs.map((dog3) => dog3.id));
  while (ids.has(`adoption-${sequence}`)) sequence++;
  const entry = catalog.get(catalogId);
  const dog2 = createDog(entry.once ? entry.id : `adoption-${sequence}`, entry, name, coat);
  kennel2.dogs.push(dog2);
  Object.assign(profile2, { points: profile2.points - status.cost, kennel: kennel2 });
  return { ok: true, dog: dog2 };
}
function grantKennelCatalog(profile2) {
  const kennel2 = validateKennel(profile2.kennel);
  const owned = new Set(kennel2.dogs.map((dog2) => dog2.catalogId));
  const missing = KENNEL_CATALOG.filter((entry) => !owned.has(entry.id));
  const ids = new Set(kennel2.dogs.map((dog2) => dog2.id));
  for (const entry of missing) {
    let id = entry.id;
    for (let suffix = 1; ids.has(id); suffix++) id = `${entry.id}-${suffix}`;
    kennel2.dogs.push(createDog(id, entry));
    ids.add(id);
  }
  profile2.kennel = kennel2;
  return missing.length;
}
function assignKennelDog(profile2, slotNumber, dogId) {
  if (!profile2 || typeof profile2 !== "object" || !validSlot(slotNumber) || slotNumber > openedSlots(profile2.kennel))
    return { ok: false, reason: "slot" };
  const kennel2 = validateKennel(profile2.kennel);
  const index = slotNumber - 1;
  if (dogId === null ? index === 0 : !kennel2.dogs.some((dog2) => dog2.id === dogId)) return { ok: false, reason: "dog" };
  const currentSlot = dogId === null ? -1 : kennel2.lineup.indexOf(dogId);
  if (currentSlot === 0 && index !== 0 && kennel2.lineup[index] === null) return { ok: false, reason: "lead" };
  if (currentSlot >= 0) kennel2.lineup[currentSlot] = kennel2.lineup[index];
  kennel2.lineup[index] = dogId;
  profile2.kennel = kennel2;
  return { ok: true };
}
const runningDog = '<path d="m10 16 4-5 6 1 3-3 2 1-1 3 4 1v2l-4 1-3 3-5-1-3 4h-3l3-5-3-1-3 3H4l4-5z"/>';
const dogFace = '<path d="M10 12 7 8l1-3 5 3a8 8 0 0 1 6 0l5-3 1 3-3 4 1 4a7 7 0 0 1-14 0z"/><path fill="var(--kennel-icon-detail,#eef0e1)" d="M12 13a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 1 0 0-2.4m8 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 1 0 0-2.4m-6 4h4l-2 2z"/>';
const icons = {
  speed: runningDog + '<path d="M3 10h7M1 14h6M2 24h5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  agility: '<g transform="translate(2,-3) scale(.86)">' + runningDog + '</g><path d="M27 19c1 5-4 9-11 9s-12-3-12-6c0-1 1-2 3-3m9 5-4 4 4 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  influence: '<g transform="translate(4,4) scale(.75)">' + dogFace + '</g><path d="M5 9a10 10 0 0 0 0 14m22-14a10 10 0 0 1 0 14M2 6a15 15 0 0 0 0 20M30 6a15 15 0 0 1 0 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
  bark: '<path d="M4 24v-7l3-5-1-5 5 3 5-1 3 4 5 1v3l-6 1 4 3-3 2-5-2-3 6H5z"/><circle cx="15.5" cy="13.5" r="1" fill="var(--kennel-icon-detail,#eef0e1)"/><path d="m24 11 4-4m-1 8 4-1m-4 5 4 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  paw: '<ellipse cx="7" cy="13" rx="3.2" ry="4.2" transform="rotate(-24 7 13)"/><ellipse cx="13" cy="8" rx="3.2" ry="4.4" transform="rotate(-8 13 8)"/><ellipse cx="20" cy="8" rx="3.2" ry="4.4" transform="rotate(8 20 8)"/><ellipse cx="26" cy="13" rx="3.2" ry="4.2" transform="rotate(24 26 13)"/><path d="M8 24c0-3 5-9 8-9s9 6 9 9c0 3-3 5-5 4l-4-1-4 1c-2 1-4-1-4-4z"/>',
  lock: '<path d="M9 14v-4a7 7 0 0 1 14 0v4h2v15H7V14zm3 0h8v-4a4 4 0 0 0-8 0zm3 5v6h2v-6z" fill-rule="evenodd"/>',
  add: '<path d="M14 5h4v9h9v4h-9v9h-4v-9H5v-4h9z"/>'
};
function kennelIcon(doc, name, className = "") {
  if (name === "bone") {
    const bone = doc.createElement("span");
    bone.className = `currency-bone ${className}`.trim();
    bone.setAttribute("aria-hidden", "true");
    return bone;
  }
  const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 32 32");
  svg.setAttribute("class", className);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("fill", "currentColor");
  svg.innerHTML = icons[name];
  return svg;
}
const coatNames = /* @__PURE__ */ new Map([
  ["black-white", "Black and white"],
  ["buddy-original", "Original Buddy coat"],
  ["blonde-white", "Blonde and white"],
  ["brown-white", "Brown and white"],
  ["auburn-white", "Auburn and white"],
  ["black-blonde", "Black and blonde"],
  ["black-brown-white", "Black, brown and white"],
  ["blonde-auburn", "Blonde and auburn"],
  ["brown-auburn", "Brown and auburn"],
  ["black-auburn-white", "Black, auburn and white"]
]);
const boneLabel = (amount) => amount === 1 ? "bone" : "bones";
const bonePrice = (amount) => `${amount.toLocaleString()} ${boneLabel(amount)}`;
const boneShortfall = (amount) => `Need ${amount.toLocaleString()} more ${boneLabel(amount)}`;
function createNode(doc, tag, className = "", text = "") {
  const element = doc.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}
function kennelPortrait(doc, entry, className = "") {
  const node = (tag, classes) => createNode(doc, tag, classes);
  const graphic = node("span", `kennel-portrait ${className}`);
  graphic.dataset.coat = entry.coat;
  graphic.dataset.model = entry.model;
  graphic.setAttribute("aria-hidden", "true");
  const head2 = node("span", "kennel-portrait-head");
  head2.append(node("i", "kennel-portrait-ear"), node("i", "kennel-portrait-ear"), node("i", "kennel-portrait-muzzle"));
  graphic.append(head2);
  return graphic;
}
function mountKennel(root, { profile: profile2, onChange, mountPreview = mountDogPreview }) {
  const doc = root.ownerDocument;
  const node = (tag, className, text) => createNode(doc, tag, className, text);
  const icon = (id, classes) => kennelIcon(doc, id, classes);
  function button(className, label2) {
    const element = node("button", className);
    element.type = "button";
    element.setAttribute("aria-label", label2);
    return element;
  }
  let kennel2 = validateKennel(profile2.kennel);
  const lead = kennel2.dogs.find((dog2) => dog2.id === kennel2.lineup[0]);
  let selection2 = { entry: KENNEL_CATALOG.find((entry) => entry.id === lead.catalogId), dog: lead };
  let chosenCoat = selection2.dog.coat;
  const panel = node("div", "kennel-management");
  const wallet = node("div", "kennel-wallet");
  wallet.setAttribute("role", "img");
  const balance = node("span");
  wallet.append(icon("bone"), balance);
  const notice = node("div", "kennel-sr-only");
  notice.setAttribute("role", "status");
  const content = node("div", "kennel-content");
  const detail = node("section", "kennel-detail");
  const heading = node("div", "kennel-detail-heading");
  const selectedArt = kennelPortrait(doc, selection2.dog, "kennel-portrait-featured");
  const selectedTitle = node("h3", "kennel-heading");
  heading.append(selectedArt, selectedTitle);
  const stage = node("div", "dog-preview dog-preview-solo");
  const priceBadge = node("div", "kennel-adoption-price");
  priceBadge.setAttribute("role", "img");
  const priceAmount = node("span");
  priceBadge.append(icon("bone"), priceAmount);
  stage.append(priceBadge);
  detail.append(heading, stage);
  const actions = node("div", "kennel-actions");
  const adoptionState = node("p", "kennel-adoption-state");
  const adoptAnother = button("kennel-action kennel-adopt-another", "Adopt another dog");
  adoptAnother.append(icon("add"), node("span", "", "Adopt another"));
  adoptAnother.addEventListener("click", () => choose(selection2.entry, null));
  const adoption = node("form", "kennel-adoption");
  const name = node("input");
  name.type = "text";
  name.name = "dog-name";
  name.maxLength = 40;
  name.autocomplete = "off";
  name.setAttribute("aria-label", "Name (optional)");
  const coats2 = node("div", "kennel-coats");
  coats2.setAttribute("role", "group");
  coats2.setAttribute("aria-label", "Adoption coat");
  const adopt = button("kennel-action kennel-adopt", "Adopt");
  adopt.type = "submit";
  adopt.append(icon("add"), node("span", "", "Adopt"));
  adoption.append(name, coats2, adopt);
  const training2 = node("section", "kennel-training");
  training2.setAttribute("aria-label", "Training");
  actions.append(adoptionState, adoptAnother, adoption, training2);
  content.append(detail, actions);
  const catalog2 = node("div", "kennel-catalog");
  catalog2.setAttribute("role", "group");
  catalog2.setAttribute("aria-label", "Dog roster");
  panel.append(wallet, notice, content, catalog2);
  root.replaceChildren(panel);
  const preview2 = mountPreview(stage, { solo: true });
  function currentCard() {
    return catalog2.querySelector('[aria-pressed="true"]');
  }
  function choose(entry, dog2) {
    selection2 = { entry, dog: dog2 };
    chosenCoat = dog2?.coat ?? entry.coat;
    name.value = "";
    renderSelection();
    for (const card of catalog2.children) {
      const selected = dog2 ? card.dataset.kennelDog === dog2.id : card.dataset.kennelOffer === entry.id;
      card.setAttribute("aria-pressed", String(selected));
    }
  }
  function renderCatalog() {
    catalog2.replaceChildren();
    const dogsByName = /* @__PURE__ */ new Map();
    for (const dog2 of kennel2.dogs) {
      if (!dogsByName.has(dog2.name)) dogsByName.set(dog2.name, []);
      dogsByName.get(dog2.name).push(dog2.id);
    }
    for (const entry of KENNEL_CATALOG) {
      const copies = kennel2.dogs.filter((dog2) => dog2.catalogId === entry.id);
      const cards = copies.map((dog2) => ({ dog: dog2, label: dog2.name }));
      if (!copies.length) cards.push({ label: entry.name });
      const availability = adoptionAvailability(profile2, entry.id);
      for (const { dog: dog2, label: label2 } of cards) {
        const locked = !dog2 && (entry.cost === null || availability.reason === "locked");
        const matches = dogsByName.get(label2);
        const copy = dog2 && matches.length > 1 ? matches.indexOf(dog2.id) + 1 : null;
        const ownedLabel = copy === null ? label2 : `${label2}, dog ${copy}`;
        const card = button("kennel-catalog-card", dog2 ? ownedLabel : locked ? `${label2}, locked` : `Adopt ${label2}`);
        card.dataset.kennelCatalog = entry.id;
        if (dog2) card.dataset.kennelDog = dog2.id;
        else card.dataset.kennelOffer = entry.id;
        const portrait = kennelPortrait(doc, { model: entry.model, coat: dog2?.coat ?? entry.coat });
        if (!dog2) portrait.append(icon(locked ? "lock" : "add", "kennel-roster-badge"));
        const cardLabel = node("span", "kennel-card-label");
        cardLabel.append(node("span", "kennel-card-name", label2));
        if (copy !== null) cardLabel.append(node("span", "kennel-card-number", String(copy)));
        card.append(portrait, cardLabel);
        card.setAttribute(
          "aria-pressed",
          String(dog2 ? selection2.dog?.id === dog2.id : !selection2.dog && selection2.entry === entry)
        );
        card.addEventListener("click", () => choose(entry, dog2));
        catalog2.append(card);
      }
    }
  }
  function showDog() {
    const { entry, dog: dog2 } = selection2;
    selectedArt.dataset.coat = chosenCoat;
    selectedArt.dataset.model = entry.model;
    preview2.show([{ id: dog2?.id ?? entry.id, catalogId: entry.id, model: entry.model, coat: chosenCoat }]);
  }
  function renderSelection() {
    const { entry, dog: dog2 } = selection2;
    selectedTitle.textContent = dog2?.name ?? entry.name;
    showDog();
    priceBadge.hidden = Boolean(dog2) || entry.cost === null;
    if (!priceBadge.hidden) {
      priceAmount.textContent = entry.cost.toLocaleString();
      priceBadge.setAttribute("aria-label", `Adoption price: ${bonePrice(entry.cost)}`);
    }
    adoptionState.hidden = true;
    adoption.hidden = true;
    const canAdoptAnother = dog2 && entry.cost !== null && !entry.once && adoptionAvailability(profile2, entry.id).reason !== "locked";
    adoptAnother.hidden = !canAdoptAnother;
    renderTraining();
    if (dog2) return;
    const state = adoptionAvailability(profile2, entry.id);
    if (entry.id === "buddy" || state.reason === "locked") {
      adoptionState.hidden = false;
      adoptionState.textContent = entry.id === "buddy" ? "Joins with the second crew position · Meadow 20" : `Meadow ${state.meadow}`;
      return;
    }
    adoption.hidden = false;
    name.placeholder = entry.name;
    adopt.disabled = !state.available;
    adopt.setAttribute("aria-label", `Adopt ${entry.name} for ${bonePrice(state.cost)}`);
    adopt.title = adopt.getAttribute("aria-label");
    if (state.reason === "points") {
      adoptionState.textContent = boneShortfall(state.cost - profile2.points);
      adoptionState.hidden = false;
    }
    coats2.replaceChildren();
    for (const candidate of KENNEL_CATALOG.filter((candidate2) => candidate2.model === entry.model)) {
      const swatch = button("kennel-coat", coatNames.get(candidate.coat));
      swatch.setAttribute("aria-pressed", String(chosenCoat === candidate.coat));
      swatch.append(kennelPortrait(doc, candidate));
      swatch.addEventListener("click", () => {
        chosenCoat = candidate.coat;
        for (const other of coats2.children) other.setAttribute("aria-pressed", String(other === swatch));
        showDog();
      });
      coats2.append(swatch);
    }
  }
  function renderTraining() {
    const { dog: dog2, entry } = selection2;
    training2.replaceChildren();
    const tip = node("p", "kennel-stat-tip");
    tip.setAttribute("role", "status");
    tip.id = "kennel-stat-tip";
    tip.hidden = true;
    let activeHelp;
    for (const skill of DOG_TRAINING_CATALOG) {
      const state = dog2 ? trainingAvailability(profile2, dog2.id, skill.id) : { ...dogStatRange(entry.id, skill.id), level: 0, cost: null };
      const row = node("div", "kennel-training-row");
      const progress = `${skill.name}, ${state.base} base paws, ${state.level} of ${state.upgrades} upgrades`;
      const currentTier = skill.describe(state.base - 1 + state.level);
      const nextTier = state.cost === null ? null : skill.describe(state.base + state.level);
      const reason = state.reason === "locked" ? `Reach meadow ${state.meadow}` : state.reason === "points" ? boneShortfall(state.cost - profile2.points) : "";
      const info = button("kennel-training-info", progress);
      info.setAttribute("aria-controls", tip.id);
      info.setAttribute("aria-expanded", "false");
      info.title = skill.name;
      info.addEventListener("click", () => {
        const willShow = activeHelp !== info;
        activeHelp?.setAttribute("aria-expanded", "false");
        activeHelp = willShow ? info : null;
        info.setAttribute("aria-expanded", String(willShow));
        tip.hidden = !willShow;
        tip.textContent = `${skill.name} · ${dog2 ? reason || nextTier || "Fully trained" : currentTier}`;
      });
      info.append(icon(skill.id, "kennel-stat-icon"));
      const meter = node("span", "kennel-paw-meter");
      for (let tier = 0; tier < state.base; tier++) meter.append(icon("paw", "kennel-paw is-base"));
      for (let tier = 0; tier < state.upgrades; tier++)
        meter.append(icon("paw", tier < state.level ? "kennel-paw is-trained" : "kennel-paw"));
      info.append(meter);
      row.append(info);
      if (dog2 && state.cost !== null) {
        const label2 = [`Train ${dog2.name} in ${skill.name} for ${bonePrice(state.cost)}`, nextTier, reason].filter(Boolean).join(". ");
        const action = button("kennel-action", label2);
        action.title = label2;
        action.dataset.kennelTrain = skill.id;
        action.disabled = !state.available;
        action.append(icon("bone"), node("span", "", state.cost.toLocaleString()));
        action.addEventListener("click", () => {
          if (!buyDogTraining(profile2, dog2.id, skill.id, state.level).ok) return;
          save(`${skill.name}, ${state.level + 1} upgrades`);
          renderTraining();
          const next = training2.querySelector(`[data-kennel-train="${skill.id}"]:not(:disabled)`);
          (next ?? currentCard())?.focus({ preventScroll: true });
        });
        row.append(action);
      }
      training2.append(row);
    }
    training2.append(tip);
  }
  function save(message) {
    balance.textContent = profile2.points.toLocaleString();
    wallet.setAttribute("aria-label", bonePrice(profile2.points));
    notice.textContent = message;
    onChange?.(profile2);
  }
  adoption.addEventListener("submit", (event) => {
    event.preventDefault();
    if (selection2.dog) return;
    const { entry } = selection2;
    const result = adoptKennelDog(profile2, entry.id, name.value, chosenCoat);
    if (!result.ok) return;
    kennel2 = validateKennel(profile2.kennel);
    selection2 = { entry, dog: result.dog };
    chosenCoat = result.dog.coat;
    save(`${result.dog.name} joined your kennel.`);
    renderCatalog();
    renderSelection();
    currentCard()?.focus();
  });
  catalog2.addEventListener("keydown", (event) => {
    const cards = [...catalog2.children];
    const position = cards.indexOf(event.target);
    if (position < 0) return;
    const next = { ArrowLeft: position - 1, ArrowRight: position + 1, Home: 0, End: cards.length - 1 }[event.key];
    if (next === void 0) return;
    event.preventDefault();
    const card = cards[Math.max(0, Math.min(cards.length - 1, next))];
    card.click();
    card.focus();
  });
  balance.textContent = profile2.points.toLocaleString();
  wallet.setAttribute("aria-label", bonePrice(profile2.points));
  renderCatalog();
  renderSelection();
  return preview2.dispose;
}
const roleName = (position) => position === 1 ? "Player" : `Partner ${position - 1}`;
const bones = (amount) => `${amount.toLocaleString()} ${amount === 1 ? "bone" : "bones"}`;
function mountMeadowParty(root, { profile: profile2, onConfirm, onCancel, mountPreview = mountDogPreview }) {
  const draft = structuredClone(profile2);
  draft.kennel = validateKennel(draft.kennel);
  const doc = root.ownerDocument;
  const element = (tag, className, text = "") => {
    const item = doc.createElement(tag);
    item.className = className;
    item.textContent = text;
    return item;
  };
  const action = (className, label2, handler) => {
    const button = element("button", className, label2);
    button.type = "button";
    button.addEventListener("click", handler);
    return button;
  };
  const panel = element("section", "meadow-party");
  const stage = element("div", "dog-preview dog-preview-crew");
  const positions = element("div", "party-positions");
  positions.setAttribute("role", "group");
  positions.setAttribute("aria-label", "Party positions");
  const wallet = element("div", "party-balance");
  const picker = element("section", "party-picker");
  const notice = element("div", "party-notice");
  notice.setAttribute("role", "status");
  const actions = element("div", "party-actions");
  const start = action("primary", "Enter meadow", async () => {
    start.disabled = positions.inert = picker.inert = true;
    notice.textContent = "Loading your dogs…";
    try {
      await onConfirm(structuredClone(draft));
      notice.textContent = "";
    } catch {
      notice.textContent = "Could not load your team. Try entering the meadow again.";
    } finally {
      start.disabled = positions.inert = picker.inert = false;
    }
  });
  actions.append(action("secondary", "Cancel", onCancel), start);
  panel.append(stage, positions, wallet, picker, notice, actions);
  root.replaceChildren(panel);
  const preview2 = mountPreview(stage);
  let selected = null;
  function dogName(dog2) {
    const dogs2 = draft.kennel.dogs;
    const copies = dogs2.filter((other) => other.name === dog2.name);
    return copies.length > 1 ? `${dog2.name} · Dog ${dogs2.indexOf(dog2) + 1}` : dog2.name;
  }
  function portrait(dog2) {
    const type = KENNEL_CATALOG.find((entry) => entry.id === dog2.catalogId);
    return kennelPortrait(doc, { model: type.model, coat: dog2.coat });
  }
  function pickPosition(position) {
    selected = position;
    notice.textContent = "";
    render();
    const current = picker.querySelector('[aria-pressed="true"]');
    (current ?? picker.querySelector("button:not(:disabled)"))?.focus();
  }
  function assignDog(id) {
    if (!assignKennelDog(draft, selected, id).ok) return;
    const position = selected;
    selected = null;
    render();
    positions.children[position - 1].focus();
    notice.textContent = id === null ? `${roleName(position)} cleared.` : `${roleName(position)} updated.`;
  }
  function positionCard(id, index) {
    const position = index + 1;
    const role = roleName(position);
    const open = position <= draft.kennel.openedSlots;
    const card = action("party-position", "", () => {
      if (!open) {
        const result = buyKennelSlot(draft, position);
        if (!result.ok) return;
        pickPosition(position);
        notice.textContent = result.grantedBuddy ? "Buddy joined your party." : `${role} opened.`;
      } else pickPosition(position);
    });
    card.dataset.partyPosition = String(position);
    card.append(element("strong", "", role));
    if (open) {
      const dog2 = draft.kennel.dogs.find((other) => other.id === id);
      card.setAttribute("aria-pressed", String(selected === position));
      if (dog2) card.append(portrait(dog2));
      card.append(element("span", "", dog2 ? dogName(dog2) : "Empty"));
    } else {
      const state = slotAvailability(draft, position);
      card.disabled = !state.available;
      if (state.reason === "locked") {
        card.append(element("span", "", `Meadow ${state.meadow}`));
        return card;
      }
      const reason = {
        "previous-slot": `Open ${roleName(position - 1)} first`,
        points: `Need ${bones(Math.max(0, state.cost - draft.points))} more`
      }[state.reason];
      const price = element("span", "party-position-price");
      price.append(kennelIcon(doc, "bone"), element("span", "", state.cost.toLocaleString()));
      card.append(price);
      card.setAttribute(
        "aria-label",
        [`Open ${role} for ${bones(state.cost)}`, reason, state.grantsBuddy && "Includes Buddy"].filter(Boolean).join(". ")
      );
      if (reason) card.append(element("small", "", reason));
      if (state.grantsBuddy) card.append(element("small", "", "Includes Buddy"));
    }
    return card;
  }
  function dogCard(dog2) {
    const current = draft.kennel.lineup.indexOf(dog2.id) + 1;
    const button = action("party-dog", "", () => assignDog(dog2.id));
    button.dataset.partyDog = dog2.id;
    const blocked = current === 1 && selected > 1 && !draft.kennel.lineup[selected - 1];
    button.disabled = blocked;
    button.setAttribute("aria-pressed", String(current === selected));
    button.append(
      portrait(dog2),
      element("strong", "", dogName(dog2)),
      element("small", "", coatNames.get(dog2.coat)),
      element("small", "", blocked ? "Choose a new Player first" : current ? roleName(current) : "Available")
    );
    return button;
  }
  function render() {
    const kennel2 = draft.kennel;
    const assigned = kennel2.lineup.filter(Boolean).map((id) => {
      const dog2 = kennel2.dogs.find((item) => item.id === id);
      const { model } = KENNEL_CATALOG.find((entry) => entry.id === dog2.catalogId);
      return { id, catalogId: dog2.catalogId, model, coat: dog2.coat };
    });
    preview2.show(assigned);
    positions.replaceChildren(...kennel2.lineup.map(positionCard));
    const cost = profile2.points - draft.points;
    wallet.textContent = cost > 0 ? `Spend ${bones(cost)} on entry · ${bones(draft.points)} left` : `Balance · ${bones(draft.points)}`;
    picker.replaceChildren();
    picker.hidden = selected === null;
    if (selected === null) return;
    const dogs2 = element("div", "party-dogs");
    dogs2.append(...kennel2.dogs.map(dogCard));
    picker.append(element("h3", "", `Choose a dog for ${roleName(selected)}`), dogs2);
    if (selected > 1 && kennel2.lineup[selected - 1])
      picker.append(action("party-clear", `Clear ${roleName(selected)}`, () => assignDog(null)));
  }
  render();
  return preview2.dispose;
}
const roughChance = { "value": 0.48, "_comment": "Independent seeded rough-pasture chance on public level 6 onward; implementation frequency, not a user-approved cadence.", "min": 0, "max": 1 };
const roughClumps = { "value": 2e3, "_comment": "Hard cap on broad volumetric grass rosettes; dense cores and low loose fringes replace solid pasture discs.", "min": 0, "max": 2400 };
const roughPatches = { "value": 24, "_comment": "Maximum dense grass-cluster anchors. These control density only and never create ground polygons.", "min": 0, "max": 32 };
const roughRocks = { "value": 8, "_comment": "Maximum seeded physical pasture boulders outside routes, spawns, goals, water and structures; shares the existing 260-obstacle ceiling.", "min": 0, "max": 12 };
const settings$4 = {
  roughChance,
  roughClumps,
  roughPatches,
  roughRocks
};
const PASTURE = resolveConfig(settings$4, "pasture", CONFIG_CONTRACTS.pasture);
const SETTINGS$2 = PASTURE;
const distance$8 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function randomStream$1(seed) {
  let state = seed >>> 0;
  return () => (state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296;
}
function segmentDistance$4(p, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
}
const nearLine = (point, points, reach) => points.slice(1).some((b, i) => segmentDistance$4(point, points[i], b) < reach);
function roughPastureEnabled(level2) {
  if (level2.index < 5 || level2.showcase) return false;
  let value = ((level2.seed ?? 0) ^ Math.imul(level2.index + 1, 2654435769) ^ 1885434740) >>> 0;
  value = Math.imul(value ^ value >>> 16, 569420461) >>> 0;
  return value / 4294967296 < SETTINGS$2.roughChance;
}
function candidates(level2, random) {
  const segments = [];
  let total = 0;
  for (const road2 of level2.roads)
    for (let i = 1; i < road2.points.length; i++) {
      const a = road2.points[i - 1], b = road2.points[i], length = distance$8(a, b);
      if (length) {
        total += length;
        segments.push({ a, b, length, end: total, width: road2.width });
      }
    }
  return (radius, roadside = true) => {
    if (roadside && total) {
      const at = random() * total, segment = segments.find((s) => s.end >= at);
      const t = (at - segment.end + segment.length) / segment.length;
      const dx = (segment.b.x - segment.a.x) / segment.length, dz = (segment.b.z - segment.a.z) / segment.length;
      const offset = (segment.width / 2 + radius + 1 + random() * 1.2) * (random() < 0.5 ? -1 : 1);
      return {
        x: segment.a.x + dx * t * segment.length - dz * offset,
        z: segment.a.z + dz * t * segment.length + dx * offset
      };
    }
    const b = level2.bounds;
    return { x: b.minX + random() * (b.maxX - b.minX), z: b.minZ + random() * (b.maxZ - b.minZ) };
  };
}
function pastureGrassSites(level2, clear) {
  if (!roughPastureEnabled(level2)) return [];
  const random = randomStream$1(level2.seed ^ 1196573011), candidate = candidates(level2, random), anchors = [];
  for (let attempt = 0; attempt < SETTINGS$2.roughPatches * 18 && anchors.length < SETTINGS$2.roughPatches; attempt++) {
    const radius = 1.6 + random() * 1.3, point = candidate(radius, attempt % 5 !== 0);
    if (!clear(point.x, point.z, radius + 0.65) || anchors.some((p) => distance$8(p, point) < (p.radius + radius) * 0.8))
      continue;
    anchors.push({ ...point, radius });
  }
  const sites = [];
  if (!anchors.length) return sites;
  for (let i = 0; i < SETTINGS$2.roughClumps * 2 && sites.length < SETTINGS$2.roughClumps; i++) {
    const anchor = anchors[i % anchors.length], angle = random() * Math.PI * 2;
    const fringe = random() < 0.18, reach = Math.sqrt(random()) * anchor.radius * (fringe ? 1.18 : 0.92);
    const x = anchor.x + Math.cos(angle) * reach, z = anchor.z + Math.sin(angle) * reach * 0.72;
    const scale = (fringe ? 0.52 : 0.82) + random() * 0.35;
    if (!clear(x, z, 0.65 * scale)) continue;
    sites.push({ x, z, scale, heading: random() * Math.PI * 2 });
  }
  return sites;
}
function addPastureRocks(level2, canPlace) {
  if (!roughPastureEnabled(level2)) return;
  const random = randomStream$1(level2.seed ^ 1380926283), candidate = candidates(level2, random);
  const limit = Math.min(SETTINGS$2.roughRocks, Math.max(0, 260 - level2.obstacles.length));
  let count = 0;
  for (let attempt = 0; attempt < limit * 60 && count < limit; attempt++) {
    const radius = 1.05 + random() * 1.05, point = candidate(radius + 3, attempt % 5 !== 0);
    if (!canPlace(point.x, point.z, radius + 1)) continue;
    if (distance$8(point, level2.spawn) < radius + 18 || distance$8(point, level2.dog) < radius + 12 || distance$8(point, level2.target) < level2.target.radius + radius + 12)
      continue;
    if (level2.animals.some((a) => distance$8(a, point) < radius + 4)) continue;
    if (level2.roads.some((road2) => nearLine(point, road2.points, road2.width / 2 + radius + 3))) continue;
    if (level2.rivers.some((river2) => nearLine(point, river2.points, river2.width / 2 + radius + 4))) continue;
    if (level2.fenceSegments.some((wall) => segmentDistance$4(point, wall.a, wall.b) < radius + 4)) continue;
    level2.obstacles.push({
      ...point,
      radius,
      kind: "rock",
      heading: random() * Math.PI * 2,
      height: 0.65 + random() * 0.8,
      variant: count % 3
    });
    count++;
  }
}
const GAMEPLAY$5 = resolveConfig(settings$8, "gameplay", CONFIG_CONTRACTS.gameplay);
const COW_SCALES = Object.freeze([1, 13 / 12, 7 / 6, 1.25]);
function animalScale(animal) {
  if (animal?.type !== "cow" || !Number.isFinite(animal.scale)) return 1;
  return COW_SCALES.reduce(
    (best, scale) => Math.abs(scale - animal.scale) < Math.abs(best - animal.scale) ? scale : best,
    1
  );
}
const animalRadius = (animal) => animal?.type === "cow" ? GAMEPLAY$5.body.cowRadius * animalScale(animal) : GAMEPLAY$5.body.sheepRadius;
const unlockIndex = { "value": 5, "_comment": "First zero-based campaign index eligible for rolling terrain; public levels 1–5 stay flat.", "min": 5, "max": 99 };
const selectionProbability = { "value": 0.65, "_comment": "Seeded rolling-meadow probability after unlock; an implementation tuning choice.", "min": 0, "max": 1 };
const maximumRelief = { "value": 9, "_comment": "Experimental hard ceiling on total playable relief, doubled from the accepted 4.5m profile; all traversable grades remain at most30degrees.", "min": 0.1, "max": 9 };
const maximumSlopeDegrees = { "value": 30, "_comment": "Fixed agreed hard cap on traversable terrain/support grades. Lower caps require re-deriving the analytic field and bridge parameters; this is not an independent tuning knob.", "min": 30, "max": 30 };
const waveAmplitude = { "value": 3.8, "_comment": "Experimental pasture-wave amplitude, doubled alongside its horizontal length scales to increase actual relief while preserving wave gradients.", "min": 0, "max": 3.8 };
const valleyLift = { "value": 4, "_comment": "Experimental mean pasture lift above channel floor, doubled to4m; river normalization still preserves its wet edge.", "min": 4, "max": 4 };
const channelDepth = { "value": 0.3, "_comment": "Channel floor below the smooth downstream reference plane.", "min": 0.3, "max": 0.3 };
const waterDepth = { "value": 0.075, "_comment": "River surface above its channel floor.", "min": 0.06, "max": 0.075 };
const downstreamDrop = { "value": 0.12, "_comment": "Half of the bounded smooth downhill river elevation range.", "min": 0, "max": 0.12 };
const bridgeLift = { "value": 0.32, "_comment": "Maximum smooth deck lift above channel terrain; joins with zero end derivative.", "min": 0.3, "max": 0.32 };
const poolMaximumSlopeDegrees = { "value": 3, "_comment": "Large rain pools require grades strictly below this threshold across their footprint.", "min": 0.1, "max": 3 };
const poolMaximumHeightRange = { "value": 0.035, "_comment": "Maximum ground height variation across one standing-water footprint.", "min": 5e-3, "max": 0.035 };
const poolLowlandHeight = { "value": 0.31, "_comment": "Maximum pool ground elevation above the local downstream reference.", "min": 0, "max": 0.31 };
const waterEdgeInset = { "value": 0.2, "_comment": "Extra channel-bed width beyond the physical water ribbon; retains full-width water through sampled bends.", "min": 0.2, "max": 0.25 };
const lowlandBlendWidth = { "value": 2.5, "_comment": "Smooth analytic transition from low channel verge to stronger banks; broad enough for continuous shared ground and road sampling.", "min": 2.5, "max": 2.5 };
const bankShelfWidth = { "value": 2, "_comment": "Narrow lowland verge away from bridges; hill waves can rise close to ordinary riverbanks.", "min": 2, "max": 2 };
const bridgeShelfWidth = { "value": 9, "_comment": "Local low-gradient landing corridor beside each bridge; fades along the river rather than flattening every bank.", "min": 9, "max": 9 };
const bridgeBlendLength = { "value": 10, "_comment": "Gaussian length along each river for smooth transitions between gentle bridge approaches and higher banks.", "min": 10, "max": 10 };
const bankRiseScale = { "value": 1.9, "_comment": "Experimental dry-bank distance expansion reduced from2 to1.9 to widen the higher valley transition and preserve the30-degree maximum grade. This is a support-grade correction, not the deferred compact-bank feature.", "min": 1.9, "max": 1.9 };
const elevatedBridgeChance = { "value": 0.35, "_comment": "Independent seeded chance for a rolling meadow to offer higher-bank crossings on its first river.", "min": 0, "max": 1 };
const elevatedBridgeBankSetback = { "value": 2.75, "_comment": "Compact elevated spans land on raised banks within 2.75m of each physical water edge.", "min": 2.75, "max": 2.75 };
const elevatedBridgeMinimumClearance = { "value": 0.25, "_comment": "Both full-width landing banks must stand at least this far above local water to select an elevated crossing.", "min": 0.25, "max": 0.25 };
const elevatedBridgeCrown = { "value": 0.08, "_comment": "Gentle smooth crown above the bank-to-bank deck chord; zero height and grade offset at landings.", "min": 0.08, "max": 0.08 };
const elevatedBridgeTangentPower = { "value": 12, "_comment": "Localizes exact bank tangent matching near each landing so stronger pasture crests cannot pull the elevated deck down into the channel.", "min": 12, "max": 12 };
const elevatedBridgeMaximumLandingSlopeDegrees = { "value": 20, "_comment": "Candidate bank footprints must have gentler grades than the hard30-degree traversable cap.", "min": 20, "max": 20 };
const elevatedBridgeRiverSeparation = { "value": 5, "_comment": "Extra separation before the first river when elevated bridges share a meadow with a second crossing, retaining room around extended rails.", "min": 5, "max": 5 };
const elevatedBridgeApproachPadding = { "value": 3, "_comment": "Extra common dry turning-plane clearance beyond first-river approaches on elevated-crossing candidates.", "min": 3, "max": 3 };
const waveLengths = { "value": [11, 15, 19], "_comment": "Experimental rounded-wave length scales doubled with amplitude; wider hills preserve the maximum slope while doubling relief.", "min": 11, "max": 19 };
const waveWeights = { "value": [0.7, 0.2, 0.1], "_comment": "Normalized hill-wave weights. A dominant primary wave prevents cancellation from flattening the visible crest/valley pattern.", "min": 0, "max": 1 };
const poolSearchOffsets = { "value": [5.5, -5.5, 6.5, -6.5, 8, -8, 10, -10, 12, -12, 16, -16], "_comment": "Deterministic lateral journey-verge fallback offsets for finding eligible lowland pools on stronger rolling relief. Placement remains capped by maxPuddles and physical eligibility.", "min": -16, "max": 16 };
const bankVariation = { "value": 0.7, "min": 0, "max": 1, "_comment": "Seeded change in ordinary low-bank shelf width, metres." };
const bankVariationLength = { "value": 13, "min": 10, "max": 30, "_comment": "Length scale of the smooth seeded bank-width variation." };
const compactBankLiftFraction = { "value": 0.25, "min": 0.1, "max": 0.5, "_comment": "Fraction of remaining pasture rise reached beside compact elevated crossings; retuned for the accepted doubled hill relief." };
const soilStartDegrees = { "value": 18, "min": 0, "max": 30, "_comment": "Slope where grass begins blending into granular soil." };
const soilFullDegrees = { "value": 32, "min": 31, "max": 60, "_comment": "Slope where ground becomes fully granular soil." };
const maximumBankSlopeDegrees = { "value": 80, "min": 40, "max": 80, "_comment": "User-authorized cap for localized compact bank faces; pasture and bridge support remain limited to30degrees. This cap is checked by measurements, not enforced by clipping the smooth surface." };
const elevatedBridgeFieldClearance = { "value": 7, "min": 7, "max": 7, "_comment": "Retain established meadow layout breathing room independently of compact bridge span setbacks; avoids moving scenery and goals closer to spawn." };
const settings$3 = {
  unlockIndex,
  selectionProbability,
  maximumRelief,
  maximumSlopeDegrees,
  waveAmplitude,
  valleyLift,
  channelDepth,
  waterDepth,
  downstreamDrop,
  bridgeLift,
  poolMaximumSlopeDegrees,
  poolMaximumHeightRange,
  poolLowlandHeight,
  waterEdgeInset,
  lowlandBlendWidth,
  bankShelfWidth,
  bridgeShelfWidth,
  bridgeBlendLength,
  bankRiseScale,
  elevatedBridgeChance,
  elevatedBridgeBankSetback,
  elevatedBridgeMinimumClearance,
  elevatedBridgeCrown,
  elevatedBridgeTangentPower,
  elevatedBridgeMaximumLandingSlopeDegrees,
  elevatedBridgeRiverSeparation,
  elevatedBridgeApproachPadding,
  waveLengths,
  waveWeights,
  poolSearchOffsets,
  bankVariation,
  bankVariationLength,
  compactBankLiftFraction,
  soilStartDegrees,
  soilFullDegrees,
  maximumBankSlopeDegrees,
  elevatedBridgeFieldClearance
};
const TERRAIN = resolveConfig(settings$3, "terrain", CONFIG_CONTRACTS.terrain);
const GROUND_SURFACE_OFFSET = -0.035;
const radians = (degrees) => degrees * Math.PI / 180;
const clamp$b = (value, low, high) => Math.max(low, Math.min(high, value));
function randomStream(seed) {
  let state = seed >>> 0;
  return () => {
    state += 1831565813;
    let value = Math.imul(state ^ state >>> 15, 1 | state);
    value ^= value + Math.imul(value ^ value >>> 7, 61 | value);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}
function elevatedBridgeMeadow(index, seed) {
  return index >= TERRAIN.unlockIndex && randomStream(seed ^ 1413829202)() < TERRAIN.selectionProbability && randomStream(seed ^ 1162626390)() < TERRAIN.elevatedBridgeChance;
}
function createTerrain(level2, { angle, halfV, channels }) {
  const random = randomStream(level2.seed ^ 1413829202);
  const selected = random() < TERRAIN.selectionProbability;
  const terrain2 = {
    enabled: level2.index >= TERRAIN.unlockIndex && selected,
    kind: level2.index >= TERRAIN.unlockIndex && selected ? "rolling" : "flat",
    cosine: Math.cos(angle),
    sine: Math.sin(angle),
    downstreamExtent: halfV,
    phases: Array.from({ length: 3 }, () => random() * Math.PI * 2),
    channels: channels.map((channel, index) => {
      const wetRadius = channel.width / 2 + TERRAIN.waterEdgeInset;
      return {
        base: channel.base,
        phase: channel.phase,
        primaryScale: channel.primaryScale,
        secondaryScale: channel.secondaryScale,
        primaryAmplitude: channel.primaryAmplitude,
        secondaryAmplitude: channel.secondaryAmplitude,
        wetRadius,
        bankPhase: random() * Math.PI * 2,
        elevatedBanks: (level2.rivers?.[index]?.bridges || []).filter((bridge2) => bridge2.elevated).map((bridge2) => ({
          coordinate: -bridge2.x * Math.sin(angle) + bridge2.z * Math.cos(angle),
          halfWidth: bridge2.width / 2 + 1
        })),
        bridgeCoordinates: (level2.rivers?.[index]?.bridges || []).filter((bridge2) => !bridge2.elevated).map((bridge2) => -bridge2.x * Math.sin(angle) + bridge2.z * Math.cos(angle))
      };
    }),
    maximumRelief: TERRAIN.maximumRelief,
    maximumSlopeDegrees: TERRAIN.maximumSlopeDegrees
  };
  if (Math.abs(TERRAIN.waveWeights.reduce((sum, weight) => sum + weight, 0) - 1) > 1e-12)
    throw new RangeError("terrain: waveWeights must sum to one to preserve the relief budget");
  const reliefBound = TERRAIN.valleyLift + TERRAIN.waveAmplitude + 2 * TERRAIN.downstreamDrop + TERRAIN.bridgeLift;
  if (reliefBound > TERRAIN.maximumRelief + 1e-12)
    throw new RangeError("terrain: configured relief exceeds maximumRelief");
  if (TERRAIN.poolMaximumSlopeDegrees >= TERRAIN.maximumSlopeDegrees)
    throw new RangeError("terrain: pool grade must be below traversable grade");
  return terrain2;
}
function coordinates(terrain2, x, z) {
  return { u: x * terrain2.cosine + z * terrain2.sine, v: -x * terrain2.sine + z * terrain2.cosine };
}
function downstream(terrain2, v2) {
  const t = Math.tanh(v2 / terrain2.downstreamExtent);
  return {
    height: TERRAIN.downstreamDrop * t,
    derivative: TERRAIN.downstreamDrop * (1 - t * t) / terrain2.downstreamExtent
  };
}
function bankShelf(channel, v2) {
  let remaining = 1, derivative = 0;
  for (const coordinate of channel.bridgeCoordinates) {
    const delta = (v2 - coordinate) / TERRAIN.bridgeBlendLength;
    const weight = Math.exp(-delta * delta / 2);
    derivative = derivative * (1 - weight) + remaining * weight * delta / TERRAIN.bridgeBlendLength;
    remaining *= 1 - weight;
  }
  const range = TERRAIN.bridgeShelfWidth - TERRAIN.bankShelfWidth;
  const variation = TERRAIN.bankVariation * Math.sin(v2 / TERRAIN.bankVariationLength + channel.bankPhase);
  return {
    value: TERRAIN.bankShelfWidth + variation * remaining + range * (1 - remaining),
    derivative: TERRAIN.bankVariation / TERRAIN.bankVariationLength * Math.cos(v2 / TERRAIN.bankVariationLength + channel.bankPhase) * remaining + variation * derivative - range * derivative
  };
}
const softplus = (value) => Math.max(value, 0) + Math.log1p(Math.exp(-Math.abs(value)));
const sigmoid = (value) => 1 / (1 + Math.exp(-value));
function valleyDistance(distance2, radius, shelf) {
  const edge = radius + shelf, blend = TERRAIN.lowlandBlendWidth;
  const t = Math.tanh(distance2 / radius), amplitude = radius / Math.tanh(1);
  const a = (distance2 - edge) / blend, b = (-distance2 - edge) / blend;
  return {
    value: amplitude * t + TERRAIN.bankRiseScale * blend * (softplus(a) - softplus(b)),
    derivative: amplitude * (1 - t * t) / radius + TERRAIN.bankRiseScale * (sigmoid(a) + sigmoid(b)),
    shelfDerivative: TERRAIN.bankRiseScale * (-sigmoid(a) + sigmoid(b))
  };
}
function smoothRise(value) {
  const t = clamp$b(value, 0, 1);
  return { value: t ** 3 * (10 - 15 * t + 6 * t * t), derivative: 30 * t * t * (1 - t) ** 2 };
}
function groundSample(level2, x, z) {
  const terrain2 = level2?.terrain;
  if (!terrain2?.enabled) return { height: 0, dx: 0, dz: 0 };
  const { u, v: v2 } = coordinates(terrain2, x, z), phases = terrain2.phases;
  const [primaryLength, secondaryLength, diagonalLength] = TERRAIN.waveLengths;
  const [primaryWeight, secondaryWeight, diagonalWeight] = TERRAIN.waveWeights;
  const a = u / primaryLength + phases[0];
  const b = v2 / secondaryLength + phases[1];
  const c = (u + v2) / diagonalLength + phases[2];
  const lift = TERRAIN.valleyLift + TERRAIN.waveAmplitude * (primaryWeight * Math.sin(a) + secondaryWeight * Math.sin(b) + diagonalWeight * Math.sin(c));
  const liftU = TERRAIN.waveAmplitude * (primaryWeight * Math.cos(a) / primaryLength + diagonalWeight * Math.cos(c) / diagonalLength);
  const liftV = TERRAIN.waveAmplitude * (secondaryWeight * Math.cos(b) / secondaryLength + diagonalWeight * Math.cos(c) / diagonalLength);
  let mask = 1, maskU = 0, maskV = 0;
  for (const channel of terrain2.channels) {
    const a2 = v2 / channel.primaryScale + channel.phase, b2 = v2 / channel.secondaryScale + channel.phase;
    const center2 = channel.base + Math.sin(a2) * channel.primaryAmplitude + Math.sin(b2) * channel.secondaryAmplitude;
    const derivative = Math.cos(a2) * channel.primaryAmplitude / channel.primaryScale + Math.cos(b2) * channel.secondaryAmplitude / channel.secondaryScale;
    const shelf = bankShelf(channel, v2);
    const mapped = valleyDistance(u - center2, channel.wetRadius, shelf.value);
    const edge = valleyDistance(channel.wetRadius, channel.wetRadius, shelf.value);
    const distance2 = mapped.value, radiusSquared = edge.value ** 2;
    const exponent = -Math.log1p(-TERRAIN.waterDepth / lift) / radiusSquared;
    const exponentDerivative = -TERRAIN.waterDepth / (lift * (lift - TERRAIN.waterDepth) * radiusSquared);
    const gaussian = Math.exp(-distance2 * distance2 * exponent);
    let nextMask = 1 - gaussian;
    let du2 = gaussian * (2 * distance2 * exponent * mapped.derivative + distance2 * distance2 * exponentDerivative * liftU);
    const mappedV = -mapped.derivative * derivative + mapped.shelfDerivative * shelf.derivative;
    const exponentV = exponentDerivative * liftV - 2 * exponent * edge.shelfDerivative * shelf.derivative / edge.value;
    let dv2 = gaussian * (2 * distance2 * exponent * mappedV + distance2 * distance2 * exponentV);
    const signedDistance = u - center2;
    const span = TERRAIN.elevatedBridgeBankSetback - 0.5;
    const rise = smoothRise((Math.abs(signedDistance) - channel.wetRadius - 0.25) / span);
    const riseU = rise.derivative * Math.sign(signedDistance) / span;
    for (const bank of channel.elevatedBanks) {
      const delta = v2 - bank.coordinate;
      const fade = smoothRise((Math.abs(delta) - bank.halfWidth) / TERRAIN.bridgeBlendLength);
      const weight = 1 - fade.value;
      const weightV = -fade.derivative * Math.sign(delta) / TERRAIN.bridgeBlendLength;
      const blend = rise.value * weight * TERRAIN.compactBankLiftFraction;
      const blendU = riseU * weight * TERRAIN.compactBankLiftFraction;
      const blendV = (-riseU * derivative * weight + rise.value * weightV) * TERRAIN.compactBankLiftFraction;
      du2 = du2 * (1 - blend) + (1 - nextMask) * blendU;
      dv2 = dv2 * (1 - blend) + (1 - nextMask) * blendV;
      nextMask += (1 - nextMask) * blend;
    }
    maskU = maskU * nextMask + mask * du2;
    maskV = maskV * nextMask + mask * dv2;
    mask *= nextMask;
  }
  const flow2 = downstream(terrain2, v2);
  const du = liftU * mask + lift * maskU, dv = flow2.derivative + liftV * mask + lift * maskV;
  return {
    height: flow2.height - TERRAIN.channelDepth + lift * mask,
    dx: du * terrain2.cosine - dv * terrain2.sine,
    dz: du * terrain2.sine + dv * terrain2.cosine
  };
}
function groundHeight(level2, x, z) {
  return groundSample(level2, x, z).height;
}
function terrainNormal(level2, x, z) {
  const { dx, dz } = groundSample(level2, x, z), length = Math.hypot(dx, 1, dz);
  return { x: -dx / length, y: 1 / length, z: -dz / length };
}
function terrainSlope(level2, x, z) {
  const { dx, dz } = groundSample(level2, x, z);
  return Math.atan(Math.hypot(dx, dz));
}
function riverSurfaceHeight(level2, river2, x, z) {
  if (!level2?.terrain?.enabled) return 0.018;
  const { v: v2 } = coordinates(level2.terrain, x, z);
  return downstream(level2.terrain, v2).height - TERRAIN.channelDepth + TERRAIN.waterDepth;
}
function bridgeSurfaceHeight(level2, bridge2, x, z) {
  const forwardX = Math.sin(bridge2.heading), forwardZ = Math.cos(bridge2.heading);
  const along2 = (x - bridge2.x) * forwardX + (z - bridge2.z) * forwardZ;
  if (!level2?.terrain?.enabled) return 0.18 + 0.12 * Math.sin(Math.PI * (along2 / bridge2.length + 0.5));
  if (bridge2.elevated) {
    if (Math.abs(along2) >= bridge2.length / 2) return groundHeight(level2, x, z);
    const lateral = (x - bridge2.x) * forwardZ - (z - bridge2.z) * forwardX;
    const sample = (end) => groundSample(
      level2,
      bridge2.x + forwardX * end * bridge2.length / 2 + forwardZ * lateral,
      bridge2.z + forwardZ * end * bridge2.length / 2 - forwardX * lateral
    );
    const a = sample(-1), b = sample(1), t = clamp$b(along2 / bridge2.length + 0.5, 0, 1);
    const chord = (b.height - a.height) / bridge2.length;
    const nearGrade = a.dx * forwardX + a.dz * forwardZ - chord;
    const farGrade = b.dx * forwardX + b.dz * forwardZ - chord;
    const power = TERRAIN.elevatedBridgeTangentPower;
    return a.height * (1 - t) + b.height * t + bridge2.length * (nearGrade * t * (1 - t) ** power + farGrade * (t - 1) * t ** power) + TERRAIN.elevatedBridgeCrown * (4 * t * (1 - t)) ** 2;
  }
  const fraction = clamp$b(along2 * 2 / bridge2.length, -1, 1);
  return groundHeight(level2, x, z) + TERRAIN.bridgeLift * (1 - fraction ** 4) ** 2;
}
function poolingSite(level2, x, z, radius = 1.5) {
  const samples = [{ x, z }];
  for (const fraction of [0.5, 1])
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      samples.push({ x: x + Math.cos(angle) * radius * fraction, z: z + Math.sin(angle) * radius * fraction });
    }
  let minimum = Infinity, maximum = -Infinity, slope = 0;
  for (const point of samples) {
    const sample = groundSample(level2, point.x, point.z);
    minimum = Math.min(minimum, sample.height);
    maximum = Math.max(maximum, sample.height);
    slope = Math.max(slope, Math.atan(Math.hypot(sample.dx, sample.dz)));
  }
  const terrain2 = level2?.terrain;
  const reference = terrain2?.enabled ? downstream(terrain2, coordinates(terrain2, x, z).v).height : 0;
  const eligible = slope < radians(TERRAIN.poolMaximumSlopeDegrees) && maximum - minimum <= TERRAIN.poolMaximumHeightRange && maximum <= reference + TERRAIN.poolLowlandHeight;
  return { eligible, height: minimum + 8e-3, slope, minimum, maximum };
}
const clamp$a = (v2, lo, hi) => Math.max(lo, Math.min(hi, v2));
const distance$7 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const unit = (x, z) => {
  const d = Math.hypot(x, z);
  return d > 1e-8 ? { x: x / d, z: z / d } : { x: 0, z: 0 };
};
function rng$1(seed) {
  let s = seed >>> 0;
  return () => {
    s += 1831565813;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function closestOnSegment(p, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, t = clamp$a(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return { x: a.x + dx * t, z: a.z + dz * t, t };
}
function segmentDistance$3(p, a, b) {
  return distance$7(p, closestOnSegment(p, a, b));
}
const yawVector = (heading) => ({ x: Math.sin(heading), z: Math.cos(heading) });
function targetLocalPoint(target2, point) {
  const f = yawVector(target2.heading), dx = point.x - target2.x, dz = point.z - target2.z;
  return { forward: dx * f.x + dz * f.z, lateral: dx * f.z - dz * f.x };
}
function targetWorldPoint(target2, forward, lateral) {
  const f = yawVector(target2.heading);
  return { x: target2.x + f.x * forward + f.z * lateral, z: target2.z + f.z * forward - f.x * lateral };
}
function targetFootprint(target2) {
  const halfLength = target2.radius + 1.4, halfWidth = halfLength, forward = yawVector(target2.heading), side = { x: forward.z, z: -forward.x };
  return {
    x: target2.x,
    z: target2.z,
    heading: target2.heading,
    halfLength,
    halfWidth,
    openingWidth: 7,
    forward,
    side,
    corners: [
      [-halfLength, -halfWidth],
      [halfLength, -halfWidth],
      [halfLength, halfWidth],
      [-halfLength, halfWidth]
    ].map(([u, v2]) => targetWorldPoint(target2, u, v2)),
    entrance: targetWorldPoint(target2, -halfLength, 0)
  };
}
function containsTarget(target2, point, bodyRadius = 0) {
  const shape = targetFootprint(target2), local = targetLocalPoint(target2, point), clearance = Math.max(0, bodyRadius);
  return Math.abs(local.forward) <= shape.halfLength - clearance && Math.abs(local.lateral) <= shape.halfWidth - clearance;
}
function withinBridge(bridge2, p, radius) {
  const f = yawVector(bridge2.heading), dx = p.x - bridge2.x, dz = p.z - bridge2.z;
  return Math.abs(dx * f.x + dz * f.z) <= bridge2.length / 2 + radius && Math.abs(dx * f.z - dz * f.x) <= bridge2.width / 2 - radius;
}
const bridgeRailsCache = /* @__PURE__ */ new WeakMap();
function bridgeRails(bridge2) {
  let geometry2 = bridgeRailsCache.get(bridge2);
  if (geometry2) return geometry2;
  const f = yawVector(bridge2.heading), l = { x: f.z, z: -f.x };
  const point = (u, v2) => ({ x: bridge2.x + f.x * u + l.x * v2, z: bridge2.z + f.z * u + l.z * v2 });
  const rails = [-1, 1].map((side) => ({
    a: point(-bridge2.length / 2 - 0.1, side * bridge2.width / 2),
    b: point(bridge2.length / 2 + 0.1, side * bridge2.width / 2),
    radius: 0.05,
    posts: Array.from(
      { length: 4 },
      (_, i) => point(-bridge2.length / 2 + i * bridge2.length / 3, side * bridge2.width / 2)
    )
  }));
  const ends = rails.flatMap((rail) => [rail.a, rail.b]);
  const bounds = {
    minX: Math.min(...ends.map((p) => p.x)),
    maxX: Math.max(...ends.map((p) => p.x)),
    minZ: Math.min(...ends.map((p) => p.z)),
    maxZ: Math.max(...ends.map((p) => p.z))
  };
  geometry2 = { rails, bounds };
  bridgeRailsCache.set(bridge2, geometry2);
  return geometry2;
}
function collidesWithBridgeRails(bridge2, p, radius) {
  const { rails, bounds: b } = bridgeRails(bridge2), e = radius + 0.065;
  if (p.x < b.minX - e || p.x > b.maxX + e || p.z < b.minZ - e || p.z > b.maxZ + e) return false;
  return rails.some(
    (rail) => segmentDistance$3(p, rail.a, rail.b) < radius + rail.radius || rail.posts.some((post) => distance$7(p, post) < radius + 0.065)
  );
}
function pathHitsBridgeRails(bridge2, a, b, radius) {
  const { rails, bounds: box2 } = bridgeRails(bridge2), e = radius + 0.065;
  if (Math.max(a.x, b.x) < box2.minX - e || Math.min(a.x, b.x) > box2.maxX + e || Math.max(a.z, b.z) < box2.minZ - e || Math.min(a.z, b.z) > box2.maxZ + e)
    return false;
  return rails.some(
    (rail) => segmentsTouch(a, b, rail.a, rail.b, radius + rail.radius) || rail.posts.some((post) => segmentDistance$3(post, a, b) < radius + 0.065)
  );
}
function nearbyRiverSegments(river2, p, margin = 4) {
  const points = river2.points, first = points[0], last2 = points.at(-1);
  const axis = Math.abs(last2.x - first.x) > Math.abs(last2.z - first.z) ? "x" : "z";
  const step = points[1][axis] - first[axis], center2 = Math.floor((p[axis] - first[axis]) / step), reach = Math.ceil(margin / Math.abs(step)) + 2;
  const result = [];
  for (let i = Math.max(0, center2 - reach); i < Math.min(points.length - 1, center2 + reach + 1); i++)
    result.push([points[i], points[i + 1]]);
  return result;
}
const riverBoundsCache = /* @__PURE__ */ new WeakMap();
function riverBounds(river2) {
  let b = riverBoundsCache.get(river2);
  if (!b) {
    b = {
      minX: Math.min(...river2.points.map((p) => p.x)),
      maxX: Math.max(...river2.points.map((p) => p.x)),
      minZ: Math.min(...river2.points.map((p) => p.z)),
      maxZ: Math.max(...river2.points.map((p) => p.z))
    };
    riverBoundsCache.set(river2, b);
  }
  return b;
}
function nearWater(river2, p, radius) {
  const b = riverBounds(river2), e = river2.width / 2 + radius;
  if (p.x < b.minX - e || p.x > b.maxX + e || p.z < b.minZ - e || p.z > b.maxZ + e) return false;
  return nearbyRiverSegments(river2, p, e).some(([a, b2]) => segmentDistance$3(p, a, b2) < e);
}
function pathNearRiver(river2, a, b, radius) {
  const box2 = riverBounds(river2), e = river2.width / 2 + radius;
  return Math.max(a.x, b.x) >= box2.minX - e && Math.min(a.x, b.x) <= box2.maxX + e && Math.max(a.z, b.z) >= box2.minZ - e && Math.min(a.z, b.z) <= box2.maxZ + e;
}
function segmentsTouch(a, b, c, d, radius) {
  if (Math.max(a.x, b.x) < Math.min(c.x, d.x) - radius || Math.min(a.x, b.x) > Math.max(c.x, d.x) + radius || Math.max(a.z, b.z) < Math.min(c.z, d.z) - radius || Math.min(a.z, b.z) > Math.max(c.z, d.z) + radius)
    return false;
  const cross2 = (p, q, r) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
  const t1 = cross2(a, b, c), t2 = cross2(a, b, d), t3 = cross2(c, d, a), t4 = cross2(c, d, b);
  if (t1 * t2 < 0 && t3 * t4 < 0) return true;
  return Math.min(segmentDistance$3(a, c, d), segmentDistance$3(b, c, d), segmentDistance$3(c, a, b), segmentDistance$3(d, a, b)) < radius;
}
function gateSegment(gate2) {
  const f = yawVector(gate2.heading), half = gate2.width / 2;
  return {
    a: { x: gate2.x - f.z * half, z: gate2.z + f.x * half },
    b: { x: gate2.x + f.z * half, z: gate2.z - f.x * half },
    kind: "gate",
    material: gate2.material || "wood"
  };
}
const barrierRadius = (segment) => segment.material === "stone" ? 0.3 : 0.18;
function solidSegments(level2) {
  return [...level2.fenceSegments || [], ...(level2.gates || []).filter((g) => g.operable && !g.open).map(gateSegment)];
}
function insideBoundary(level2, p) {
  const polygon = level2.boundary;
  if (!polygon) return true;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if (a.z > p.z !== b.z > p.z && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}
function canOccupy(level2, x, z, radius = 0.55) {
  const p = { x, z }, b = level2.bounds;
  if (x < b.minX + radius + 0.18 || x > b.maxX - radius - 0.18 || z < b.minZ + radius + 0.18 || z > b.maxZ - radius - 0.18)
    return false;
  if (!insideBoundary(level2, p)) return false;
  for (const segment of solidSegments(level2))
    if (segmentDistance$3(p, segment.a, segment.b) < radius + barrierRadius(segment)) return false;
  for (const river2 of level2.rivers || []) {
    if (river2.bridges.some((bridge2) => collidesWithBridgeRails(bridge2, p, radius))) return false;
    const wet = nearWater(river2, p, radius);
    if (wet && !river2.bridges.some((bridge2) => withinBridge(bridge2, p, radius))) return false;
  }
  for (const tree2 of level2.obstacles || []) if (distance$7(p, tree2) < radius + tree2.radius) return false;
  return true;
}
function moveBody(level2, body2, dx, dz, radius = 0.55) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25)), sx = dx / n, sz = dz / n;
  let blockedX = false, blockedZ = false;
  for (let i = 0; i < n; i++) {
    if (canOccupy(level2, body2.x + sx, body2.z + sz, radius)) {
      body2.x += sx;
      body2.z += sz;
    } else {
      if (canOccupy(level2, body2.x + sx, body2.z, radius)) body2.x += sx;
      else if (Math.abs(sx) > 1e-8) blockedX = true;
      if (canOccupy(level2, body2.x, body2.z + sz, radius)) body2.z += sz;
      else if (Math.abs(sz) > 1e-8) blockedZ = true;
    }
  }
  return { blockedX, blockedZ };
}
function clearPath(level2, a, b, radius, solidRails, audible = false) {
  const bounds = level2.bounds;
  for (const p of [a, b])
    if (p.x < bounds.minX + radius + 0.18 || p.x > bounds.maxX - radius - 0.18 || p.z < bounds.minZ + radius + 0.18 || p.z > bounds.maxZ - radius - 0.18)
      return false;
  if (!insideBoundary(level2, a) || !insideBoundary(level2, b)) return false;
  for (const segment of solidSegments(level2)) {
    if (audible && segment.kind !== "boundary" && segment.kind !== "gate" && segment.material !== "stone" && (segment.kind !== "target" || level2.target?.type !== "barn"))
      continue;
    if (segmentsTouch(a, b, segment.a, segment.b, radius + barrierRadius(segment))) return false;
  }
  for (const tree2 of level2.obstacles || []) {
    const reach = radius + tree2.radius;
    if (tree2.x < Math.min(a.x, b.x) - reach || tree2.x > Math.max(a.x, b.x) + reach || tree2.z < Math.min(a.z, b.z) - reach || tree2.z > Math.max(a.z, b.z) + reach)
      continue;
    if (segmentDistance$3(tree2, a, b) < reach) return false;
  }
  for (const river2 of level2.rivers || []) {
    if (solidRails && river2.bridges.some((bridge2) => pathHitsBridgeRails(bridge2, a, b, radius))) return false;
    if (!pathNearRiver(river2, a, b, radius)) continue;
    const n = Math.max(1, Math.ceil(distance$7(a, b) / 0.45));
    for (let i = 0; i <= n; i++) {
      const p = { x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n };
      if (nearWater(river2, p, radius) && !river2.bridges.some((bridge2) => withinBridge(bridge2, p, radius))) return false;
    }
  }
  return true;
}
function hasClearGroundPath(level2, a, b, radius = 0.55) {
  return clearPath(level2, a, b, radius, true);
}
function hasClearPlayerSignal(level2, a, b) {
  return clearPath(level2, a, b, 0.15, false, true);
}
function terrainHeight(level2, x, z) {
  for (const river2 of level2?.rivers || [])
    for (const bridge2 of river2.bridges) {
      if (withinBridge(bridge2, { x, z }, 0)) return bridgeSurfaceHeight(level2, bridge2, x, z);
    }
  return groundHeight(level2, x, z);
}
function wander(points, random, geometry2) {
  const result = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], d = distance$7(a, b), n = Math.max(1, Math.ceil(d / 1.2)), v2 = unit(b.x - a.x, b.z - a.z), phase = random() * Math.PI * 2;
    const amplitude = a.kind === "bridge" || b.kind === "bridge" || a.kind === "gate" || b.kind === "gate" || b.kind === "target" ? 0 : Math.min(1.8, d * 0.045);
    const leg = [];
    for (let j = 1; j <= n; j++) {
      const t = j / n, w = Math.sin(Math.PI * t) * Math.sin(Math.PI * 2 * t + phase) * amplitude;
      leg.push({
        x: a.x + (b.x - a.x) * t - v2.z * w,
        z: a.z + (b.z - a.z) * t + v2.x * w,
        ...j === n && b.kind ? { kind: b.kind } : {}
      });
    }
    const safe = !geometry2 || leg.every((p, j) => hasClearGroundPath(geometry2, j ? leg[j - 1] : a, p, 0.85));
    for (let j = 1; j <= n; j++) {
      const t = j / n;
      result.push(
        safe ? leg[j - 1] : { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, ...j === n && b.kind ? { kind: b.kind } : {} }
      );
    }
  }
  return result;
}
function fieldOutline(rectangles) {
  const xs = [...new Set(rectangles.flatMap((r) => [r.minX, r.maxX]))].sort((a, b) => a - b), zs = [...new Set(rectangles.flatMap((r) => [r.minZ, r.maxZ]))].sort((a, b) => a - b);
  const cells = /* @__PURE__ */ new Set(), key = (x, z) => `${x},${z}`;
  for (let x = 0; x < xs.length - 1; x++)
    for (let z = 0; z < zs.length - 1; z++) {
      const px = (xs[x] + xs[x + 1]) / 2, pz = (zs[z] + zs[z + 1]) / 2;
      if (rectangles.some((r) => px > r.minX && px < r.maxX && pz > r.minZ && pz < r.maxZ)) cells.add(key(x, z));
    }
  const edges = /* @__PURE__ */ new Map(), add = (a, b) => edges.set(key(a.x, a.z), b);
  for (let x = 0; x < xs.length - 1; x++)
    for (let z = 0; z < zs.length - 1; z++)
      if (cells.has(key(x, z))) {
        const a = { x: xs[x], z: zs[z] }, b = { x: xs[x + 1], z: zs[z] }, c = { x: xs[x + 1], z: zs[z + 1] }, d = { x: xs[x], z: zs[z + 1] };
        if (!cells.has(key(x, z - 1))) add(a, b);
        if (!cells.has(key(x + 1, z))) add(b, c);
        if (!cells.has(key(x, z + 1))) add(c, d);
        if (!cells.has(key(x - 1, z))) add(d, a);
      }
  const start = edges.keys().next().value, points = [];
  let current = start;
  do {
    const [x, z] = current.split(",").map(Number);
    points.push({ x, z });
    const next = edges.get(current);
    current = key(next.x, next.z);
  } while (current !== start && points.length <= edges.size);
  return points.filter((p, i) => {
    const a = points[(i + points.length - 1) % points.length], b = points[(i + 1) % points.length];
    return Math.abs((p.x - a.x) * (b.z - p.z) - (p.z - a.z) * (b.x - p.x)) > 1e-8;
  });
}
function angularFields(index, seed, minU, endU, halfV) {
  const random = rng$1(seed ^ 1095912787), kind = ["L", "U", "Z", "step"][Math.floor(random() * 4)], side = random() < 0.5 ? -1 : 1;
  const width = 28 + Math.min((index - 39) * 0.12, 6), bend = endU + 18, reach = halfV + 105 + (index - 39) * 0.55;
  const corners = [
    { x: bend, z: 0 },
    { x: bend, z: side * reach }
  ];
  if (kind === "U") corners.push({ x: minU + 65, z: side * reach });
  if (kind === "Z") corners.push({ x: bend + 110 + (index - 39) * 0.4, z: side * reach });
  if (kind === "step") {
    corners.push({ x: bend - 100, z: side * reach }, { x: bend - 100, z: side * (reach + 105) });
  }
  const rectangles = [{ minX: minU, maxX: bend + width, minZ: -halfV, maxZ: halfV }];
  for (let i = 1; i < corners.length; i++) {
    const a2 = corners[i - 1], b2 = corners[i];
    rectangles.push({
      minX: Math.min(a2.x, b2.x) - width,
      maxX: Math.max(a2.x, b2.x) + width,
      minZ: Math.min(a2.z, b2.z) - width,
      maxZ: Math.max(a2.z, b2.z) + width
    });
  }
  const a = corners.at(-2), b = corners.at(-1), f = unit(b.x - a.x, b.z - a.z);
  return { kind, side, corners, boundary: fieldOutline(rectangles), heading: Math.atan2(f.x, f.z), target: b, width };
}
function createLevel(index = 0, seed = index * 7919 + 42) {
  index = clamp$a(Math.floor(Number(index) || 0), 0, MAX_LEVEL_INDEX);
  seed = Number(seed) >>> 0;
  const sizeRandom = rng$1(seed ^ 1129273171), layoutRandom = rng$1(seed ^ 1296126035);
  const random = rng$1(seed), early = index < 5, count = Math.min(5 + index * 3, 65), roadWidth = index === 1 ? 9.4 : early ? 4.1 : 4.8;
  const elevatedCandidate = elevatedBridgeMeadow(index, seed);
  const breathing = early ? 0 : (elevatedCandidate ? TERRAIN.elevatedBridgeFieldClearance : 0) + 18 + clamp$a((count - 30) * 0.4, 0, 14) + (count > 30 ? 0.1 : 0);
  const expansion = Math.max(0, index - 19), endU = early ? 15 + index * 3 : index >= 39 ? 150 + Math.min(index - 39, 40) * 0.3 : 48 + index * 3 + breathing + expansion * 0.45, minU = early ? -32 : -40, maxU = endU + 15, halfV = early ? 24 : index >= 39 ? 84 + Math.min(expansion * 0.1, 8) : 84 + Math.floor(index / 15) * 14 + expansion * 0.3;
  const targetV = index < 19 ? 0 : (layoutRandom() - 0.5) * Math.min(halfV * 0.7, 24 + expansion * 0.7);
  const quarter = early ? index === 0 ? 0 : seed % 2 * 2 : seed % 4;
  const angle = quarter * Math.PI / 2;
  const transform = (p) => ({
    x: Number((p.x * Math.cos(angle) - p.z * Math.sin(angle)).toFixed(6)),
    z: Number((p.x * Math.sin(angle) + p.z * Math.cos(angle)).toFixed(6)),
    ...p.kind ? { kind: p.kind } : {}
  });
  const heading = Math.PI / 2 - angle;
  const corners = [
    { x: minU, z: -halfV },
    { x: maxU, z: halfV },
    { x: minU, z: halfV },
    { x: maxU, z: -halfV }
  ].map(transform);
  const bounds = {
    minX: Math.min(...corners.map((p) => p.x)),
    maxX: Math.max(...corners.map((p) => p.x)),
    minZ: Math.min(...corners.map((p) => p.z)),
    maxZ: Math.max(...corners.map((p) => p.z))
  };
  if (!early) {
    bounds.minZ = Math.min(bounds.minZ, -halfV);
    bounds.maxZ = Math.max(bounds.maxZ, halfV);
  }
  const target2 = {
    ...transform({ x: endU, z: targetV }),
    radius: 4.7 + Math.sqrt(count) * 0.2,
    type: index % 3 === 2 ? "barn" : index % 3 === 1 ? "field" : "pen",
    heading
  };
  const spawn = transform({ x: early ? -20 : -26, z: 0 }), dog2 = transform({ x: early ? -26 : -33, z: 0 });
  const routeCount = early ? 1 : index < 15 ? index % 2 === 1 ? 2 : 1 : index % 3 === 0 ? 3 : 2;
  const gateU = early ? endU - 21 : endU - 32;
  const riverBases = index === 0 ? [] : early ? [index === 1 ? -10 : -12] : index >= 15 ? [gateU - breathing - 48, gateU - breathing - 23] : [gateU - breathing - 23];
  const meandering = index >= 19 && rng$1(seed ^ 1296384334)() < 0.55;
  if (meandering && riverBases.length > 1) riverBases[0] -= 15;
  if (elevatedCandidate && riverBases.length > 1) riverBases[0] -= TERRAIN.elevatedBridgeRiverSeparation;
  const riverFunctions = riverBases.map((base) => {
    const phase = random() * Math.PI * 2;
    const channel = {
      base,
      phase,
      width: early ? 3.1 : 3.7 + Math.min(index * 0.025, 1.8),
      primaryScale: meandering ? 32 : 21,
      secondaryScale: meandering ? 12 : 8,
      primaryAmplitude: meandering ? 6 : 2.4,
      secondaryAmplitude: meandering ? 1 : 0.65
    };
    return {
      ...channel,
      at: (v2) => base + Math.sin(v2 / channel.primaryScale + phase) * channel.primaryAmplitude + Math.sin(v2 / channel.secondaryScale + phase) * channel.secondaryAmplitude
    };
  });
  const canonicalRivers = riverFunctions.map((r) => ({
    width: r.width,
    points: Array.from({ length: Math.ceil((halfV * 2 + 64) / 2) + 1 }, (_, i) => {
      const z = -halfV - 32 + i * 2;
      return { x: r.at(z), z };
    }),
    bridges: []
  }));
  const canonicalGates = [], canonicalRoutes = [];
  const sign = random() > 0.5 ? 1 : -1;
  for (let r = 0; r < routeCount; r++) {
    const branchSpread = index >= 39 ? 32 : 32 + Math.min(expansion * 0.32, 24);
    const offset = routeCount === 1 ? 0 : (r - (routeCount - 1) / 2) * (early ? 12 : branchSpread);
    const points = [{ x: spawn.x * Math.cos(angle) + spawn.z * Math.sin(angle), z: 0 }];
    if (index === 0) {
      points.push(
        { x: -8, z: 2.8 },
        { x: 2, z: -2.2 },
        { x: endU - target2.radius - 3, z: 0 },
        { x: endU, z: 0, kind: "target" }
      );
    } else {
      riverFunctions.forEach((river2, j) => {
        const z = early ? index === 1 ? 0 : sign * 5 : offset + sign * (j % 2 ? -1 : 1) * (14 + Math.min(expansion * (index >= 39 ? 0.07 : 0.22), index >= 39 ? 5 : 16) + random() * 5);
        const sampled = canonicalRivers[j].points;
        const k = clamp$a(Math.floor((z - sampled[0].z) / 2), 0, sampled.length - 2), a = sampled[k], b = sampled[k + 1];
        const t = (z - a.z) / (b.z - a.z), x = a.x + (b.x - a.x) * t, f = unit(b.z - a.z, a.x - b.x);
        const bridge2 = {
          x,
          z,
          width: roadWidth * 1.25,
          length: river2.width + 1.5,
          heading: Math.atan2(f.x, f.z) - angle
        };
        if (elevatedCandidate && j === 0) {
          const length = river2.width + TERRAIN.elevatedBridgeBankSetback * 2;
          const trialRivers = canonicalRivers.map((candidate, riverIndex) => ({
            bridges: riverIndex === j ? [...candidate.bridges, { ...bridge2, elevated: true, length }] : candidate.bridges
          }));
          const bankProbe = {
            terrain: createTerrain({ index, seed, rivers: trialRivers }, { angle: 0, halfV, channels: riverFunctions })
          };
          const landings = [-1, 1].flatMap(
            (end) => Array.from({ length: 9 }, (_, i) => bridge2.width * (i / 8 - 0.5)).map((lateral) => ({
              x: x + f.x * end * length / 2 + f.z * lateral,
              z: z + f.z * end * length / 2 - f.x * lateral
            }))
          );
          if (landings.every(
            (p) => groundHeight(bankProbe, p.x, p.z) - riverSurfaceHeight(bankProbe, null, p.x, p.z) >= TERRAIN.elevatedBridgeMinimumClearance + 0.01 && terrainSlope(bankProbe, p.x, p.z) < TERRAIN.elevatedBridgeMaximumLandingSlopeDegrees * Math.PI / 180
          ))
            Object.assign(bridge2, { elevated: true, length });
        }
        canonicalRivers[j].bridges.push(bridge2);
        const approach = river2.width / 2 + 2.5 + (early ? 3 : meandering ? 10 : 6) + (elevatedCandidate && j === 0 ? TERRAIN.elevatedBridgeApproachPadding : 0);
        const nearU = early ? approach : (x - riverBases[j] + approach) / f.x, farU = early ? approach : (riverBases[j] + approach - x) / f.x;
        const near = { x: x - f.x * nearU, z: z - f.z * nearU }, far = { x: x + f.x * farU, z: z + f.z * farU };
        points.push({ x: near.x - 4, z: near.z - sign * (early ? 3 : 8) }, near, { x, z, kind: "bridge" }, far);
      });
      if (index >= 2) {
        const z = early ? sign * -4 : offset - sign * (13 + random() * 4);
        const gate2 = { x: gateU, z, width: early ? 8 : 10, heading };
        canonicalGates.push(gate2);
        points.push({ x: gateU - 5, z }, { x: gateU, z, kind: "gate" }, { x: gateU + 5, z });
      }
      const approachU = endU - target2.radius - 4;
      points.push(
        { x: approachU - 7, z: early ? sign * 3 : targetV + offset * 0.3 },
        { x: approachU, z: targetV },
        { x: endU, z: targetV, kind: "target" }
      );
    }
    canonicalRoutes.push(points);
  }
  const angular = index >= 39 ? angularFields(index, seed, minU, endU, halfV) : null;
  if (angular) {
    Object.assign(target2, transform(angular.target), { heading: angular.heading - angle });
    canonicalRoutes.forEach((points, i) => {
      const gateIndex = points.findIndex((p) => p.kind === "gate"), tail2 = gateIndex >= 0 ? points.slice(0, gateIndex + 2) : points.slice(0, -3);
      tail2.push({ x: angular.corners[0].x - 10, z: 0 }, ...angular.corners.slice(0, -1));
      const end = angular.target, f = yawVector(angular.heading);
      tail2.push(
        { x: end.x - f.x * (target2.radius + 4), z: end.z - f.z * (target2.radius + 4) },
        { ...end, kind: "target" }
      );
      canonicalRoutes[i] = tail2;
    });
  }
  const rivers = canonicalRivers.map((r) => ({
    width: r.width,
    points: r.points.map(transform),
    bridges: r.bridges.map((b) => ({ ...b, ...transform(b) }))
  }));
  const stoneWalls = rng$1(seed ^ 1398034254)() < 0.15, gateRandom = rng$1(seed ^ 1195463749);
  const gated = index >= 19 && gateRandom() < 0.65;
  const alternate = gated && canonicalGates.length > 1 && gateRandom() < 0.5 ? Math.floor(gateRandom() * canonicalGates.length) : -1;
  const gates = canonicalGates.map((g, i) => ({
    ...g,
    ...transform(g),
    id: `gate-${i}`,
    operable: index >= 19,
    open: index < 19,
    material: stoneWalls ? "stone" : "wood"
  })).filter((g, i) => index < 19 || gated && i !== alternate);
  let boundary = [
    { x: bounds.minX, z: bounds.minZ },
    { x: bounds.maxX, z: bounds.minZ },
    { x: bounds.maxX, z: bounds.maxZ },
    { x: bounds.minX, z: bounds.maxZ }
  ];
  let barrierLow = -halfV, barrierHigh = halfV;
  if (angular) {
    boundary = angular.boundary.map(transform);
    bounds.minX = Math.min(...boundary.map((p) => p.x));
    bounds.maxX = Math.max(...boundary.map((p) => p.x));
    bounds.minZ = Math.min(...boundary.map((p) => p.z));
    bounds.maxZ = Math.max(...boundary.map((p) => p.z));
  }
  const fenceSegments = boundary.map((a, i) => ({ a, b: boundary[(i + 1) % boundary.length], kind: "boundary" }));
  if (gates.length) {
    const sorted = [...canonicalGates].sort((a, b) => a.z - b.z);
    let cursor = barrierLow;
    for (const gate2 of sorted) {
      fenceSegments.push({
        a: transform({ x: gateU, z: cursor }),
        b: transform({ x: gateU, z: gate2.z - gate2.width / 2 }),
        kind: "interior"
      });
      cursor = gate2.z + gate2.width / 2;
    }
    fenceSegments.push({
      a: transform({ x: gateU, z: cursor }),
      b: transform({ x: gateU, z: barrierHigh }),
      kind: "interior"
    });
  }
  const shape = targetFootprint(target2), e = shape.halfLength, w = shape.halfWidth, opening = shape.openingWidth / 2;
  const box2 = [
    [
      [-e, -w],
      [e, -w]
    ],
    [
      [e, -w],
      [e, w]
    ],
    [
      [e, w],
      [-e, w]
    ],
    [
      [-e, w],
      [-e, opening]
    ],
    [
      [-e, -opening],
      [-e, -w]
    ]
  ];
  for (const [a, b] of box2)
    fenceSegments.push({ a: targetWorldPoint(target2, ...a), b: targetWorldPoint(target2, ...b), kind: "target" });
  for (const segment of fenceSegments) segment.material = stoneWalls && segment.kind !== "target" ? "stone" : "wood";
  const corridorGeometry = { bounds, boundary, rivers, fenceSegments, obstacles: [] };
  const routes = canonicalRoutes.map((points, i) => {
    const sampled = wander(points.map(transform), random, corridorGeometry);
    return {
      id: `route-${i}`,
      points: sampled,
      length: sampled.slice(1).reduce((sum, p, j) => sum + distance$7(p, sampled[j]), 0)
    };
  });
  const roads = routes.map((route) => ({ routeId: route.id, points: route.points, width: roadWidth }));
  const level2 = {
    index,
    seed,
    title: [
      "First day on the farm",
      "Over the babbling brook",
      "Through the garden gate",
      "A mixed-up meadow",
      "The long way home"
    ][index] || `Pasture patrol ${index + 1}`,
    description: index === 0 ? "Move behind the sheep and gently guide all five into the sunny pen." : `Bring ${count} animals to the ${target2.type}. ${routeCount > 1 ? "Choose a crossing and lead your flock through the meadow." : "Follow the winding trail and use the crossings."}`,
    bounds,
    boundary,
    spawn,
    dog: dog2,
    target: target2,
    startHeading: heading,
    layoutKind: angular?.kind || "field",
    riverStyle: meandering ? "meandering" : "gentle",
    animals: [],
    rivers,
    gates,
    fences: [],
    fenceSegments,
    obstacles: [],
    routes,
    roads,
    reward: maximumLevelReward(index),
    sceneryHills: []
  };
  level2.terrain = createTerrain(level2, { angle, halfV, channels: riverFunctions });
  let banksChanged;
  do {
    banksChanged = false;
    for (const river2 of rivers)
      for (const bridge2 of river2.bridges) {
        if (!bridge2.elevated) continue;
        const forward = yawVector(bridge2.heading);
        const safe = [-1, 1].every(
          (end) => Array.from({ length: 9 }, (_, i) => bridge2.width * (i / 8 - 0.5)).every((lateral) => {
            const x = bridge2.x + forward.x * end * bridge2.length / 2 + forward.z * lateral;
            const z = bridge2.z + forward.z * end * bridge2.length / 2 - forward.x * lateral;
            return groundHeight(level2, x, z) - riverSurfaceHeight(level2, river2, x, z) >= TERRAIN.elevatedBridgeMinimumClearance + 0.01 && terrainSlope(level2, x, z) < TERRAIN.elevatedBridgeMaximumLandingSlopeDegrees * Math.PI / 180;
          })
        );
        if (!safe) {
          delete bridge2.elevated;
          bridge2.length = river2.width + 1.5;
          banksChanged = true;
        }
      }
    if (banksChanged) level2.terrain = createTerrain(level2, { angle, halfV, channels: riverFunctions });
  } while (banksChanged);
  for (let i = 0; i < count; i++) {
    const p = transform({
      x: (early ? -20 : -26) + Math.floor(i / 7) * 1.65 + (random() - 0.5) * 0.2,
      z: (i % 7 - 3) * 1.65 + (random() - 0.5) * 0.2
    });
    const type = index >= 3 && i % 4 === 0 ? "cow" : "sheep";
    level2.animals.push({
      id: i,
      type,
      ...type === "cow" ? { scale: COW_SCALES[Math.floor(sizeRandom() * COW_SCALES.length)] } : {},
      ...p,
      vx: 0,
      vz: 0,
      saved: false
    });
  }
  if (level2.animals.some((a) => !canOccupy(level2, a.x, a.z, animalRadius(a)))) {
    const f = yawVector(heading), original = level2.animals.map((a) => ({ x: a.x, z: a.z }));
    for (let step = 1; step <= 7; step++) {
      const shift = step * 0.5;
      const candidate = original.map((p) => ({ x: p.x - f.x * shift, z: p.z - f.z * shift }));
      if (candidate.every((p, i) => canOccupy(level2, p.x, p.z, animalRadius(level2.animals[i])))) {
        candidate.forEach((p, i) => Object.assign(level2.animals[i], p));
        break;
      }
    }
  }
  for (const animal of level2.animals) {
    if (animal.type !== "cow") continue;
    const radius = animalRadius(animal), origin2 = { x: animal.x, z: animal.z };
    const clear = (p) => canOccupy(level2, p.x, p.z, radius) && level2.animals.every((other) => other === animal || distance$7(p, other) >= radius + animalRadius(other) + 0.01);
    if (clear(origin2)) continue;
    let placed = false;
    for (let ring = 1; ring <= 40 && !placed; ring++)
      for (let direction = 0; direction < 24; direction++) {
        const angle2 = direction * Math.PI / 12, p = { x: origin2.x + Math.cos(angle2) * ring * 0.1, z: origin2.z + Math.sin(angle2) * ring * 0.1 };
        if (clear(p)) {
          Object.assign(animal, p);
          placed = true;
          break;
        }
      }
  }
  const addTree = (p, radius, grove) => {
    if (distance$7(p, spawn) < 14 || distance$7(p, target2) < target2.radius + 10 || !canOccupy(level2, p.x, p.z, radius + 1))
      return false;
    if (routes.some((route) => route.points.slice(1).some((q, j) => segmentDistance$3(p, route.points[j], q) < 7 + radius)))
      return false;
    level2.obstacles.push({ ...p, radius, ...grove === void 0 ? {} : { grove } });
    return true;
  };
  for (let i = 0; i < Math.min(10 + index * 2, 130); i++) {
    const p = angular ? {
      x: bounds.minX + 5 + random() * (bounds.maxX - bounds.minX - 10),
      z: bounds.minZ + 5 + random() * (bounds.maxZ - bounds.minZ - 10)
    } : transform({ x: minU + 5 + random() * (maxU - minU - 10), z: -halfV + 5 + random() * (halfV * 2 - 10) }), radius = 0.7 + random() * 0.7;
    addTree(p, radius);
  }
  if (index >= 59) {
    const groveRandom = rng$1(seed ^ 1196576598), limit = 260;
    level2.groves = [];
    for (let group = 0; group < 18 && level2.obstacles.length < limit; group++) {
      const starter = group < 12, anchor = starter ? transform({
        x: -15 + groveRandom() * Math.min(145, gateU + 5),
        z: (group % 2 ? 1 : -1) * (24 + groveRandom() * (halfV - 38))
      }) : {
        x: bounds.minX + 10 + groveRandom() * (bounds.maxX - bounds.minX - 20),
        z: bounds.minZ + 10 + groveRandom() * (bounds.maxZ - bounds.minZ - 20)
      };
      let trees = 0;
      for (let attempt = 0; attempt < 50 && trees < 10 && level2.obstacles.length < limit; attempt++) {
        const angle2 = groveRandom() * Math.PI * 2, r = Math.sqrt(groveRandom()) * 10, p = { x: anchor.x + Math.cos(angle2) * r, z: anchor.z + Math.sin(angle2) * r };
        if (addTree(p, 0.7 + groveRandom() * 0.7, group)) trees++;
      }
      if (trees) level2.groves.push({ ...anchor, id: group, trees });
    }
  }
  addPastureRocks(level2, (x, z, radius) => canOccupy(level2, x, z, radius));
  for (let i = 0; i < 14; i++) {
    const radius = 7 + random() * 8, height = 3 + random() * 5;
    const side = i % 4, p = side === 0 ? { x: bounds.minX - radius - 3, z: bounds.minZ + random() * (bounds.maxZ - bounds.minZ) } : side === 1 ? { x: bounds.maxX + radius + 3, z: bounds.minZ + random() * (bounds.maxZ - bounds.minZ) } : side === 2 ? { x: bounds.minX + random() * (bounds.maxX - bounds.minX), z: bounds.minZ - radius - 3 } : { x: bounds.minX + random() * (bounds.maxX - bounds.minX), z: bounds.maxZ + radius + 3 };
    level2.sceneryHills.push({ ...p, radius, height });
  }
  return level2;
}
function routeProgress(level2, position, routeId) {
  let best = null;
  for (const route of level2.routes || []) {
    if (routeId && route.id !== routeId) continue;
    let length = 0;
    for (let i = 1; i < route.points.length; i++) {
      const a = route.points[i - 1], b = route.points[i], p = closestOnSegment(position, a, b), d = distance$7(position, p), segmentLength = distance$7(a, b);
      if (!best || d < best.distance)
        best = {
          route,
          routeId: route.id,
          index: i - 1,
          point: p,
          distance: d,
          progress: length + segmentLength * p.t,
          length: route.length
        };
      length += segmentLength;
    }
  }
  return best;
}
function destinationApproach(level2, body2) {
  const t = level2.target, extent = targetFootprint(t).halfLength, { forward, lateral } = targetLocalPoint(t, body2);
  const point = (u, v2) => targetWorldPoint(t, u, v2);
  if (forward > extent + 0.4) return point(extent + 2, Math.sign(lateral || 1) * (extent + 2));
  if (Math.abs(lateral) > extent - 0.4 && forward > -extent - 0.8)
    return point(-extent - 2, Math.sign(lateral || 1) * (extent + 2));
  if (forward < -extent + 0.7) return point(-extent + 2, 0);
  return t;
}
function routeNavigationTarget(level2, body2, desired, radius) {
  if (hasClearGroundPath(level2, body2, desired, radius)) return desired;
  const start = routeProgress(level2, body2), end = routeProgress(level2, desired, start?.routeId);
  if (!start || !end) return desired;
  const forward = end.progress >= start.progress, points = start.route.points;
  if (start.distance > 3 && hasClearGroundPath(level2, body2, start.point, radius)) return start.point;
  const aim = forward ? Math.min(points.length - 1, start.index + 5) : Math.max(0, start.index - 4);
  for (let i = aim; forward ? i > start.index : i <= start.index; i += forward ? -1 : 1)
    if (hasClearGroundPath(level2, body2, points[i], radius)) return points[i];
  return start.point;
}
function navigationTarget(level2, body2, desired, radius = 0.62) {
  if (hasClearGroundPath(level2, body2, desired, radius)) return desired;
  const fallback = routeNavigationTarget(level2, body2, desired, radius);
  const bridges = (level2.rivers || []).flatMap((r) => r.bridges).filter((b) => distance$7(body2, b) < b.length + b.width + 8 || pathHitsBridgeRails(b, body2, desired, radius)).sort(
    (a, b) => Math.min(distance$7(body2, a), distance$7(desired, a)) - Math.min(distance$7(body2, b), distance$7(desired, b))
  ).slice(0, 2);
  const target2 = level2.target, shape = target2 && targetFootprint(target2);
  const nearTarget = shape && (distance$7(body2, target2) < shape.halfLength * 2 + 6 || distance$7(desired, target2) < shape.halfLength * 2 + 6);
  if (!bridges.length && !nearTarget) return fallback;
  const nodes = [body2, desired, fallback];
  for (const b of bridges) {
    const f = yawVector(b.heading), u = b.length / 2 + radius + 0.4, v2 = b.width / 2 + radius + 0.4;
    for (const [along2, side] of [
      [-u, -v2],
      [-u, v2],
      [u, -v2],
      [u, v2],
      [-u, 0],
      [u, 0],
      [0, 0]
    ])
      nodes.push({ x: b.x + f.x * along2 + f.z * side, z: b.z + f.z * along2 - f.x * side });
  }
  if (nearTarget) {
    const extent = shape.halfLength + radius + 0.5;
    for (const [u, v2] of [
      [-extent, -extent],
      [-extent, extent],
      [extent, -extent],
      [extent, extent],
      [-extent, 0],
      [-shape.halfLength + radius + 0.5, 0]
    ])
      nodes.push(targetWorldPoint(target2, u, v2));
  }
  const costs = nodes.map(() => Infinity), previous = [], visited = /* @__PURE__ */ new Set();
  costs[0] = 0;
  for (let step = 0; step < nodes.length; step++) {
    let nearest = -1;
    for (let i = 0; i < nodes.length; i++)
      if (!visited.has(i) && (nearest < 0 || costs[i] < costs[nearest])) nearest = i;
    if (nearest < 0 || !Number.isFinite(costs[nearest])) break;
    visited.add(nearest);
    for (let i = 1; i < nodes.length; i++) {
      if (visited.has(i) || !hasClearGroundPath(level2, nodes[nearest], nodes[i], radius)) continue;
      const cost = costs[nearest] + distance$7(nodes[nearest], nodes[i]);
      if (cost < costs[i]) {
        costs[i] = cost;
        previous[i] = nearest;
      }
    }
  }
  let first = Number.isFinite(costs[1]) ? 1 : Number.isFinite(costs[2]) ? 2 : -1;
  if (first < 0) return fallback;
  while (previous[first] !== 0 && previous[first] !== void 0) first = previous[first];
  return nodes[first];
}
function openingSteer(level2, body2, vx, vz, radius = 0.78) {
  const speed = Math.hypot(vx, vz);
  if (speed < 0.01) return { x: 0, z: 0 };
  const future = { x: body2.x + vx / speed * 2, z: body2.z + vz / speed * 2 };
  if (hasClearGroundPath(level2, body2, future, radius)) return { x: 0, z: 0 };
  let opening = null, best = Infinity;
  for (const river2 of level2.rivers || []) {
    if (!nearWater(river2, body2, 3)) continue;
    for (const bridge2 of river2.bridges) {
      const d = distance$7(body2, bridge2);
      if (d < best) {
        best = d;
        opening = bridge2;
      }
    }
  }
  const t = level2.target, shape = targetFootprint(t);
  const targetGate = { ...shape.entrance, width: shape.openingWidth, heading: t.heading, enclosure: true };
  for (const gate2 of [...(level2.gates || []).filter((g) => !g.operable || g.open), targetGate]) {
    const f2 = yawVector(gate2.heading), dx = body2.x - gate2.x, dz = body2.z - gate2.z;
    if (Math.abs(dx * f2.x + dz * f2.z) < 3 && distance$7(body2, gate2) < best) {
      best = distance$7(body2, gate2);
      opening = gate2;
    }
  }
  if ((level2.fenceSegments || []).some(
    (segment) => segment.kind === "target" && segmentDistance$3(body2, segment.a, segment.b) < radius + 2
  ))
    opening = targetGate;
  if (!opening) return { x: 0, z: 0 };
  if (opening.length || opening.enclosure) {
    let aim = opening;
    if (opening.length) {
      const f2 = yawVector(opening.heading), u2 = (body2.x - opening.x) * f2.x + (body2.z - opening.z) * f2.z, v2 = (body2.x - opening.x) * f2.z - (body2.z - opening.z) * f2.x;
      const limit = Math.max(0, opening.width / 2 - radius - 0.35), lane = clamp$a(v2, -limit, limit), end = (Math.sign(u2) || 1) * opening.length / 2;
      aim = { x: opening.x + f2.x * end + f2.z * lane, z: opening.z + f2.z * end - f2.x * lane };
    }
    const waypoint = navigationTarget(level2, body2, aim, radius), toward = unit(waypoint.x - body2.x, waypoint.z - body2.z);
    return { x: toward.x * Math.min(2.4, speed * 0.8 + 0.5), z: toward.z * Math.min(2.4, speed * 0.8 + 0.5) };
  }
  const f = yawVector(opening.heading), u = (opening.x - body2.x) * f.z - (opening.z - body2.z) * f.x;
  if (Math.abs(u) < opening.width / 2 - 1) return { x: 0, z: 0 };
  return {
    x: f.z * Math.sign(u) * Math.min(2.4, speed * 0.8 + 0.5),
    z: -f.x * Math.sign(u) * Math.min(2.4, speed * 0.8 + 0.5)
  };
}
function helperStart(level2, lead, helpers, slot) {
  for (const radius of [2.4, 3.6, 5]) {
    for (let step = 0; step < 16; step++) {
      const angle = lead.heading + Math.PI + (slot - 2) * 2 * Math.PI / 3 + step * Math.PI / 8;
      const point = { x: lead.x + radius * Math.sin(angle), z: lead.z + radius * Math.cos(angle) };
      if (canOccupy(level2, point.x, point.z, 0.68) && hasClearGroundPath(level2, lead, point, 0.6) && helpers.every((other) => Math.hypot(point.x - other.x, point.z - other.z) > 1.5))
        return point;
    }
  }
  return { x: lead.x, z: lead.z };
}
function prepareMeadowLineup(level2, dog2, profile2) {
  const kennel2 = validateKennel(profile2?.kennel);
  const owned = new Map(kennel2.dogs.map((item) => [item.id, item]));
  level2.dog = dog2;
  dog2.heading ??= 0;
  level2.helpers = [];
  kennel2.lineup.forEach((id, index) => {
    if (!id) return;
    const item = owned.get(id);
    const { model } = KENNEL_CATALOG.find((entry) => entry.id === item.catalogId);
    const actor = { ...item, slot: index + 1, model, trainingEffects: dogTrainingEffects(item) };
    if (index === 0) Object.assign(dog2, actor);
    else
      level2.helpers.push({
        ...actor,
        type: "helper",
        ...helperStart(level2, dog2, level2.helpers, actor.slot),
        heading: dog2.heading,
        herd: {}
      });
  });
}
const CONFIG = resolveConfig(settings$6, "delivery", CONFIG_CONTRACTS.delivery);
const clamp$9 = (value, min, max) => Math.max(min, Math.min(max, value));
function defaultProfile() {
  return {
    version: 2,
    points: 0,
    upgrades: {},
    kennel: defaultKennel(),
    completedLevels: [],
    bestScores: {},
    bestEarnedBolts: {},
    highestLevel: 0,
    music: true
  };
}
function validateLedger(raw) {
  const ledger = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return ledger;
  for (const [key, score2] of Object.entries(raw)) {
    const index = Number(key);
    if (String(index) !== key || !Number.isInteger(index) || index < 0 || index > MAX_LEVEL_INDEX || !Number.isFinite(score2) || score2 <= 0)
      continue;
    ledger[index] = clamp$9(Math.floor(score2), 0, maximumLevelReward(index));
    if (!ledger[index]) delete ledger[index];
  }
  return ledger;
}
function validateProfile(value) {
  const result = defaultProfile();
  if (!value || typeof value !== "object") return result;
  result.points = Number.isFinite(value.points) ? clamp$9(Math.floor(value.points), 0, CONFIG.profile.maximumPoints) : 0;
  result.upgrades = validateUpgrades(value.upgrades);
  result.kennel = validateKennel(value.kennel);
  const legacyCompleted = [
    ...new Set(
      (Array.isArray(value.completedLevels) ? value.completedLevels : []).filter(
        (v2) => Number.isInteger(v2) && v2 >= 0 && v2 <= MAX_LEVEL_INDEX
      )
    )
  ];
  result.bestEarnedBolts = validateLedger(value.bestEarnedBolts);
  if (value.version === void 0 || value.version === 1) {
    for (const index of legacyCompleted) result.bestEarnedBolts[index] = maximumLevelReward(index);
  }
  result.bestScores = { ...result.bestEarnedBolts };
  result.completedLevels = Object.keys(result.bestEarnedBolts).map(Number).sort((a, b) => a - b);
  result.highestLevel = clamp$9(
    Math.max(
      Number.isInteger(value.highestLevel) ? value.highestLevel : 0,
      ...result.completedLevels.map((v2) => v2 + 1)
    ),
    0,
    MAX_LEVEL_INDEX
  );
  result.music = value.music !== false;
  return result;
}
function applyLevelReward(profile2, level2) {
  if (!level2.completed || !Number.isInteger(level2.index) || level2.index < 0 || level2.index > MAX_LEVEL_INDEX) return 0;
  const saved2 = level2.result?.saved ?? level2.animals.filter((a) => a.saved).length;
  if (saved2 <= 0 || !level2.animals.length) return 0;
  Object.assign(profile2, validateProfile(profile2));
  const score2 = Math.min(maximumLevelReward(level2.index), deliveryScore(level2, saved2));
  const previousEarned = profile2.bestEarnedBolts[level2.index] || 0;
  const reward2 = Math.max(0, score2 - previousEarned);
  profile2.bestScores[level2.index] = Math.max(profile2.bestScores[level2.index] || 0, score2);
  profile2.bestEarnedBolts[level2.index] = Math.max(previousEarned, score2);
  if (!profile2.completedLevels.includes(level2.index)) profile2.completedLevels.push(level2.index);
  profile2.completedLevels.sort((a, b) => a - b);
  profile2.highestLevel = Math.min(MAX_LEVEL_INDEX, Math.max(profile2.highestLevel, level2.index + 1));
  profile2.points += reward2;
  return reward2;
}
function loadProfile(storage, key = "flock-foundry-v1") {
  try {
    storage ||= globalThis.localStorage;
    return validateProfile(JSON.parse(storage.getItem(key)));
  } catch {
    return defaultProfile();
  }
}
function saveProfile(profile2, storage, key = "flock-foundry-v1") {
  try {
    storage ||= globalThis.localStorage;
    storage.setItem(key, JSON.stringify(validateProfile(profile2)));
    return true;
  } catch {
    return false;
  }
}
const GAMEPLAY$4 = resolveConfig(settings$8, "gameplay", CONFIG_CONTRACTS.gameplay);
const BARK_COOLDOWN = GAMEPLAY$4.bark.cooldownSeconds;
const BARK_DURATION = GAMEPLAY$4.bark.durationSeconds;
const capacityOf = (value) => value === 2 ? 2 : 1;
function createBarkState(capacity = 1) {
  return { capacity: capacityOf(capacity), charges: capacityOf(capacity), remaining: 0, burstRemaining: 0 };
}
function stepBark(state, dt, capacity = state.capacity) {
  const next = capacityOf(capacity);
  if (next !== state.capacity) {
    state.charges = Math.min(next, state.charges + Math.max(0, next - state.capacity));
    state.capacity = next;
  }
  const step = Number.isFinite(dt) ? Math.max(0, dt) : 0;
  state.burstRemaining = Math.max(0, state.burstRemaining - step);
  if (state.remaining > 0) {
    state.remaining = Math.max(0, state.remaining - step);
    if (state.remaining <= 1e-8) {
      state.remaining = 0;
      state.charges = next;
    }
  }
  return state;
}
function triggerBark(state, capacity = state.capacity) {
  stepBark(state, 0, capacity);
  if (state.remaining > 0 || state.charges <= 0) return false;
  state.charges--;
  state.burstRemaining = BARK_DURATION;
  if (!state.charges) state.remaining = BARK_COOLDOWN;
  return true;
}
const { simulation } = resolveConfig(settings$8, "gameplay", CONFIG_CONTRACTS.gameplay);
const buddyTopSpeed = simulation.dogSpeed * simulation.buddySpeedFraction;
const distance$6 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function buddyStandingTarget(level2, body2, desired, radius = 0.6) {
  if (!canOccupy(level2, desired.x, desired.z, radius)) {
    let best = null, score2 = Infinity;
    for (const reach of [0.6, 1.2, 1.8, 2.4, 3.2, 4.5, 6]) {
      for (let i = 0; i < 24; i++) {
        const angle = i * Math.PI / 12, p = { x: desired.x + Math.cos(angle) * reach, z: desired.z + Math.sin(angle) * reach };
        const cost = reach + distance$6(body2, p) * 0.015;
        if (cost < score2 && canOccupy(level2, p.x, p.z, radius + 0.08)) {
          best = p;
          score2 = cost;
        }
      }
      if (best) break;
    }
    if (!best) return null;
    desired = best;
  }
  return desired;
}
function buddyNavigationTarget(level2, body2, desired, radius = 0.6) {
  desired = buddyStandingTarget(level2, body2, desired, radius);
  if (!desired) return { x: body2.x, z: body2.z };
  let aim = navigationTarget(level2, body2, desired, radius);
  if (hasClearGroundPath({ ...level2, obstacles: [] }, body2, desired, radius)) aim = desired;
  const cache2 = body2.buddyNavigation;
  if (cache2 && distance$6(cache2.goal, aim) < 3 && level2.time < cache2.until) {
    while (cache2.path.length && distance$6(body2, cache2.path[0]) < 0.45) cache2.path.shift();
    if (cache2.path.length && hasClearGroundPath(level2, body2, cache2.path[0], radius)) return cache2.path[0];
  }
  if (hasClearGroundPath(level2, body2, aim, radius)) {
    delete body2.buddyNavigation;
    return aim;
  }
  const trees = (level2.obstacles || []).filter(
    (t) => distance$6(body2, t) < Math.min(24, distance$6(body2, aim) + 6) && segmentDistance$3(t, body2, aim) < t.radius + radius + 4
  ).sort((a, b) => distance$6(body2, a) - distance$6(body2, b)).slice(0, 6);
  if (!trees.length) return aim;
  const nodes = [body2, aim];
  for (const tree2 of trees) {
    const reach = (tree2.radius + radius + 0.16) / Math.cos(Math.PI / 12);
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6, point = { x: tree2.x + Math.cos(angle) * reach, z: tree2.z + Math.sin(angle) * reach };
      if (canOccupy(level2, point.x, point.z, radius)) nodes.push(point);
    }
  }
  const costs = nodes.map(() => Infinity), previous = [], visited = /* @__PURE__ */ new Set();
  costs[0] = 0;
  for (let step = 0; step < nodes.length; step++) {
    let nearest = -1;
    for (let i = 0; i < nodes.length; i++)
      if (!visited.has(i) && (nearest < 0 || costs[i] < costs[nearest])) nearest = i;
    if (nearest < 0 || !Number.isFinite(costs[nearest])) break;
    if (nearest === 1) break;
    visited.add(nearest);
    for (let i = 1; i < nodes.length; i++) {
      if (visited.has(i)) continue;
      const cost = costs[nearest] + distance$6(nodes[nearest], nodes[i]);
      if (cost >= costs[i] || !hasClearGroundPath(level2, nodes[nearest], nodes[i], radius)) continue;
      costs[i] = cost;
      previous[i] = nearest;
    }
  }
  if (!Number.isFinite(costs[1])) return aim;
  const path = [];
  for (let i = 1; i !== 0; i = previous[i]) path.unshift({ x: nodes[i].x, z: nodes[i].z });
  body2.buddyNavigation = { goal: { x: aim.x, z: aim.z }, path, until: level2.time + 2 };
  return path[0];
}
const recoveryLevels = /* @__PURE__ */ new WeakMap();
function resetBuddyRecovery(buddy) {
  delete buddy.buddyRecovery;
  recoveryLevels.delete(buddy);
  delete buddy.buddyNavigation;
  delete buddy.navigationBlocked;
}
function buddyRecoveryTarget(level2, buddy, desired, dt, { taskKey, active = true, yielding = false } = {}) {
  if (!(dt > 0) || !Number.isFinite(dt)) return { x: buddy.x, z: buddy.z };
  desired = buddyStandingTarget(level2, buddy, desired);
  if (!desired) {
    resetBuddyRecovery(buddy);
    return { x: buddy.x, z: buddy.z };
  }
  if (!active || yielding || distance$6(buddy, desired) < 0.55) {
    resetBuddyRecovery(buddy);
    return buddyNavigationTarget(level2, buddy, desired);
  }
  let state = buddy.buddyRecovery;
  if (!state || recoveryLevels.get(buddy) !== level2 || state.lastTime > level2.time || state.taskKey !== taskKey || distance$6(state.goal, desired) > 6) {
    resetBuddyRecovery(buddy);
    state = buddy.buddyRecovery = {
      lastTime: level2.time,
      taskKey,
      bestDistance: distance$6(buddy, desired),
      goal: { ...desired },
      progressGoal: { ...desired },
      progressDistance: distance$6(buddy, desired),
      progressElapsed: 0,
      anchor: { x: buddy.x, z: buddy.z },
      blocked: 0,
      attempts: 0,
      elapsed: 0
    };
  }
  recoveryLevels.set(buddy, level2);
  state.lastTime = level2.time;
  state.elapsed += dt;
  if (distance$6(state.progressGoal, desired) > 0.5 || distance$6(buddy, desired) < state.progressDistance - 1e-5) {
    state.progressGoal = { ...desired };
    state.progressDistance = distance$6(buddy, desired);
    state.progressElapsed = 0;
  } else state.progressElapsed += dt;
  if (state.waitUntil) {
    if (state.elapsed < state.waitUntil) return { x: buddy.x, z: buddy.z };
    delete state.waitUntil;
    state.attempts = 0;
    state.blocked = 0;
    delete buddy.buddyNavigation;
  }
  if (state.escape) {
    if (distance$6(buddy, state.escape) < 0.3 || state.elapsed >= state.escapeUntil || !hasClearGroundPath(level2, buddy, state.escape, 0.6)) {
      delete state.escape;
      delete buddy.buddyNavigation;
      state.blocked = 0;
      state.progressElapsed = 0;
      state.anchor = { x: buddy.x, z: buddy.z };
    } else return state.escape;
  }
  if (distance$6(buddy, state.anchor) > 0.3) {
    state.anchor = { x: buddy.x, z: buddy.z };
    state.blocked = 0;
    if (distance$6(buddy, desired) < state.bestDistance - 0.5) {
      state.attempts = 0;
      state.bestDistance = distance$6(buddy, desired);
    }
  }
  state.blocked = buddy.navigationBlocked ? state.blocked + dt : Math.max(0, state.blocked - dt);
  if (state.blocked < 1.5 && state.progressElapsed < 6) return buddyNavigationTarget(level2, buddy, desired);
  delete buddy.buddyNavigation;
  if (state.attempts >= 3) {
    state.waitUntil = state.elapsed + 2;
    state.blocked = 0;
    return { x: buddy.x, z: buddy.z };
  }
  const heading = Math.atan2(desired.x - buddy.x, desired.z - buddy.z);
  const side = state.attempts % 2 ? -1 : 1;
  state.attempts++;
  state.blocked = 0;
  state.progressElapsed = 0;
  for (const angle of [
    heading + side * Math.PI * 0.65,
    heading - side * Math.PI * 0.65,
    heading + Math.PI,
    heading + side * Math.PI / 2
  ]) {
    const point = { x: buddy.x + Math.sin(angle) * 1.8, z: buddy.z + Math.cos(angle) * 1.8 };
    if (canOccupy(level2, point.x, point.z, 0.68) && hasClearGroundPath(level2, buddy, point, 0.6)) {
      state.escape = point;
      state.escapeUntil = state.elapsed + 2;
      return point;
    }
  }
  state.waitUntil = state.elapsed + 2;
  return { x: buddy.x, z: buddy.z };
}
const angleDifference = (to, from) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
function turnToward(current, target2, rate, dt) {
  const change = angleDifference(target2, current), limit = rate * dt;
  return current + Math.max(-limit, Math.min(limit, change));
}
function moveBuddy(level2, buddy, waypoint, dt, speed = buddyTopSpeed) {
  if (!(dt > 0) || !Number.isFinite(dt)) return;
  const dx = waypoint.x - buddy.x, dz = waypoint.z - buddy.z, d = Math.hypot(dx, dz);
  const old = { x: buddy.x, z: buddy.z };
  buddy.navigationBlocked = false;
  if (d > 1e-4) {
    let target2 = Math.atan2(dx, dz);
    const training2 = buddy.trainingEffects;
    if (training2) {
      let avoidX = dx / d, avoidZ = dz / d;
      for (const other of [level2.dog, ...level2.helpers]) {
        if (other === buddy || other.type === "drone") continue;
        const gap = distance$6(buddy, other);
        if (gap >= 2.2 || gap < 1e-3) continue;
        const weight = (2.2 - gap) / gap;
        const awayX = (buddy.x - other.x) * weight, awayZ = (buddy.z - other.z) * weight;
        avoidX += awayX - awayZ * 0.55;
        avoidZ += awayZ + awayX * 0.55;
      }
      target2 = Math.atan2(avoidX, avoidZ);
    }
    buddy.heading = turnToward(buddy.heading ?? target2, target2, 2.8 * (training2?.turnMultiplier ?? 1), dt);
    const alignment = Math.max(training2 ? 0.2 : 0, Math.cos(angleDifference(target2, buddy.heading)));
    const response = 5, acceleration = 10;
    const desiredSpeed = Math.min(
      training2?.maxSpeed ?? buddyTopSpeed,
      Math.max(0, training2 ? speed * training2.maxSpeed / buddyTopSpeed : speed),
      d * response
    ) * alignment;
    const currentSpeed = Math.max(0, buddy.moveSpeed ?? Math.hypot(buddy.vx || 0, buddy.vz || 0));
    const nextSpeed = currentSpeed + Math.max(-acceleration * dt, Math.min(acceleration * dt, desiredSpeed - currentSpeed));
    const travel = Math.min(d, dt * nextSpeed);
    const collision = moveBody(level2, buddy, Math.sin(buddy.heading) * travel, Math.cos(buddy.heading) * travel, 0.6);
    buddy.navigationBlocked = collision.blockedX || collision.blockedZ;
    const moved2 = Math.hypot(buddy.x - old.x, buddy.z - old.z);
    buddy.moveSpeed = collision.blockedX || collision.blockedZ ? moved2 / dt : nextSpeed;
  } else {
    buddy.moveSpeed = Math.max(0, (buddy.moveSpeed || 0) - 10 * dt);
  }
  buddy.vx = (buddy.x - old.x) / dt;
  buddy.vz = (buddy.z - old.z) / dt;
}
const distance$5 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const normal$2 = (x, z) => {
  const d = Math.hypot(x, z);
  return d > 1e-6 ? { x: x / d, z: z / d } : { x: 0, z: 0 };
};
const center = (group) => group.reduce((p, a) => ({ x: p.x + a.x / group.length, z: p.z + a.z / group.length }), { x: 0, z: 0 });
function flockGroups(level2, animals, canLink = (a, b) => hasClearGroundPath(level2, a, b, 0.15)) {
  const remaining = new Set(animals), groups = [];
  while (remaining.size) {
    const first = remaining.values().next().value, group = [first];
    remaining.delete(first);
    for (let i = 0; i < group.length; i++)
      for (const other of remaining) {
        if (distance$5(group[i], other) <= 6.5 && canLink(group[i], other)) {
          group.push(other);
          remaining.delete(other);
        }
      }
    groups.push(group);
  }
  return groups;
}
const overlap = (group, ids = []) => group.filter((a) => ids.includes(a.id)).length;
const stableOrder = (a, b, ids) => overlap(b, ids) - overlap(a, ids) || Math.min(...a.map((v2) => v2.id)) - Math.min(...b.map((v2) => v2.id));
const radiusOf$1 = (animal) => animalRadius(animal);
const alongBridge = (p, bridge2, sign) => ((p.x - bridge2.x) * Math.sin(bridge2.heading) + (p.z - bridge2.z) * Math.cos(bridge2.heading)) * sign;
function passageComplete(level2, passage, group) {
  return !group.length || (passage.kind === "goal" ? group.every((a) => containsTarget(level2.target, a, radiusOf$1(a))) : group.every((a) => alongBridge(a, passage.bridge, passage.sign) > passage.bridge.length / 2 + 3));
}
function nearPassage(level2, animal) {
  return distance$5(animal, level2.target) < targetFootprint(level2.target).halfLength + 12 || (level2.rivers || []).some((r) => r.bridges.some((b) => distance$5(animal, b) < b.length / 2 + 12));
}
function choosePassage(level2, state, group, forward) {
  if (state.passage) {
    const p = state.passage, point = p.kind === "goal" ? level2.target : p.bridge;
    if (!passageComplete(level2, p, group) && distance$5(center(group), point) < (point.length || point.radius || 5) + 22)
      return p;
    delete state.passage;
  }
  const centroid = center(group), shape = targetFootprint(level2.target);
  const playerNear = distance$5(level2.dog, level2.target) < level2.target.radius + 12 || group.some((a) => distance$5(a, level2.dog) < 14 && hasClearGroundPath(level2, a, level2.dog, 0.15));
  if (playerNear && distance$5(centroid, level2.target) < shape.halfLength + 12 && !group.every((a) => containsTarget(level2.target, a, radiusOf$1(a))))
    return state.passage = { kind: "goal", ids: group.map((a) => a.id) };
  const bridges = (level2.rivers || []).flatMap((r) => r.bridges).sort((a, b) => distance$5(a, centroid) - distance$5(b, centroid));
  let flow2 = state.forward && forward;
  if (!flow2 && playerNear) flow2 = normal$2(centroid.x - level2.dog.x, centroid.z - level2.dog.z);
  if (!flow2) return null;
  for (const bridge2 of bridges) {
    if (distance$5(centroid, bridge2) > bridge2.length / 2 + 12) continue;
    const projection = flow2.x * Math.sin(bridge2.heading) + flow2.z * Math.cos(bridge2.heading);
    if (Math.abs(projection) < 0.25) continue;
    const sign = Math.sign(projection), along2 = alongBridge(centroid, bridge2, sign);
    if (along2 > bridge2.length / 2 + 1) continue;
    return state.passage = { kind: "bridge", bridge: bridge2, sign, ids: group.map((a) => a.id) };
  }
  return null;
}
function passageTarget(level2, passage, animal) {
  if (passage.kind === "goal") return destinationApproach(level2, animal);
  const b = passage.bridge, extent = b.length / 2 + 4;
  return { x: b.x + Math.sin(b.heading) * passage.sign * extent, z: b.z + Math.cos(b.heading) * passage.sign * extent };
}
const BUDDY_WORK_GAP = 3;
function passageCost(level2, point) {
  let cost = 0;
  for (const r of level2.rivers || [])
    for (const b of r.bridges) {
      const across = Math.abs((point.x - b.x) * Math.cos(b.heading) - (point.z - b.z) * Math.sin(b.heading));
      if (across < b.width / 2 + 1 && Math.abs(alongBridge(point, b, 1)) < b.length / 2 + 2) cost += 15;
    }
  for (const g of level2.gates || []) if (distance$5(point, g) < 4) cost += 15;
  const entrance = destinationApproach(level2, level2.dog);
  if (distance$5(point, entrance) < 4) cost += 15;
  return cost;
}
function standby(level2, buddy, state, dt) {
  if (!state.standby || distance$5(state.standby, level2.dog) > 7 || distance$5(state.standby, level2.dog) < 2 || !canOccupy(level2, state.standby.x, state.standby.z, 0.6) || buddy.slot && level2.helpers.some((other) => other.slot < buddy.slot && distance$5(other, state.standby) < 1.4)) {
    const candidates2 = [];
    if (distance$5(buddy, level2.dog) >= 2 && distance$5(buddy, level2.dog) <= 7) candidates2.push({ x: buddy.x, z: buddy.z });
    for (const reach of [3.5, 5.5])
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6;
        candidates2.push({ x: level2.dog.x + Math.sin(angle) * reach, z: level2.dog.z + Math.cos(angle) * reach });
      }
    const usable = candidates2.filter((p) => {
      if (!canOccupy(level2, p.x, p.z, 0.68) || !hasClearGroundPath(level2, level2.dog, p, 0.6)) return false;
      if (buddy.slot && level2.helpers.some(
        (other) => other !== buddy && other.type === "helper" && distance$5(other.herd?.standby || other, p) < 1.6
      ))
        return false;
      if (hasClearGroundPath(level2, buddy, p, 0.6)) return true;
      const probe2 = { x: buddy.x, z: buddy.z }, visited = [];
      for (let step = 0; step < 16; step++) {
        if (hasClearGroundPath(level2, probe2, p, 0.6)) return true;
        const waypoint = buddyNavigationTarget(level2, probe2, p, 0.6);
        if (distance$5(probe2, waypoint) < 0.05 || !canOccupy(level2, waypoint.x, waypoint.z, 0.6) || !hasClearGroundPath(level2, probe2, waypoint, 0.6) || visited.some((v2) => distance$5(v2, waypoint) < 0.1))
          return false;
        visited.push({ x: probe2.x, z: probe2.z });
        probe2.x = waypoint.x;
        probe2.z = waypoint.z;
      }
      return false;
    });
    usable.sort((a, b) => passageCost(level2, a) - passageCost(level2, b) || distance$5(buddy, a) - distance$5(buddy, b));
    state.standby = usable[0] || { x: buddy.x, z: buddy.z };
  }
  buddy.desired = { ...state.standby };
  if (distance$5(buddy, state.standby) < 0.08) {
    buddy.moveSpeed = 0;
    buddy.vx = 0;
    buddy.vz = 0;
    return;
  }
  moveBuddy(level2, buddy, buddyNavigationTarget(level2, buddy, state.standby, 0.6), dt, 4);
}
function workingGap(level2, buddy, state, desired, drive, passage) {
  const pip = level2.dog;
  const crowded = distance$5(pip, desired) < BUDDY_WORK_GAP || distance$5(pip, buddy) < 2.2;
  if (!crowded && (!state.yield || distance$5(pip, desired) > BUDDY_WORK_GAP + 1)) delete state.yield;
  if (!crowded && !state.yield) return desired;
  const side = state.yield?.side || Math.sign((buddy.x - pip.x) * -drive.z + (buddy.z - pip.z) * drive.x) || 1;
  state.yield = { side, since: state.yield?.since ?? level2.time };
  const candidates2 = [];
  for (const lateral of [3.5, 5, 2])
    for (const sign of [side, -side]) {
      const p = { x: desired.x - drive.z * lateral * sign, z: desired.z + drive.x * lateral * sign };
      if (canOccupy(level2, p.x, p.z, 0.68) && hasClearGroundPath(level2, desired, p, 0.6))
        candidates2.push({
          p,
          side: sign,
          cost: Math.max(0, BUDDY_WORK_GAP - distance$5(p, pip)) * 10 + lateral + (sign !== side ? 2 : 0)
        });
    }
  candidates2.sort((a, b) => a.cost - b.cost);
  if (candidates2.length) {
    state.yield.side = candidates2[0].side;
    return candidates2[0].p;
  }
  if (passage || distance$5(pip, desired) >= 1.6 || level2.time - state.yield.since > 1.2) return desired;
  return { x: buddy.x, z: buddy.z };
}
function groupTravel(state, group, dt, time) {
  const ids = group.map((a) => a.id);
  const prior = (state.flows || []).sort((a, b) => overlap(group, b.ids) - overlap(group, a.ids))[0];
  const record = prior && overlap(group, prior.ids) > 0 ? prior : { ids, forward: null };
  record.ids = ids;
  record.at = time;
  const velocity = group.reduce(
    (v2, a) => ({ x: v2.x + (a.vx || 0) / group.length, z: v2.z + (a.vz || 0) / group.length }),
    { x: 0, z: 0 }
  );
  const moving = Math.hypot(velocity.x, velocity.z) > 0.28;
  if (moving) {
    const measured = normal$2(velocity.x, velocity.z);
    const angle = record.forward ? turnToward(Math.atan2(record.forward.x, record.forward.z), Math.atan2(measured.x, measured.z), 1.8, dt) : Math.atan2(measured.x, measured.z);
    record.forward = { x: Math.sin(angle), z: Math.cos(angle) };
  }
  state.flows = [...(state.flows || []).filter((r) => r !== record && time - r.at < 5), record];
  return { moving, forward: record.forward || { x: 0, z: 1 }, measured: record.forward };
}
const BUDDY_CONTAIN_ENTER = 18, BUDDY_CONTAIN_EXIT = 14;
function containmentState(level2, state, group) {
  const centroid = center(group), geometry2 = { ...level2, obstacles: [] };
  const connected = group.some((a) => hasClearGroundPath(geometry2, level2.dog, a, 0.6));
  const near = Math.min(...group.map((a) => distance$5(level2.dog, a)));
  const previous = state.containment;
  const same = previous && overlap(group, previous.ids) > 0;
  const holding = !connected || near > (same ? BUDDY_CONTAIN_EXIT : BUDDY_CONTAIN_ENTER);
  if (!holding) {
    delete state.containment;
    return null;
  }
  const hold = same ? previous : { anchor: { ...centroid }, positions: {}, acquired: false, angle: null };
  hold.ids = group.map((a) => a.id);
  for (const a of group) hold.positions[a.id] ||= { x: a.x, z: a.z };
  state.containment = hold;
  return hold;
}
function patrolContainment(level2, buddy, state, hold, group, dt, task) {
  buddy.mode = "contain";
  buddy.barking = false;
  delete buddy.forward;
  if (!hold.acquired) {
    delete hold.check;
    delete hold.watchUntil;
    const subject = [...group].sort((a, b) => distance$5(buddy, a) - distance$5(buddy, b))[0];
    const outward = normal$2(buddy.x - subject.x, buddy.z - subject.z);
    const desired2 = { x: subject.x + outward.x * 4, z: subject.z + outward.z * 4 };
    buddy.desired = desired2;
    buddy.containmentActivity = "approach";
    const waypoint2 = buddyRecoveryTarget(level2, buddy, desired2, dt, { taskKey: task, active: true });
    moveBuddy(level2, buddy, waypoint2, dt, 7);
    return;
  }
  const anchor = hold.anchor;
  const extent = Math.max(3, ...group.map((a) => distance$5(a, anchor) + animalRadius(a)));
  const reach = extent + 3.5;
  hold.angle ??= Math.atan2(buddy.x - anchor.x, buddy.z - anchor.z);
  if (hold.watchUntil > level2.time) {
    buddy.desired = { x: buddy.x, z: buddy.z };
    moveBuddy(level2, buddy, buddy.desired, dt, 0);
    if (!buddy.slot)
      buddy.heading = turnToward(buddy.heading ?? 0, Math.atan2(anchor.x - buddy.x, anchor.z - buddy.z), 1.4, dt);
    buddy.containmentActivity = "watch";
    return;
  }
  if (hold.check && distance$5(buddy, hold.check) < 0.4) {
    hold.watchUntil = level2.time + 4 + (hold.checkIndex || 0) % 4;
    delete hold.check;
    buddy.containmentActivity = "watch";
    moveBuddy(level2, buddy, { x: buddy.x, z: buddy.z }, dt, 0);
    return;
  }
  if (!hold.check) {
    hold.checkIndex = (hold.checkIndex || 0) + 1;
    const drifted = group.filter((a) => hold.positions[a.id] && distance$5(a, hold.positions[a.id]) > 1.2).sort((a, b) => distance$5(b, hold.positions[b.id]) - distance$5(a, hold.positions[a.id]));
    const edge = drifted[0];
    const preferred = edge ? Math.atan2(edge.x - anchor.x, edge.z - anchor.z) : hold.angle + (hold.checkIndex % 2 ? 1 : -1) * Math.PI / 3;
    for (let i = 0; i < 24; i++) {
      const angle = preferred + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12;
      const p = { x: anchor.x + Math.sin(angle) * reach, z: anchor.z + Math.cos(angle) * reach };
      if (!canOccupy(level2, p.x, p.z, 0.68)) continue;
      const route = buddyNavigationTarget(level2, buddy, p, 0.6);
      const dx = route.x - buddy.x, dz = route.z - buddy.z, d2 = dx * dx + dz * dz;
      const t = d2 ? Math.max(0, Math.min(1, ((anchor.x - buddy.x) * dx + (anchor.z - buddy.z) * dz) / d2)) : 0;
      const closest = { x: buddy.x + dx * t, z: buddy.z + dz * t };
      if (distance$5(buddy, anchor) > extent + 1 && distance$5(closest, anchor) < extent + 1) continue;
      hold.check = p;
      hold.angle = angle;
      hold.checkStarted = level2.time;
      break;
    }
  }
  const desired = hold.check || { x: buddy.x, z: buddy.z };
  buddy.containmentActivity = "check";
  buddy.desired = desired;
  const waypoint = buddyRecoveryTarget(level2, buddy, desired, dt, {
    taskKey: task,
    active: distance$5(buddy, desired) > 0.5
  });
  moveBuddy(level2, buddy, waypoint, dt, 2.6);
  if (hold.check && level2.time - hold.checkStarted > 15) {
    delete hold.check;
    hold.watchUntil = level2.time + 4;
  }
}
function updateBuddy(level2, active, effects2, dt, events) {
  if (!(dt > 0) || !effects2.helper) return { forces: /* @__PURE__ */ new Map(), memberIds: /* @__PURE__ */ new Set() };
  if (level2.dog.trainingEffects) {
    const claimed = /* @__PURE__ */ new Set();
    const team = { forces: /* @__PURE__ */ new Map(), memberIds: /* @__PURE__ */ new Set(), holds: /* @__PURE__ */ new Map(), herds: /* @__PURE__ */ new Map() };
    for (const buddy2 of level2.helpers.filter((actor) => actor.type === "helper")) {
      const available = active.filter((animal) => !claimed.has(animal.id));
      const result = workFlock(level2, available, buddy2, buddy2.herd, 3, 1, dt, events);
      for (const id of [...buddy2.clusterIds, buddy2.targetId]) {
        if (id == null) continue;
        claimed.add(id);
        team.herds.set(id, buddy2.herd);
      }
      for (const [id, force] of result.forces) {
        team.forces.set(id, force);
        team.memberIds.add(id);
      }
      for (const [id, point] of result.holds || []) team.holds.set(id, point);
    }
    return team;
  }
  let buddy = level2.helpers.find((h) => h.type === "helper");
  if (!buddy) {
    buddy = { type: "helper", x: level2.dog.x, z: level2.dog.z };
    level2.helpers.push(buddy);
  }
  return workFlock(
    level2,
    active,
    buddy,
    level2.buddyHerd ||= {},
    effects2.helperTier,
    effects2.helperStrength,
    dt,
    events
  );
}
function workFlock(level2, active, buddy, state, tier, strengthScale, dt, events) {
  const training2 = buddy.trainingEffects;
  if (training2) {
    buddy.barkState ??= createBarkState(training2.barkCharges);
    stepBark(buddy.barkState, dt);
  }
  buddy.barking = level2.time < (buddy.barkUntil || 0);
  let stray = tier >= 3 && active.find((a) => a.id === state.retrieveId);
  const candidates2 = active.filter((a) => a.id !== stray?.id && !a.wander && !a.wanderHome);
  const signature = candidates2.map((a) => a.id).join(",");
  if (!state.groups || signature !== state.signature || level2.time - state.checkedAt >= 0.25) {
    state.allGroups = flockGroups(level2, candidates2);
    state.groups = state.allGroups.filter((g) => g.length >= 2);
    state.signature = signature;
    state.checkedAt = level2.time;
  }
  let groups = state.groups;
  if (!groups.length && tier >= 2) {
    const solo = (state.allGroups || []).filter((g) => nearPassage(level2, g[0])).sort((a, b) => distance$5(buddy, a[0]) - distance$5(buddy, b[0]))[0];
    if (solo) groups = [solo];
  }
  groups.sort((a, b) => b.length - a.length || stableOrder(a, b, state.travelIds));
  const main2 = groups[0];
  if (!main2) {
    buddy.mode = "standby";
    buddy.clusterIds = [];
    buddy.targetId = null;
    buddy.barking = false;
    if (state.task !== "standby") {
      buddy.moveSpeed = 0;
      buddy.vx = 0;
      buddy.vz = 0;
      delete buddy.buddyNavigation;
      resetBuddyRecovery(buddy);
      delete state.passage;
      delete state.workHeading;
      delete state.orbitSide;
      delete state.yield;
      delete buddy.forward;
    }
    state.task = "standby";
    delete state.containment;
    delete state.retrieveId;
    standby(level2, buddy, state, dt);
    return { forces: /* @__PURE__ */ new Map(), memberIds: /* @__PURE__ */ new Set() };
  }
  state.travelIds = main2.map((a) => a.id);
  const nearestGroup = (animal) => [...groups].sort((a, b) => distance$5(animal, center(a)) - distance$5(animal, center(b)) || stableOrder(a, b))[0];
  if (stray) {
    const destination2 = nearestGroup(stray);
    if (destination2.some((a) => distance$5(a, stray) <= 4.5 && hasClearGroundPath(level2, a, stray, 0.15))) {
      delete state.retrieveId;
      stray = null;
    }
  }
  if (tier >= 3 && !stray && groups.some((g) => g.length >= 2)) {
    stray = active.filter((a) => (a.wander || a.wanderHome) && !groups.some((g) => g.some((v2) => v2.id === a.id))).sort(
      (a, b) => Number(Boolean(b.wander?.bolting)) - Number(Boolean(a.wander?.bolting)) || distance$5(buddy, a) - distance$5(buddy, b) || a.id - b.id
    )[0];
    if (stray) state.retrieveId = stray.id;
  }
  if (!stray) delete state.retrieveId;
  let selected = tier >= 2 ? [...groups].sort((a, b) => a.length - b.length || stableOrder(a, b, buddy.clusterIds))[0] : main2;
  if (tier >= 2 && state.passage) {
    const remaining = active.filter((a) => state.passage.ids.includes(a.id) && !a.wander && !a.wanderHome);
    if (remaining.length && !passageComplete(level2, state.passage, remaining)) selected = remaining;
  }
  const group = stray ? nearestGroup(stray) : selected;
  const { moving, forward, measured } = groupTravel(state, group, dt, level2.time);
  state.forward = measured;
  const containment = containmentState(level2, state, group);
  const passage = !containment && !stray && tier >= 2 ? choosePassage(level2, state, group, forward) : null;
  if (containment) delete state.passage;
  const task = `${stray ? "retrieve" : containment ? "contain" : passage?.kind || "flock"}:${stray?.id ?? group.map((a) => a.id).join(",")}`;
  if (state.task !== task) {
    delete buddy.buddyNavigation;
    resetBuddyRecovery(buddy);
    delete state.standby;
    delete state.yield;
    delete state.orbitSide;
    delete state.workHeading;
  }
  state.task = task;
  const centroid = center(group);
  buddy.clusterIds = group.map((a) => a.id);
  buddy.anchor = centroid;
  buddy.targetId = stray?.id ?? null;
  const holds = /* @__PURE__ */ new Map();
  if (containment) {
    const local = group.some((a) => distance$5(buddy, a) < 12 && hasClearGroundPath(level2, buddy, a, 0.15));
    const currentCenter = center(group);
    const extent = Math.max(3, ...group.map((a) => distance$5(a, currentCenter) + animalRadius(a)));
    const structural = { ...level2, obstacles: [] };
    const attending = distance$5(buddy, currentCenter) <= extent + 8 && group.some((a) => hasClearGroundPath(structural, buddy, a, 0.6));
    if (containment.acquired && !attending) containment.acquired = false;
    if (!containment.acquired) containment.anchor = currentCenter;
    if (!containment.acquired && local) {
      containment.acquired = true;
      containment.anchor = center(group);
      containment.positions = Object.fromEntries(group.map((a) => [a.id, { x: a.x, z: a.z }]));
    }
    if (containment.acquired) for (const a of group) holds.set(a.id, containment.positions[a.id]);
  }
  if (containment && !stray) {
    patrolContainment(level2, buddy, state, containment, group, dt, task);
    return { forces: /* @__PURE__ */ new Map(), memberIds: /* @__PURE__ */ new Set(), holds };
  }
  let subject = centroid, drive = forward;
  if (stray) {
    subject = stray;
    const radius = animalRadius(stray);
    const waypoint2 = buddyNavigationTarget(level2, stray, centroid, radius);
    drive = normal$2(waypoint2.x - stray.x, waypoint2.z - stray.z);
  }
  if (passage) {
    subject = [...group].sort(
      (a, b) => passage.kind === "bridge" ? alongBridge(a, passage.bridge, passage.sign) - alongBridge(b, passage.bridge, passage.sign) : distance$5(b, level2.target) - distance$5(a, level2.target)
    )[0];
    const waypoint2 = buddyNavigationTarget(level2, subject, passageTarget(level2, passage, subject), radiusOf$1(subject));
    drive = normal$2(waypoint2.x - subject.x, waypoint2.z - subject.z);
  }
  if (stray || passage) {
    const angle = Math.atan2(drive.x, drive.z);
    state.workHeading = turnToward(state.workHeading ?? angle, angle, 1.8, dt);
    drive = { x: Math.sin(state.workHeading), z: Math.cos(state.workHeading) };
  } else delete state.workHeading;
  buddy.mode = stray ? "retrieve" : passage ? passage.kind : moving ? "herd" : "hold";
  const rear = stray || passage ? 0 : Math.min(...group.map((a) => (a.x - centroid.x) * drive.x + (a.z - centroid.z) * drive.z));
  const lead = stray ? { x: (stray.vx || 0) * 0.4, z: (stray.vz || 0) * 0.4 } : { x: 0, z: 0 };
  let desired = { x: subject.x + drive.x * (rear - 3.2) + lead.x, z: subject.z + drive.z * (rear - 3.2) + lead.z };
  buddy.desired = desired;
  buddy.forward = { ...drive };
  const offset = { x: buddy.x - subject.x, z: buddy.z - subject.z };
  let approach = desired;
  if (offset.x * drive.x + offset.z * drive.z > -2.5 && distance$5(buddy, subject) < 8) {
    const side = state.orbitSide ||= Math.sign(offset.x * -drive.z + offset.z * drive.x) || 1;
    approach = {
      x: subject.x - drive.x * 4.5 - drive.z * side * 5 + lead.x,
      z: subject.z - drive.z * 4.5 + drive.x * side * 5 + lead.z
    };
  }
  if (offset.x * drive.x + offset.z * drive.z < -3) delete state.orbitSide;
  approach = workingGap(level2, buddy, state, approach, drive, passage);
  buddy.desired = approach;
  const waypoint = buddyRecoveryTarget(level2, buddy, approach, dt, {
    taskKey: task,
    active: distance$5(buddy, approach) > 0.5,
    yielding: Boolean(state.yield) && distance$5(buddy, level2.dog) < 2.2
  });
  moveBuddy(level2, buddy, waypoint, dt, stray ? 9 : 7);
  const subjects = stray ? [stray] : group;
  const forces = /* @__PURE__ */ new Map(), memberIds = /* @__PURE__ */ new Set();
  if (!moving && !stray && !passage) return { forces, memberIds, holds };
  const directionFor = (a) => {
    if (!passage) return drive;
    const waypoint2 = buddyNavigationTarget(level2, a, passageTarget(level2, passage, a), radiusOf$1(a));
    return normal$2(waypoint2.x - a.x, waypoint2.z - a.z);
  };
  const inPosition = (a) => {
    if (passage?.kind === "bridge" && alongBridge(a, passage.bridge, passage.sign) > passage.bridge.length / 2 + 3)
      return false;
    const forward2 = directionFor(a);
    const away = normal$2(a.x - buddy.x, a.z - buddy.z);
    return away.x * forward2.x + away.z * forward2.z > 0.6 && distance$5(buddy, a) < 8 + (training2?.signalBoost ?? 0) && hasClearGroundPath(level2, buddy, a, 0.15);
  };
  if (tier >= 2 && level2.time >= (buddy.nextBarkAt || 0) && subjects.some(inPosition) && (!training2 || triggerBark(buddy.barkState))) {
    buddy.barkUntil = level2.time + 0.65;
    buddy.nextBarkAt = training2 ? buddy.barkUntil : level2.time + 3.2;
    buddy.barking = true;
    events.push({
      type: "buddyBark",
      x: buddy.x,
      z: buddy.z,
      ...buddy.slot ? { dogId: buddy.id, model: buddy.model } : {}
    });
  }
  for (const animal of subjects) {
    if (!inPosition(animal)) continue;
    const radius = animalRadius(animal);
    const strength = (stray ? 3.7 : passage ? 2.4 : 1.15) * strengthScale * (buddy.barking ? training2?.barkMultiplier ?? 1.45 : 1);
    const forceDirection = directionFor(animal);
    const lateral = stray || passage ? 0 : (centroid.x - animal.x) * -drive.z + (centroid.z - animal.z) * drive.x;
    const correction = Math.max(-0.6, Math.min(0.6, lateral * 0.12));
    const vector = {
      x: forceDirection.x * strength - forceDirection.z * correction,
      z: forceDirection.z * strength + forceDirection.x * correction
    };
    const ahead = { x: animal.x + forceDirection.x * 0.7, z: animal.z + forceDirection.z * 0.7 };
    if (!canOccupy(level2, ahead.x, ahead.z, radius) || !hasClearGroundPath(level2, animal, ahead, radius)) continue;
    forces.set(animal.id, vector);
    memberIds.add(animal.id);
  }
  return { forces, memberIds, holds };
}
const GAMEPLAY$3 = resolveConfig(settings$8, "gameplay", CONFIG_CONTRACTS.gameplay);
if (GAMEPLAY$3.companions.resumeRadius > GAMEPLAY$3.companions.initialRadius || GAMEPLAY$3.companions.initialRadius > GAMEPLAY$3.companions.attendanceRadius)
  throw new RangeError("gameplay.companions: attendance hysteresis radii are out of order");
const clamp$8 = (value, min, max) => Math.max(min, Math.min(max, value));
const distance$4 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const normal$1 = (x, z) => {
  const length = Math.hypot(x, z);
  return length > 1e-4 ? { x: x / length, z: z / length } : { x: 0, z: 0 };
};
const centerOf$1 = (group) => group.reduce((sum, a) => ({ x: sum.x + a.x / group.length, z: sum.z + a.z / group.length }), { x: 0, z: 0 });
function clearSignal$1(level2, a, b, radius = 0.15) {
  return hasClearGroundPath(level2, a, b, radius);
}
function largestHerd(level2, active, previousIds = []) {
  const groups = flockGroups(level2, active);
  groups.sort(
    (a, b) => b.length - a.length || b.filter((v2) => previousIds.includes(v2.id)).length - a.filter((v2) => previousIds.includes(v2.id)).length || Math.min(...a.map((v2) => v2.id)) - Math.min(...b.map((v2) => v2.id))
  );
  return groups[0] || [];
}
function companionState(level2, active, effects2, dt) {
  const kinds = [effects2.drone && "drone"].filter(Boolean);
  level2.helpers ||= [];
  level2.helpers = level2.helpers.filter((h) => kinds.includes(h.type) || effects2.helper && h.type === "helper");
  if (!kinds.length || !active.length) return { helpers: [], group: [], memberIds: /* @__PURE__ */ new Set(), hold: false };
  const state = level2.companionHerd ||= {};
  const activeSignature = active.map((a) => a.id).join(",");
  if (!state.group || state.activeSignature !== activeSignature || level2.time - state.clusterTime > GAMEPLAY$3.companions.clusterSeconds) {
    state.group = largestHerd(level2, active, state.clusterIds);
    state.activeSignature = activeSignature;
    state.clusterTime = level2.time;
  }
  const group = state.group;
  if (group.length < 2) {
    state.mode = "standby";
    state.clusterIds = [];
    state.positions = {};
    for (const kind of kinds) {
      let helper = level2.helpers.find((h) => h.type === kind);
      if (!helper) {
        helper = { type: kind, x: level2.dog.x, z: level2.dog.z };
        level2.helpers.push(helper);
      }
      helper.mode = "standby";
      helper.clusterIds = [];
      helper.anchor = { x: helper.x, z: helper.z };
    }
    return { helpers: level2.helpers, group: [], memberIds: /* @__PURE__ */ new Set(), hold: false, state };
  }
  const centroid = centerOf$1(group);
  const ids = group.map((a) => a.id), memberIds = new Set(ids);
  let playerDistance = Infinity;
  for (const animal of group) {
    const d = distance$4(level2.dog, animal);
    if (d <= GAMEPLAY$3.companions.attendanceRadius && d < playerDistance && clearSignal$1(level2, level2.dog, animal))
      playerDistance = d;
  }
  const hold = state.mode && state.mode !== "standby" ? state.mode === "hold" ? playerDistance >= GAMEPLAY$3.companions.resumeRadius : playerDistance > GAMEPLAY$3.companions.attendanceRadius : playerDistance > GAMEPLAY$3.companions.initialRadius;
  const overlap2 = (state.clusterIds || []).filter((id) => memberIds.has(id)).length;
  const changedHerd = !state.clusterIds || overlap2 < Math.min(state.clusterIds.length, ids.length) / 2;
  if (hold && (state.mode !== "hold" || changedHerd)) {
    state.anchor = { ...centroid };
    state.positions = Object.fromEntries(group.map((a) => [a.id, { x: a.x, z: a.z }]));
  }
  if (!hold) {
    state.anchor = { ...centroid };
    state.positions = {};
  }
  if (hold) for (const animal of group) state.positions[animal.id] ||= { x: animal.x, z: animal.z };
  state.mode = hold ? "hold" : "assist";
  state.clusterIds = ids;
  for (const kind of kinds) {
    let helper = level2.helpers.find((h) => h.type === kind);
    if (!helper) {
      helper = {
        type: kind,
        x: kind === "drone" ? centroid.x : level2.dog.x,
        z: kind === "drone" ? centroid.z : level2.dog.z
      };
      level2.helpers.push(helper);
    }
    helper.mode = state.mode;
    helper.clusterIds = [...ids];
    helper.anchor = { ...state.anchor };
    const direction = normal$1(centroid.x - helper.x, centroid.z - helper.z);
    const travel = Math.min(distance$4(helper, centroid), dt * GAMEPLAY$3.companions.droneSpeed);
    helper.x += direction.x * travel;
    helper.z += direction.z * travel;
  }
  return { helpers: level2.helpers, group, centroid, memberIds, hold, state };
}
function companionAssist(level2, companions2, dog2, effects2) {
  const forces = /* @__PURE__ */ new Map();
  if (!companions2.group.length || companions2.hold) return forces;
  const { group, centroid } = companions2;
  const forward = normal$1(centroid.x - dog2.x, centroid.z - dog2.z);
  const lateral = { x: -forward.z, z: forward.x };
  const strength = Math.min(1.2, effects2.droneStrength * 0.35);
  const comfortable = Math.max(2.1, Math.sqrt(group.length) * 0.66);
  for (const animal of group) {
    const offset = (centroid.x - animal.x) * lateral.x + (centroid.z - animal.z) * lateral.z;
    const force = clamp$8(Math.sign(offset) * Math.max(0, Math.abs(offset) - comfortable) * strength, -0.75, 0.75);
    const vector = { x: lateral.x * force, z: lateral.z * force };
    const radius = animalRadius(animal);
    if (force && !clearSignal$1(level2, animal, { x: animal.x + vector.x, z: animal.z + vector.z }, radius)) continue;
    if (!canOccupy(level2, animal.x + vector.x * 0.7, animal.z + vector.z * 0.7, radius)) continue;
    forces.set(animal.id, vector);
  }
  const total = [...forces.values()].reduce((sum, f) => ({ x: sum.x + f.x, z: sum.z + f.z }), { x: 0, z: 0 });
  for (const vector of forces.values()) {
    vector.x -= total.x / forces.size;
    vector.z -= total.z / forces.size;
  }
  return forces;
}
const clamp$7 = (v2, a, b) => Math.max(a, Math.min(b, v2));
function hash$1(seed, id, salt) {
  let x = (seed ^ Math.imul(id + 1, 2654435761) ^ salt) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 2146121005);
  x ^= x >>> 15;
  x = Math.imul(x, 2221713035);
  return ((x ^ x >>> 16) >>> 0) / 4294967296;
}
function temperament(level2, animal) {
  return animal.temperament ||= {
    confidence: 0.94 + 0.12 * hash$1(level2.seed, animal.id, 49169),
    curiosity: 0.9 + 0.2 * hash$1(level2.seed, animal.id, 49170),
    follow: 0.94 + 0.06 * hash$1(level2.seed, animal.id, 49171)
  };
}
function familiarNeighbor(level2, a, b) {
  const low = Math.min(a.id, b.id), high = Math.max(a.id, b.id);
  return hash$1(level2.seed, low, Math.imul(high + 1, 2246822507)) < 0.18;
}
function updateRelaxation(level2, animal, pressure, dt, attentionHeading, clock = level2.time) {
  if (pressure > 0.03) {
    animal.relaxation = 0;
    animal.quietSince = clock;
    animal.attentionHeading = attentionHeading ?? animal.heading;
  } else {
    animal.quietSince ??= clock;
    const wait = 1.5 + hash$1(level2.seed, animal.id, 386929) * 2;
    const target2 = clamp$7((clock - animal.quietSince - wait) / 4, 0, 1);
    animal.relaxation = Math.max(animal.relaxation || 0, target2);
  }
}
function outsideDestination(level2, p, margin) {
  const shape = targetFootprint(level2.target), local = targetLocalPoint(level2.target, p);
  return Math.abs(local.forward) > shape.halfLength + margin || Math.abs(local.lateral) > shape.halfWidth + margin;
}
function unattendedBrowse(level2, animal, controlled, dt) {
  const states = level2.unattendedBrowse ||= /* @__PURE__ */ new Map();
  if (controlled) {
    states.delete(animal.id);
    return null;
  }
  let state = states.get(animal.id);
  if (!state) {
    state = { since: level2.time, cycle: 0 };
    states.set(animal.id, state);
  }
  if (level2.time - state.since < 8) return null;
  const radius = animalRadius(animal), traits = temperament(level2, animal);
  if (!state.next || level2.time >= state.next) {
    const cycle = state.cycle++, salt = Math.imul(cycle + 1, 7919);
    state.next = level2.time + 24 + hash$1(level2.seed, animal.id, salt ^ 2817) * 10;
    state.departAt = level2.time + 0.35;
    state.walkUntil = state.departAt + 10;
    state.target = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      let angle = hash$1(level2.seed, animal.id, salt ^ Math.imul(attempt + 1, 521288629)) * Math.PI * 2;
      const origin2 = level2.spawn || {
        x: (level2.bounds.minX + level2.bounds.maxX) / 2,
        z: (level2.bounds.minZ + level2.bounds.maxZ) / 2
      };
      const outward = { x: animal.x - origin2.x, z: animal.z - origin2.z };
      if (Math.hypot(outward.x, outward.z) > 0.5 && Math.sin(angle) * outward.x + Math.cos(angle) * outward.z < 0)
        angle += Math.PI;
      const reach = (4 + hash$1(level2.seed, animal.id, salt ^ 3073) * 5) * traits.curiosity;
      const p = { x: animal.x + Math.sin(angle) * reach, z: animal.z + Math.cos(angle) * reach };
      if (outsideDestination(level2, p, radius + 2) && outsideDestination(level2, animal, radius + 2) && canOccupy(level2, p.x, p.z, radius) && hasClearGroundPath(level2, animal, p, radius)) {
        state.target = p;
        break;
      }
    }
  }
  if (!state.target || level2.time >= state.walkUntil) return { x: 0, z: 0, resting: true };
  const dx = state.target.x - animal.x, dz = state.target.z - animal.z, d = Math.hypot(dx, dz);
  if (d < 0.18) return { x: 0, z: 0, resting: true };
  if (level2.time < state.departAt - 1e-9)
    return {
      x: 0,
      z: 0,
      resting: false,
      preparing: true,
      heading: Math.atan2(dx, dz),
      anticipation: clamp$7(1 - (state.departAt - level2.time) / 0.35, 0.01, 1)
    };
  const speed = Math.min(0.55, d * 0.6) * traits.curiosity;
  const next = { x: animal.x + dx / d * speed * dt, z: animal.z + dz / d * speed * dt };
  if (!outsideDestination(level2, next, radius + 1.8)) return { x: 0, z: 0, resting: true };
  return { x: dx / d * speed, z: dz / d * speed, resting: false };
}
const GAMEPLAY$2 = resolveConfig(settings$8, "gameplay", CONFIG_CONTRACTS.gameplay);
const clamp$6 = (value, min, max) => Math.max(min, Math.min(max, value));
const distance$3 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function roamSavedAnimals(level2, dt, phaseTime) {
  if (dt <= 0) return;
  const shape = targetFootprint(level2.target);
  for (const animal of level2.animals) {
    if (!animal.saved) continue;
    const radius = animalRadius(animal);
    const local = targetLocalPoint(level2.target, animal);
    const phase = animal.roamPhase ?? animal.id * 2.399963229728653;
    animal.roamPhase = phase;
    const halfForward = shape.halfLength - radius - 0.48;
    const halfLateral = shape.halfWidth - radius - 0.24;
    const epoch = Math.floor((phaseTime + animal.id * 7 % 19) / GAMEPLAY$2.saved.reservationSeconds);
    if (!animal.arrivalRest || animal.arrivalRest.epoch !== epoch) {
      let best = null, bestScore = -Infinity;
      const spacing = GAMEPLAY$2.saved.patchSpacing, forwardStart = -halfForward * 0.25;
      for (let forward = forwardStart; forward <= halfForward; forward += spacing)
        for (let lateral = -halfLateral; lateral <= halfLateral; lateral += spacing) {
          const point = targetWorldPoint(level2.target, forward, lateral);
          if (!canOccupy(level2, point.x, point.z, radius) || !hasClearGroundPath(level2, animal, point, radius))
            continue;
          let clearance = Infinity;
          for (const other of level2.animals) {
            if (other === animal || !other.saved) continue;
            const reserved = other.arrivalRest?.point || other;
            clearance = Math.min(clearance, distance$3(point, reserved) - radius - animalRadius(other));
          }
          const score2 = Math.min(3, clearance) + forward * 0.025 - distance$3(point, animal) * 0.025 + Math.sin(phase + forward + lateral + epoch) * 0.04;
          if (score2 > bestScore) {
            bestScore = score2;
            best = { point, forward, lateral, epoch };
          }
        }
      animal.arrivalRest = best || {
        point: { x: animal.x, z: animal.z },
        forward: local.forward,
        lateral: local.lateral,
        epoch
      };
    }
    const goal = animal.arrivalRest;
    const arrived = Math.hypot(goal.forward - local.forward, goal.lateral - local.lateral) < 0.12;
    let vx = arrived ? 0 : (goal.forward - local.forward) * 0.65;
    let vz = arrived ? 0 : (goal.lateral - local.lateral) * 0.65;
    for (const other of level2.animals) {
      if (other === animal || !other.saved) continue;
      const dx = animal.x - other.x, dz = animal.z - other.z, d = Math.hypot(dx, dz);
      const separation = radius + animalRadius(other) + 0.35;
      if (d > 1e-4 && d < separation) {
        const force = (separation - d) / d * 2.5;
        vx += (dx * shape.forward.x + dz * shape.forward.z) * force;
        vz += (dx * shape.side.x + dz * shape.side.z) * force;
      }
    }
    const entranceEdge = -shape.halfLength + radius;
    if (local.forward < entranceEdge + 0.45) vx += (entranceEdge + 0.45 - local.forward) * 1.2;
    const f = shape.forward, s = shape.side;
    let wx = f.x * vx + s.x * vz, wz = f.z * vx + s.z * vz;
    const speed = Math.hypot(wx, wz);
    if (speed > GAMEPLAY$2.saved.maximumSpeed) {
      wx *= GAMEPLAY$2.saved.maximumSpeed / speed;
      wz *= GAMEPLAY$2.saved.maximumSpeed / speed;
    }
    const before = { x: animal.x, z: animal.z };
    moveBody(level2, animal, wx * dt, wz * dt, radius);
    const crowdEnergy = (point) => level2.animals.reduce(
      (sum, other) => other === animal || !other.saved ? sum : sum + Math.max(0, radius + animalRadius(other) + 0.04 - distance$3(point, other)) ** 2,
      0
    );
    const priorEnergy = crowdEnergy(before);
    if (crowdEnergy(animal) > priorEnergy + 1e-10 || !(canOccupy(level2, animal.x, animal.z, radius) && containsTarget(level2.target, animal, radius))) {
      animal.x = before.x;
      animal.z = before.z;
      if (priorEnergy > 1e-8) {
        let best = before, energy = priorEnergy;
        for (let direction = 0; direction < 16; direction++) {
          const travel = Math.min(0.45, GAMEPLAY$2.saved.maximumSpeed) * dt;
          const angle = direction * Math.PI / 8, p = { x: before.x + Math.sin(angle) * travel, z: before.z + Math.cos(angle) * travel };
          if (!canOccupy(level2, p.x, p.z, radius) || !containsTarget(level2.target, p, radius) || !hasClearGroundPath(level2, before, p, radius))
            continue;
          const candidate = crowdEnergy(p);
          if (candidate < energy - 1e-10) {
            best = p;
            energy = candidate;
          }
        }
        animal.x = best.x;
        animal.z = best.z;
      }
    }
    animal.vx = (animal.x - before.x) / dt;
    animal.vz = (animal.z - before.z) / dt;
    animal.alert = 0;
    updateRelaxation(level2, animal, 0, dt, void 0, phaseTime);
    animal.heading = Math.hypot(animal.vx, animal.vz) > 0.03 ? Math.atan2(animal.vx, animal.vz) : animal.heading || 0;
  }
}
function stepSavedRoaming(level2, dt = 1 / 60) {
  dt = clamp$6(Number(dt) || 0, 0, GAMEPLAY$2.simulation.maximumStepSeconds);
  if (level2.completed && dt > 0) {
    level2.savedRoamTime = (level2.savedRoamTime ?? (level2.time || 0)) + dt;
    roamSavedAnimals(level2, dt, level2.savedRoamTime);
  }
}
const GATE_BUTTON_RADIUS = 0.65;
function gateSwitchPanels(gate2) {
  const f = { x: Math.sin(gate2.heading), z: Math.cos(gate2.heading) }, side = gate2.width / 2 + 0.65;
  const thickness = gate2.material === "stone" ? 0.3 : 0.18;
  const point = (sign, offset) => ({
    x: gate2.x + f.x * sign * offset + f.z * side,
    z: gate2.z + f.z * sign * offset - f.x * side
  });
  return [-1, 1].map((sign) => ({
    ...point(sign, thickness + 0.08),
    y: 1.05,
    sign,
    heading: gate2.heading + (sign < 0 ? Math.PI : 0),
    approach: point(sign, thickness + 0.62 + 0.12)
  }));
}
function changedGeometry(level2) {
  level2.geometryRevision = (level2.geometryRevision || 0) + 1;
  level2.flockVisibility?.clear();
}
function panelOccupied(level2, gate2, dog2) {
  const { a, b } = gateSegment(gate2), thickness = gate2.material === "stone" ? 0.3 : 0.18;
  const bodies = [
    { body: dog2, radius: 0.62 },
    ...(level2.animals || []).map((body2) => ({ body: body2, radius: animalRadius(body2) })),
    ...(level2.helpers || []).filter((body2) => body2.type === "helper").map((body2) => ({ body: body2, radius: 0.62 }))
  ];
  return bodies.some(
    ({ body: body2, radius }) => body2 && distance$7(body2, closestOnSegment(body2, a, b)) < radius + thickness + 0.02
  );
}
function updateGateContacts(level2, dog2) {
  const events = [], actors = [dog2, ...(level2.helpers || []).filter((body2) => body2.type === "helper")].filter(Boolean);
  for (const gate2 of level2.gates || []) {
    if (!gate2.operable) continue;
    const panels = gateSwitchPanels(gate2), f = { x: Math.sin(gate2.heading), z: Math.cos(gate2.heading) };
    const onSide = (body2, panel) => ((body2.x - gate2.x) * f.x + (body2.z - gate2.z) * f.z) * panel.sign > 0;
    const touching = actors.some(
      (body2) => panels.some((p) => onSide(body2, p) && distance$7(body2, p) <= GATE_BUTTON_RADIUS + 0.62)
    );
    const latched = Boolean(gate2.buttonContact);
    if (!touching) {
      if (actors.every(
        (body2) => panels.every((p) => !onSide(body2, p) || distance$7(body2, p) > GATE_BUTTON_RADIUS + 0.62 + 0.2)
      ))
        gate2.buttonContact = false;
      continue;
    }
    gate2.buttonContact = true;
    if (latched) continue;
    const actor = actors.find(
      (body2) => canOccupy(level2, body2.x, body2.z, 0.62) && panels.some(
        (p) => onSide(body2, p) && distance$7(body2, p) <= GATE_BUTTON_RADIUS + 0.62 && hasClearGroundPath(level2, body2, p.approach, 0.62)
      )
    );
    if (!actor) continue;
    if (gate2.open && panelOccupied(level2, gate2, dog2)) {
      events.push({ type: "gateBlocked", id: gate2.id });
      continue;
    }
    gate2.open = !gate2.open;
    changedGeometry(level2);
    events.push({ type: "gateToggled", id: gate2.id, open: gate2.open });
  }
  return events;
}
const pace = 0.8;
const strollRadius = 3;
const restBetweenStrolls = 28;
function idleDogInput(level2, dog2, input2, dt, tuning2, effects2) {
  if (!input2.allowIdleWander || input2.bark || input2.x || (input2.z ?? input2.y)) {
    if (level2.dogIdleWalk) delete level2.dogIdleWalk;
    return null;
  }
  const state = level2.dogIdleWalk ??= {
    actor: dog2,
    anchor: { x: dog2.x, z: dog2.z },
    time: 0,
    rest: 0,
    direction: (level2.seed || 0) * 0.61803398875 % 1,
    target: null
  };
  if (state.actor !== dog2) {
    delete level2.dogIdleWalk;
    return null;
  }
  state.time += dt;
  if (state.time <= tuning2.dogIdleWanderSeconds + 1e-8) return null;
  if (state.rest > 0) {
    state.rest -= dt;
    return null;
  }
  const separation = tuning2.signalRadius + effects2.signalBoost + strollRadius;
  const awayFromLivestock = (point) => level2.animals.every((animal) => Math.hypot(animal.x - point.x, animal.z - point.z) > separation);
  const clearStroll = (point) => hasClearGroundPath(level2, dog2, point, tuning2.dogRadius) && (level2.gates || []).every(
    (gate2) => !gate2.operable || gateSwitchPanels(gate2).every(
      (panel) => distance$7(panel, closestOnSegment(panel, dog2, point)) > GATE_BUTTON_RADIUS + tuning2.dogRadius + 0.2
    )
  );
  if (!state.target) {
    for (let attempt = 0; attempt < 8; attempt++) {
      state.direction = (state.direction + 0.61803398875) % 1;
      const angle = state.direction * Math.PI * 2;
      const point = {
        x: state.anchor.x + Math.sin(angle) * strollRadius,
        z: state.anchor.z + Math.cos(angle) * strollRadius
      };
      if (awayFromLivestock(point) && canOccupy(level2, point.x, point.z, tuning2.dogRadius) && clearStroll(point)) {
        state.target = point;
        break;
      }
    }
  }
  if (state.target && awayFromLivestock(dog2)) {
    const x = state.target.x - dog2.x;
    const z = state.target.z - dog2.z;
    const distance2 = Math.hypot(x, z);
    if (distance2 > 0.15 && clearStroll(state.target)) {
      const speed = Math.min(pace, distance2 / dt) / (tuning2.dogSpeed + effects2.speedBoost);
      return { x: x / distance2 * speed, z: z / distance2 * speed };
    }
  }
  state.target = null;
  state.rest = restBetweenStrolls;
  return null;
}
const livestock$1 = { "sampleRate": 12, "clips": { "turn": { "sheepRate": 3.141592653589793, "cowRate": 2.0943951023931953, "pivotGaitCap": 2 }, "walk": { "limbPhase": [0, 3.141592653589793, 3.141592653589793, 0], "frequency": 12, "phasePerAnimal": 0.8, "amplitude": 0.15, "maxPitch": 0.5, "bobFrequency": 12, "bobAmplitude": 0.025, "bobCap": 0.07, "rollFrequency": 9, "rollAmplitude": 0.02, "rollCap": 0.055 }, "graze": { "riseRate": 2, "recoverRate": 4, "drop": 0.3, "pitch": 1.05, "wobbleFrequency": 3, "wobblePerAnimal": 1.7, "wobbleAmplitude": 0.02 }, "alert": { "yawLimit": 0.38, "yawRate": 12, "anticipation": 0.32, "headLift": 0.055, "shift": 0.035 }, "earFlick": { "period": 6.2, "jitter": 3, "duration": 0.42, "amplitude": 0.23 }, "tailSwish": { "period": 9.5, "jitter": 4, "duration": 1.4, "phase": 1.7, "frequency": 10, "phaseFrequency": 17, "cowAmplitude": 0.32, "sheepAmplitude": 0.22 }, "blink": { "period": 4, "jitter": 3, "duration": 0.18, "phase": 2.3, "amplitude": 0.94 }, "chew": { "period": 3, "jitter": 1, "duration": 1.7, "phase": 1.3, "frequency": 7, "phaseFrequency": 13, "amplitude": 0.014 } } };
const drone$1 = { "clips": { "hover": { "height": 2, "frequency": 4, "amplitude": 0.18 }, "rotor": { "speed": 35 } } };
const actorMotion = {
  livestock: livestock$1,
  drone: drone$1
};
const { alert: alertPose, earFlick, tailSwish, blink, chew } = actorMotion.livestock.clips;
const clamp$5 = (value, low, high) => Math.max(low, Math.min(high, value));
const pulse = (time, period, duration, phase) => {
  const t = ((time + phase * period) % period + period) % period;
  return t < duration ? Math.sin(Math.PI * t / duration) : 0;
};
function updateHerdPose(state, animal, dt, heading) {
  if (!(dt > 0) || !Number.isFinite(dt)) return;
  const phase = (Math.imul((animal.id || 0) + 1, 1597334677) >>> 0) / 4294967296;
  const time = state.herdPoseTime = (state.herdPoseTime || 0) + dt;
  const speed = Math.hypot(animal.vx || 0, animal.vz || 0);
  const threat = (animal.alert || 0) >= 0.03 || Boolean(animal.wander?.bolting);
  const ordinary = threat ? 0 : clamp$5(animal.ordinaryAnticipation || 0, 0, 1);
  const active = threat || ordinary > 0 || speed > 0.45 || (state.turnSpeed || 0) > 0.1;
  const previous = state.herdPose || {};
  const targetHeading = ordinary > 0 ? animal.ordinaryAttentionHeading : (threat || (animal.relaxation ?? 1) < 1) && Number.isFinite(animal.attentionHeading) ? animal.attentionHeading : animal.heading ?? heading;
  const delta = Math.atan2(Math.sin(targetHeading - heading), Math.cos(targetHeading - heading));
  const headYaw = clamp$5(delta, -0.38, alertPose.yawLimit) * (1 - (state.graze || 0));
  const alert = threat ? 1 : clamp$5(1 - (animal.relaxation ?? 1), 0, 1);
  const anticipation = threat && !previous.threat ? alertPose.anticipation : Math.max(0, (previous.anticipation || 0) - dt);
  const rest2 = active ? 0 : clamp$5(animal.relaxation ?? 1, 0, 1);
  state.herdPose = {
    threat,
    anticipation: ordinary > 0 ? ordinary * alertPose.anticipation : anticipation,
    headYaw: (previous.headYaw || 0) + (headYaw - (previous.headYaw || 0)) * (1 - Math.exp(-dt * alertPose.yawRate)),
    headLift: Math.max(alert * alertPose.headLift, ordinary * alertPose.headLift),
    weightShift: ordinary > 0 ? Math.sin(Math.PI * ordinary) * alertPose.shift : anticipation > 0 ? Math.sin(Math.PI * anticipation / alertPose.anticipation) * alertPose.shift : 0,
    ear: pulse(time, earFlick.period + phase * earFlick.jitter, earFlick.duration, phase) * earFlick.amplitude * rest2,
    tail: pulse(time, tailSwish.period + phase * tailSwish.jitter, tailSwish.duration, phase * tailSwish.phase) * Math.sin(time * tailSwish.frequency + phase * tailSwish.phaseFrequency) * (animal.type === "cow" ? tailSwish.cowAmplitude : tailSwish.sheepAmplitude) * rest2,
    blink: pulse(time, blink.period + phase * blink.jitter, blink.duration, phase * blink.phase) * blink.amplitude * rest2,
    chew: (state.graze || 0) * pulse(time, chew.period + phase * chew.jitter, chew.duration, phase * chew.phase) * Math.sin(time * chew.frequency + phase * chew.phaseFrequency) * chew.amplitude * rest2
  };
}
const { graze } = actorMotion.livestock.clips;
const roadQueries = /* @__PURE__ */ new WeakMap(), CELL = 8;
function nearbyRoadSegments(level2, point) {
  const roads = level2.roads || [];
  let cached = roadQueries.get(level2);
  if (!cached || cached.roads !== roads) {
    const cells = /* @__PURE__ */ new Map();
    for (const road2 of roads)
      for (let i = 1; i < road2.points.length; i++) {
        const a = road2.points[i - 1], b = road2.points[i], radius = road2.width / 2 + 0.5;
        for (let x = Math.floor((Math.min(a.x, b.x) - radius) / CELL); x <= Math.floor((Math.max(a.x, b.x) + radius) / CELL); x++)
          for (let z = Math.floor((Math.min(a.z, b.z) - radius) / CELL); z <= Math.floor((Math.max(a.z, b.z) + radius) / CELL); z++) {
            const key = `${x},${z}`, entries = cells.get(key) || [];
            entries.push({ a, b, radius });
            cells.set(key, entries);
          }
      }
    cached = { roads, cells };
    roadQueries.set(level2, cached);
  }
  return cached.cells.get(`${Math.floor(point.x / CELL)},${Math.floor(point.z / CELL)}`) || [];
}
function canGrazeAt(level2, point) {
  if (level2.target?.type === "barn" && containsTarget(level2.target, point)) return false;
  for (const river2 of level2.rivers || [])
    for (const bridge2 of river2.bridges || []) {
      const dx = point.x - bridge2.x, dz = point.z - bridge2.z;
      const s = Math.sin(bridge2.heading), c = Math.cos(bridge2.heading);
      if (Math.abs(dx * s + dz * c) <= bridge2.length / 2 + 0.2 && Math.abs(dx * c - dz * s) <= bridge2.width / 2 + 0.2)
        return false;
    }
  for (const { a, b, radius } of nearbyRoadSegments(level2, point)) {
    if (segmentDistance$3(point, a, b) <= radius) return false;
  }
  return canOccupy(level2, point.x, point.z, 0);
}
function grazingFootprint(animal, heading = animal.heading ?? Math.PI / 2) {
  const reach = (animal.type === "cow" ? 1.05 : 0.65) * animalScale(animal);
  const mouth = { x: animal.x + Math.sin(heading) * reach, z: animal.z + Math.cos(heading) * reach };
  const s = Math.sin(heading), c = Math.cos(heading), scale = animalScale(animal);
  const cow2 = animal.type === "cow", side = (cow2 ? 0.45 : 0.3) * scale;
  const front = (cow2 ? 0.56 : 0.36) * scale, back = (cow2 ? -0.59 : -0.36) * scale;
  const feet = [-side, side].flatMap(
    (x) => [back, front].map((z) => ({
      x: animal.x + c * x + s * z,
      z: animal.z - s * x + c * z
    }))
  );
  return [animal, mouth, ...feet];
}
function updateGrazing(pose, animal, level2, dt) {
  if (!(dt > 0) || !Number.isFinite(dt)) return;
  const state = pose.userData;
  updateHerdPose(state, animal, dt, pose.rotation.y);
  const quiet = Math.hypot(animal.vx, animal.vz) < 0.45 && (animal.alert || 0) < 0.03 && (state.turnSpeed || 0) < 0.05 && !animal.wander && !animal.bridgeCrossing && !animal.ordinaryAnticipation;
  const anchor = state.grazeAnchor;
  const local = anchor && Math.hypot(animal.x - anchor.x, animal.z - anchor.z) <= 0.75;
  if (!quiet || !local) {
    state.grazeAnchor = { x: animal.x, z: animal.z };
    state.grazeWait = 0;
  }
  if (!quiet && !(state.graze > 0)) {
    state.grazeWait = 0;
    state.graze = 0;
    state.grazeTime = (state.grazeTime || 0) + dt;
    return;
  }
  const edible = grazingFootprint(animal, pose.rotation.y).every((point) => canGrazeAt(level2, point));
  state.grazeWait = edible && quiet ? (state.grazeWait || 0) + dt : 0;
  const settleTime = 7 + ((animal.temperament?.confidence ?? 1) - 1) * 4;
  const target2 = state.grazeWait + 1e-9 >= settleTime && (animal.relaxation ?? 1) > 0.85 && Math.hypot(animal.vx, animal.vz) < 0.1 ? 1 : 0;
  state.graze = edible ? (state.graze || 0) + Math.max(-dt * graze.recoverRate, Math.min(dt * graze.riseRate, target2 - (state.graze || 0))) : 0;
  state.grazeTime = (state.grazeTime || 0) + dt;
}
function grazingAngle(state, index) {
  return (state.graze || 0) * (graze.pitch + Math.sin((state.grazeTime || 0) * graze.wobbleFrequency + index * graze.wobblePerAnimal) * graze.wobbleAmplitude);
}
const radiusOf = (a) => animalRadius(a);
const COMMIT_DEPTH = 3;
const axes$1 = (b) => ({ x: Math.sin(b.heading), z: Math.cos(b.heading) });
const along = (p, b, f) => (p.x - b.x) * f.x + (p.z - b.z) * f.z;
function bridgeCrossing(level2, animal, old) {
  let crossing = animal.bridgeCrossing;
  const radius = radiusOf(animal);
  if (crossing) {
    const f2 = axes$1(crossing.bridge), progress = along(old, crossing.bridge, f2) * crossing.sign;
    if (progress > crossing.bridge.length / 2 + radius + 0.7 && canOccupy(level2, old.x, old.z, radius)) {
      animal.lastBridge = { bridge: crossing.bridge, sign: crossing.sign };
      delete animal.bridgeCrossing;
      return { finished: true };
    }
  } else {
    search: for (const river2 of level2.rivers || [])
      for (const b2 of river2.bridges) {
        const f2 = axes$1(b2), u = along(old, b2, f2), v2 = (old.x - b2.x) * f2.z - (old.z - b2.z) * f2.x;
        const motion2 = (old.vx || 0) * f2.x + (old.vz || 0) * f2.z;
        const back = animal.lastBridge?.bridge === b2 && Math.sign(motion2) !== animal.lastBridge.sign;
        const onDeck = Math.abs(u) <= b2.length / 2 + 0.15, approaching = !onDeck && !back && old.pushed && Math.abs(u) <= b2.length / 2 + COMMIT_DEPTH && motion2 * u < 0;
        if (!onDeck && !approaching || Math.abs(v2) > b2.width / 2 - radius - (approaching ? 0.1 : 0) || !canOccupy(level2, old.x, old.z, radius))
          continue;
        if (Math.abs(motion2) < 0.12) continue;
        crossing = animal.bridgeCrossing = {
          bridge: b2,
          sign: Math.sign(motion2),
          lane: Math.max(-b2.width / 2 + radius + 0.35, Math.min(b2.width / 2 - radius - 0.35, v2))
        };
        break search;
      }
  }
  if (!crossing) return null;
  const b = crossing.bridge, f = axes$1(b);
  let exit;
  for (const margin of [radius + 1.2, radius + 2, radius + 3.2, radius + 5]) {
    const u = crossing.sign * (b.length / 2 + margin), p = { x: b.x + f.x * u + f.z * crossing.lane, z: b.z + f.z * u - f.x * crossing.lane };
    if (canOccupy(level2, p.x, p.z, radius)) {
      exit = p;
      break;
    }
  }
  if (!exit) return null;
  const waypoint = navigationTarget(level2, old, exit, radius), dx = waypoint.x - old.x, dz = waypoint.z - old.z, d = Math.hypot(dx, dz);
  if (d < 0.02 || !hasClearGroundPath(level2, old, waypoint, radius)) return { x: 0, z: 0, forward: f };
  return { x: dx / d, z: dz / d, forward: f };
}
const APPROACH_DEPTH = 8;
const YIELD_LIMIT = 3, ESCAPE_TIME = 2;
const QUEUE_WIDTH = 9;
const axes = (heading) => ({ x: Math.sin(heading), z: Math.cos(heading) });
const openingCache = /* @__PURE__ */ new WeakMap();
function openings(level2) {
  const key = `${level2.geometryRevision || 0}:${(level2.gates || []).map((g) => g.open ? 1 : 0).join("")}`, cached = openingCache.get(level2);
  if (cached?.key === key) return cached.list;
  const list = buildOpenings(level2);
  openingCache.set(level2, { key, list });
  return list;
}
function buildOpenings(level2) {
  const bridges = (level2.rivers || []).flatMap((r) => r.bridges).map((b) => ({ bridge: b, x: b.x, z: b.z, heading: b.heading, width: b.width, half: b.length / 2 }));
  const gates = (level2.gates || []).filter((g) => !g.operable || g.open).map((g) => ({ x: g.x, z: g.z, heading: g.heading, width: g.width, half: 0 }));
  const shape = level2.target && targetFootprint(level2.target);
  const entrance = shape ? [
    {
      x: shape.entrance.x,
      z: shape.entrance.z,
      heading: level2.target.heading,
      width: shape.openingWidth,
      half: 0,
      inwardOnly: true
    }
  ] : [];
  return [...bridges, ...gates, ...entrance].filter((o) => o.width < QUEUE_WIDTH);
}
function chokeApproach(level2, body2, radius = animalRadius(body2)) {
  let best = null;
  for (const o of openings(level2)) {
    const f = axes(o.heading), u = (body2.x - o.x) * f.x + (body2.z - o.z) * f.z, v2 = (body2.x - o.x) * f.z - (body2.z - o.z) * f.x;
    const outside = Math.abs(u) - o.half;
    if (outside < -0.01 && Math.abs(v2) <= o.width / 2 || outside < -1.5 || outside > APPROACH_DEPTH || Math.abs(v2) > o.width / 2 + 3 || o.inwardOnly && u > 0)
      continue;
    if (best && outside >= best.outside) continue;
    const side = Math.sign(u) || 1, limit = Math.max(0, o.width / 2 - radius - 0.35), lane = Math.max(-limit, Math.min(limit, v2));
    const inward = { x: -f.x * side, z: -f.z * side };
    best = {
      opening: o,
      outside,
      inward,
      side,
      lateral: v2,
      lane,
      mouth: { x: o.x + f.x * side * o.half + f.z * lane, z: o.z + f.z * side * o.half - f.x * lane }
    };
  }
  return best;
}
function yieldAtOpening(level2, animal, old, snapshot, desired, intent, separation) {
  const radius = animalRadius(animal), approach = chokeApproach(level2, old, radius);
  if (!approach || intent.x * approach.inward.x + intent.z * approach.inward.z <= 0.05) {
    delete animal.chokeYield;
    return desired;
  }
  const last2 = animal.lastBridge;
  if (last2 && last2.bridge === approach.opening.bridge && -approach.side !== last2.sign) {
    delete animal.chokeYield;
    return desired;
  }
  const dir = approach.inward;
  let { x, z } = desired;
  const sepBack = separation.x * dir.x + separation.z * dir.z;
  if (sepBack < 0) {
    x -= dir.x * sepBack;
    z -= dir.z * sepBack;
  }
  const along2 = x * dir.x + z * dir.z;
  if (along2 < 0 && Math.abs(approach.lane - approach.lateral) < 0.3) {
    x -= dir.x * along2;
    z -= dir.z * along2;
  }
  const f = axes(approach.opening.heading), offLane = approach.lane - approach.lateral;
  if (Math.abs(offLane) > 0.3 && approach.outside < radius + 1.5) {
    const wedged = Math.abs(approach.lateral) > approach.opening.width / 2 - radius - 0.05 && approach.outside < radius + 0.45;
    const ahead = wedged ? -0.5 : Math.min(x * dir.x + z * dir.z, 0.3), slide = Math.max(-1.5, Math.min(1.5, offLane * 1.5));
    x = dir.x * ahead + f.z * slide;
    z = dir.z * ahead - f.x * slide;
  } else {
    const drift = Math.max(-1, Math.min(1, offLane * 0.8));
    x += f.z * drift;
    z -= f.x * drift;
  }
  if (animal.chokeYield?.escapeUntil <= level2.time) delete animal.chokeYield;
  const escaping = animal.chokeYield?.escapeUntil > level2.time;
  if (!escaping) {
    let ahead = null;
    for (const other of snapshot) {
      if (other.id === animal.id) continue;
      const dx = other.x - old.x, dz = other.z - old.z, front = dx * dir.x + dz * dir.z, side = Math.abs(dx * dir.z - dz * dir.x);
      const room = radius + animalRadius(other) + 0.25;
      if (front > 0 && front < room + 0.3 && side < room && (!ahead || front < ahead.front))
        ahead = { other, front, room };
    }
    const forward = x * dir.x + z * dir.z;
    if (ahead) {
      const yieldState = animal.chokeYield ||= { since: level2.time };
      if (level2.time - yieldState.since > YIELD_LIMIT)
        animal.chokeYield = { since: level2.time, escapeUntil: level2.time + ESCAPE_TIME };
      else {
        const pace2 = Math.max(0, (ahead.other.vx || 0) * dir.x + (ahead.other.vz || 0) * dir.z) + Math.max(0, ahead.front - ahead.room) * 1.5;
        if (forward > pace2) {
          x -= dir.x * (forward - pace2);
          z -= dir.z * (forward - pace2);
        }
      }
    } else delete animal.chokeYield;
  }
  return { x, z };
}
const GAMEPLAY$1 = resolveConfig(settings$8, "gameplay", CONFIG_CONTRACTS.gameplay);
function unitHash(value) {
  let x = value >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 2146121005);
  x ^= x >>> 15;
  x = Math.imul(x, 2221713035);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
function roll$1(seed, animalId, opportunity, salt = 0) {
  return unitHash((seed ^ Math.imul(animalId + 1, 2654435761) ^ Math.imul(opportunity + 1, 2246822507) ^ salt) >>> 0);
}
for (const key of ["checkRange", "boltDurationEarly", "boltDurationMiddle", "boltDurationLate", "ordinaryDistance"]) {
  const [minimum, maximum] = GAMEPLAY$1.wander[key];
  if (minimum > maximum) throw new RangeError(`gameplay.wander.${key}: minimum exceeds maximum`);
}
if (GAMEPLAY$1.wander.middleLevel > GAMEPLAY$1.wander.lateLevel)
  throw new RangeError("gameplay.wander: campaign boundaries are out of order");
const WANDER_CHECK_RANGE = GAMEPLAY$1.wander.checkRange;
const wanderCohortSize = (count) => Math.floor(Math.max(0, count) * GAMEPLAY$1.wander.cohortFraction);
function wanderTuning(index) {
  const number = index + 1;
  return {
    wanderChance: number > GAMEPLAY$1.wander.lateLevel ? GAMEPLAY$1.wander.wanderChance[2] : number > GAMEPLAY$1.wander.middleLevel ? GAMEPLAY$1.wander.wanderChance[1] : GAMEPLAY$1.wander.wanderChance[0],
    boltChance: number > GAMEPLAY$1.wander.middleLevel ? GAMEPLAY$1.wander.boltChance[1] : GAMEPLAY$1.wander.boltChance[0],
    duration: number >= GAMEPLAY$1.wander.lateLevel ? GAMEPLAY$1.wander.boltDurationLate : number >= GAMEPLAY$1.wander.middleLevel ? GAMEPLAY$1.wander.boltDurationMiddle : GAMEPLAY$1.wander.boltDurationEarly
  };
}
function prepareWanderCohort(level2) {
  const active = level2.animals.filter((a) => !a.saved), signature = active.map((a) => a.id).join(",");
  if (level2.wanderCohort && level2.wanderCohortSignature === signature) return level2.wanderCohort;
  const ids = new Set(
    active.map((a) => ({ id: a.id, rank: roll$1(level2.seed ^ Math.imul(level2.index + 1, 7919), a.id, 0, 5370206) })).sort((a, b) => a.rank - b.rank || a.id - b.id).slice(0, wanderCohortSize(active.length)).map((a) => a.id)
  );
  level2.wanderCohort = ids;
  level2.wanderCohortSignature = signature;
  return level2.wanderCohort;
}
function evaluateWanderOpportunity(level2, animal, opportunity, flockCenter, activelyHerded = false) {
  if (level2.index < GAMEPLAY$1.wander.unlockIndex || animal.saved || activelyHerded || animal.wander || animal.wanderHome)
    return null;
  const tuning2 = wanderTuning(level2.index);
  if (!prepareWanderCohort(level2).has(animal.id) || roll$1(level2.seed, animal.id, opportunity, 96785) >= tuning2.wanderChance)
    return null;
  const dx = animal.x - flockCenter.x, dz = animal.z - flockCenter.z, length = Math.hypot(dx, dz);
  const direction = length > 0.01 ? { x: dx / length, z: dz / length } : { x: 0, z: 1 };
  const bolt = level2.index >= GAMEPLAY$1.wander.boltUnlockIndex && roll$1(level2.seed, animal.id, opportunity, 45079) < tuning2.boltChance;
  const duration = bolt ? tuning2.duration[0] + roll$1(level2.seed, animal.id, opportunity, 1004) * (tuning2.duration[1] - tuning2.duration[0]) : GAMEPLAY$1.wander.ordinarySeconds;
  const distance2 = bolt ? GAMEPLAY$1.simulation.boltSpeed * duration + 1 : GAMEPLAY$1.wander.ordinaryDistance[0] + roll$1(level2.seed, animal.id, opportunity, 4292) * (GAMEPLAY$1.wander.ordinaryDistance[1] - GAMEPLAY$1.wander.ordinaryDistance[0]);
  return {
    x: animal.x + direction.x * distance2,
    z: animal.z + direction.z * distance2,
    until: level2.time + duration,
    bolting: bolt
  };
}
function interval(level2, animal, opportunity) {
  return WANDER_CHECK_RANGE[0] + (WANDER_CHECK_RANGE[1] - WANDER_CHECK_RANGE[0]) * roll$1(level2.seed ^ Math.imul(level2.index + 1, 7919), animal.id, opportunity, 49420);
}
function nextWanderOpportunity(level2, animal, dt) {
  if (!(dt > 0) || level2.index < GAMEPLAY$1.wander.unlockIndex || animal.saved) return null;
  if (!Number.isFinite(animal.nextWanderCheck)) {
    animal.wanderOpportunity = 0;
    animal.nextWanderCheck = level2.time - dt + interval(level2, animal, 0);
  }
  if (level2.time + 1e-8 < animal.nextWanderCheck) return null;
  const opportunity = animal.wanderOpportunity++;
  animal.nextWanderCheck += interval(level2, animal, animal.wanderOpportunity);
  if (animal.nextWanderCheck <= level2.time)
    animal.nextWanderCheck = level2.time + interval(level2, animal, animal.wanderOpportunity);
  return opportunity;
}
const GAMEPLAY = resolveConfig(settings$8, "gameplay", CONFIG_CONTRACTS.gameplay);
const clamp$4 = (value, min, max) => Math.max(min, Math.min(max, value));
const distance$2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const normal = (x, z) => {
  const length = Math.hypot(x, z);
  return length > 1e-4 ? { x: x / length, z: z / length } : { x: 0, z: 0 };
};
const centerOf = (group) => group.reduce((sum, a) => ({ x: sum.x + a.x / group.length, z: sum.z + a.z / group.length }), { x: 0, z: 0 });
function restingTarget(level2, animal, position) {
  const state = animal.buddyRest;
  if (!state || state.home !== position) {
    animal.buddyRest = { home: position, cycle: 0, next: level2.time + 20 + animal.id * 7 % 17 };
  }
  const rest2 = animal.buddyRest;
  if (level2.time >= rest2.next) {
    rest2.cycle++;
    rest2.next = level2.time + 24 + (animal.id * 11 + rest2.cycle * 5) % 19;
    delete rest2.target;
  }
  if (!rest2.target) {
    const angle = animal.id * 2.399963 + rest2.cycle * 1.618;
    const reach = rest2.cycle === 0 ? 0.45 : 0.6;
    const candidate = { x: position.x + Math.sin(angle) * reach, z: position.z + Math.cos(angle) * reach };
    const browsable = canGrazeAt(level2, candidate) && canOccupy(level2, candidate.x, candidate.z, animalRadius(animal)) && hasClearGroundPath(level2, animal, candidate, animalRadius(animal));
    rest2.target = browsable ? candidate : { x: animal.x, z: animal.z };
    rest2.facing = browsable ? void 0 : angle;
  }
  return rest2.target;
}
function clearSignal(level2, a, b, radius = 0.15) {
  return hasClearGroundPath(level2, a, b, radius);
}
function movePlayer(level2, dog2, input2, dt, effects2) {
  const tuning2 = GAMEPLAY.simulation;
  const x = Number(input2.x) || 0;
  const z = Number(input2.z ?? input2.y) || 0;
  const length = Math.hypot(x, z);
  const magnitude = Number.isFinite(length) ? Math.min(1, length) : 0;
  let dx = 0, dz = 0;
  if (magnitude > 0) {
    const target2 = Math.atan2(x, z);
    const speed = Math.hypot(dog2.vx || 0, dog2.vz || 0);
    const running = Math.min(1, speed / Math.max(0.01, tuning2.dogSpeed));
    const rate = tuning2.dogPivotRate + (tuning2.dogRunTurnRate - tuning2.dogPivotRate) * running;
    dog2.heading = turnToward(dog2.heading ?? target2, target2, rate * (effects2.turnMultiplier ?? 1), dt);
    const requested = magnitude * (tuning2.dogSpeed + effects2.speedBoost);
    const aligned = Math.max(dog2.trainingEffects ? 0.2 : 0, Math.cos(target2 - dog2.heading));
    if (aligned === 1) {
      dx = x / length * requested * dt;
      dz = z / length * requested * dt;
    } else {
      const travel = Math.min(requested, Math.max(requested * aligned, speed - tuning2.dogTurnBraking * dt)) * dt;
      dx = Math.sin(dog2.heading) * travel;
      dz = Math.cos(dog2.heading) * travel;
    }
  }
  dog2.heading ??= 0;
  const oldX = dog2.x, oldZ = dog2.z;
  const collision = moveBody(level2, dog2, dx, dz, tuning2.dogRadius);
  dog2.vx = (dog2.x - oldX) / dt;
  dog2.vz = (dog2.z - oldZ) / dt;
  return collision;
}
function stepSimulation(level2, dog2, input2 = {}, dt = 1 / 60, upgrades2 = {}) {
  const trained = dog2.trainingEffects;
  const effects2 = trained ? { ...trained, speedBoost: trained.maxSpeed - GAMEPLAY.simulation.dogSpeed, cohesionBoost: 0, helper: true } : upgradeEffects(upgrades2, level2.index + 1);
  dt = clamp$4(Number(dt) || 0, 0, GAMEPLAY.simulation.maximumStepSeconds);
  if (level2.completed || dt <= 0) return deliveryResult(level2);
  const expired = advanceDeliveryCountdown(level2, dt);
  if (expired) return expired;
  level2.time = (level2.time || 0) + dt;
  const wanderCohort = prepareWanderCohort(level2);
  roamSavedAnimals(level2, dt, level2.time);
  const events = [];
  const wanderInput = idleDogInput(level2, dog2, input2, dt, GAMEPLAY.simulation, effects2);
  const dogCollision = movePlayer(level2, dog2, wanderInput || input2, dt, effects2);
  level2.dog = dog2;
  const released = input2.allowIdleWander && !input2.bark && !input2.x && !(input2.z ?? input2.y);
  const active = level2.animals.filter((a) => !a.saved);
  const companions2 = companionState(level2, active, effects2, dt);
  const support = companionAssist(level2, companions2, dog2, effects2);
  const buddy = updateBuddy(level2, active, effects2, dt, events);
  events.push(...updateGateContacts(level2, dog2));
  const attendanceRange = level2.target.radius + GAMEPLAY.simulation.admissionAttendance;
  const playerAtDestination = distance$2(dog2, level2.target) < attendanceRange;
  const restingDogs = [];
  if (released) {
    if (!playerAtDestination && !wanderInput && Math.hypot(dog2.vx, dog2.vz) < 0.1) restingDogs.push(dog2);
    for (const helper of level2.helpers) {
      if (helper.type === "helper" && helper.mode === "standby" && distance$2(helper, level2.target) >= attendanceRange && Math.hypot(helper.vx || 0, helper.vz || 0) < 0.1)
        restingDogs.push(helper);
    }
  }
  const radius = GAMEPLAY.simulation.signalRadius + effects2.signalBoost + (input2.bark ? GAMEPLAY.simulation.barkRadiusBoost : 0);
  const snapshot = active.map((a) => ({ ...a }));
  const visibility = level2.flockVisibility ||= /* @__PURE__ */ new Map();
  const cells = new Map(snapshot.map((a) => [a.id, `${Math.floor(a.x * 5)},${Math.floor(a.z * 5)}`]));
  const visibleNeighbor = (a, b) => {
    const low = a.id < b.id ? a : b, high = a.id < b.id ? b : a;
    const key = `${low.id}:${high.id}`, position = `${cells.get(low.id)}:${cells.get(high.id)}`;
    const cached = visibility.get(key);
    if (cached?.position === position) return cached.clear;
    const clear = hasClearGroundPath(level2, a, b, 0.15);
    visibility.set(key, { position, clear });
    return clear;
  };
  const playerSignals = new Map(
    snapshot.map((animal) => {
      const d = distance$2(animal, dog2), active2 = !released && d < radius && hasClearPlayerSignal(level2, animal, dog2);
      const urgency = active2 ? Math.pow(1 - d / radius, GAMEPLAY.simulation.pressureExponent) * (input2.bark ? effects2.barkMultiplier : 1) : 0;
      const flee = d > 0.01 ? normal(animal.x - dog2.x, animal.z - dog2.z) : normal(Math.sin(dog2.heading || 0), Math.cos(dog2.heading || 0));
      return [
        animal.id,
        {
          active: active2,
          urgency,
          x: flee.x * urgency * GAMEPLAY.simulation.signalStrength,
          z: flee.z * urgency * GAMEPLAY.simulation.signalStrength
        }
      ];
    })
  );
  const flockMembership = /* @__PURE__ */ new Map(), flockMotion = /* @__PURE__ */ new Map();
  const previousTravel = level2.flockTravel || [], nextTravel = [];
  flockGroups(level2, snapshot, visibleNeighbor).forEach((group, index) => {
    const ordinary = group.filter((a) => !a.wander && !a.wanderHome);
    const members = ordinary.length ? ordinary : group, center2 = centerOf(members);
    let vx = 0, vz = 0, px = 0, pz = 0;
    for (const animal of members) {
      vx += (animal.vx || 0) / members.length;
      vz += (animal.vz || 0) / members.length;
      const pip = playerSignals.get(animal.id), help = buddy.forces.get(animal.id);
      px += (pip.x + (help?.x || 0)) / members.length;
      pz += (pip.z + (help?.z || 0)) / members.length;
    }
    const ids = group.map((a) => a.id), idSet = new Set(ids);
    const prior = previousTravel.map((v2) => ({ v: v2, count: v2.ids.filter((id) => idSet.has(id)).length })).sort((a, b) => b.count - a.count)[0];
    const speed = Math.hypot(vx, vz), pressureSpeed = Math.hypot(px, pz);
    const forward = speed > 0.28 ? normal(vx, vz) : pressureSpeed > 0.03 ? normal(px, pz) : prior?.count ? prior.v.forward : null;
    const drive = forward ? Math.max(
      speed > 0.28 ? vx * forward.x + vz * forward.z : 0,
      pressureSpeed > 0.03 ? (px * forward.x + pz * forward.z) * 0.65 : 0,
      0
    ) : 0;
    const motion2 = { center: center2, forward, drive, pressure: pressureSpeed };
    nextTravel.push({ ids, forward });
    flockMotion.set(index, motion2);
    for (const animal of group) flockMembership.set(animal.id, index);
  });
  level2.flockTravel = nextTravel;
  const browseGround = { ...level2, obstacles: [] };
  for (let i = 0; i < active.length; i++) {
    const animal = active[i], old = snapshot[i];
    const physicalRadius = animalRadius(animal), traits = temperament(level2, animal);
    const bridgeIntent = bridgeCrossing(level2, animal, old);
    const crossing = bridgeIntent?.finished ? null : bridgeIntent;
    if (bridgeIntent?.finished && companions2.hold && companions2.memberIds.has(animal.id)) {
      companions2.state.positions[animal.id] = { x: old.x, z: old.z };
    }
    let sx = 0, sz = 0, cx = 0, cz = 0, avx = 0, avz = 0, neighbors = 0, socialWeight = 0, preferred = 0, pressure = 0;
    for (const other of snapshot) {
      if (other.id === animal.id) continue;
      const dx = old.x - other.x, dz = old.z - other.z, d = Math.hypot(dx, dz);
      const separation = Math.max(animal.type === "cow" ? 2.15 : 2, physicalRadius + animalRadius(other) + 0.35);
      if (d < separation && d > 0.01) {
        const force = (separation - d) / d;
        sx += dx * force;
        sz += dz * force;
      }
      if (d < GAMEPLAY.simulation.neighborRadius && flockMembership.get(old.id) === flockMembership.get(other.id) && visibleNeighbor(old, other)) {
        const weight = d < 6 && preferred < 2 && familiarNeighbor(level2, animal, other) ? (preferred++, 1.12) : 1;
        cx += other.x * weight;
        cz += other.z * weight;
        socialWeight += weight;
        avx += other.vx;
        avz += other.vz;
        neighbors++;
      }
    }
    let desiredX = sx * 2.5, desiredZ = sz * 2.5;
    const playerSignal = playerSignals.get(animal.id);
    const dogActivelyHerding = playerSignal.active;
    const buddyActivelyHerding = buddy.memberIds.has(animal.id);
    const helperActivelyHerding = !companions2.hold && companions2.memberIds.has(animal.id) || buddyActivelyHerding;
    if (dogActivelyHerding || helperActivelyHerding || crossing) {
      delete animal.wander;
      delete animal.wanderHome;
    }
    if (dogActivelyHerding) {
      desiredX += playerSignal.x * traits.confidence;
      desiredZ += playerSignal.z * traits.confidence;
      pressure = playerSignal.urgency;
      animal.lastPlayerPressure = level2.time;
    }
    if (buddyActivelyHerding) {
      const force = buddy.forces.get(animal.id);
      desiredX += force.x;
      desiredZ += force.z;
      pressure = Math.max(pressure, 0.45);
    }
    const buddyPosition = buddy.holds?.get(animal.id);
    const attendingHerd = buddy.herds?.get(animal.id) ?? level2.buddyHerd;
    if (bridgeIntent?.finished && attendingHerd?.containment?.positions[animal.id]) {
      Object.assign(attendingHerd.containment.positions[animal.id], { x: old.x, z: old.z });
      attendingHerd.containment.anchor = { x: old.x, z: old.z };
    }
    const holding = !crossing && !dogActivelyHerding && pressure < 0.03 && (Boolean(buddyPosition) || companions2.hold && companions2.memberIds.has(animal.id));
    let socialDog;
    if (!crossing && !holding && !helperActivelyHerding) {
      let nearest = GAMEPLAY.simulation.dogSocialRadius;
      for (const restingDog of restingDogs) {
        const d = distance$2(old, restingDog);
        if (d < nearest && hasClearGroundPath(level2, old, restingDog, physicalRadius)) {
          socialDog = restingDog;
          nearest = d;
        }
      }
    }
    if (socialDog) {
      delete animal.wander;
      delete animal.wanderHome;
    }
    const settle = () => {
      animal.wanderHome = { x: old.x, z: old.z };
      delete animal.wander;
    };
    if (animal.wander && (level2.time >= animal.wander.until || !wanderCohort.has(animal.id))) settle();
    const opportunity = nextWanderOpportunity(level2, animal, dt);
    if (opportunity !== null && !socialDog && pressure < 0.03) {
      const center2 = companions2.centroid || centerOf(snapshot);
      const candidate = evaluateWanderOpportunity(
        level2,
        animal,
        opportunity,
        center2,
        dogActivelyHerding || helperActivelyHerding || holding || Boolean(crossing)
      );
      if (candidate) {
        if (!candidate.bolting) {
          candidate.departAt = level2.time + 0.35;
          candidate.until += 0.35;
        }
        animal.wander = candidate;
      }
    }
    let wander2 = animal.wander;
    if (holding) {
      const position = buddyPosition || companions2.state.positions[animal.id];
      if (buddyPosition) {
        const target2 = restingTarget(level2, animal, position);
        const dx = target2.x - old.x, dz = target2.z - old.z, d = Math.hypot(dx, dz);
        desiredX = (d > 0.055 ? dx * 0.9 : 0) + sx * 0.35;
        desiredZ = (d > 0.055 ? dz * 0.9 : 0) + sz * 0.35;
        const speed = Math.hypot(desiredX, desiredZ);
        if (speed > 0.38) {
          desiredX *= 0.38 / speed;
          desiredZ *= 0.38 / speed;
        }
      } else {
        delete animal.buddyRest;
        desiredX = clamp$4((position.x - old.x) * 2.6 + sx * 0.35, -1.1, 1.1);
        desiredZ = clamp$4((position.z - old.z) * 2.6 + sz * 0.35, -1.1, 1.1);
      }
    } else {
      delete animal.buddyRest;
      if (neighbors && !wander2 && !animal.wanderHome && !(buddyActivelyHerding && attendingHerd?.retrieveId === animal.id)) {
        const dx = cx / socialWeight - old.x, dz = cz / socialWeight - old.z, d = Math.hypot(dx, dz);
        const motion2 = flockMotion.get(flockMembership.get(animal.id)), forward = motion2.forward;
        const leading = forward && (old.x - motion2.center.x) * forward.x + (old.z - motion2.center.z) * forward.z > 0.6;
        if (d > GAMEPLAY.simulation.cohesionDistance) {
          const toward = normal(dx, dz), cohesion = Math.min(2.6, (d - GAMEPLAY.simulation.cohesionDistance) * 0.36) * GAMEPLAY.simulation.cohesionStrength * (1 + effects2.cohesionBoost) * traits.follow * (animal.type === "cow" ? 0.96 : 1);
          let pullX = toward.x * cohesion, pullZ = toward.z * cohesion;
          const backward = leading ? Math.min(0, pullX * forward.x + pullZ * forward.z) : 0;
          if (backward) {
            pullX -= forward.x * backward;
            pullZ -= forward.z * backward;
          }
          desiredX += pullX;
          desiredZ += pullZ;
        }
        desiredX += avx / neighbors * GAMEPLAY.simulation.alignmentStrength;
        desiredZ += avz / neighbors * GAMEPLAY.simulation.alignmentStrength;
        if (leading && motion2.drive > 0.03 && !dogActivelyHerding && !buddyActivelyHerding) {
          const carry = Math.max(0, motion2.drive - desiredX * forward.x - desiredZ * forward.z);
          desiredX += forward.x * carry;
          desiredZ += forward.z * carry;
          if (motion2.pressure > 0.03)
            pressure = Math.max(pressure, Math.min(0.35, motion2.pressure / GAMEPLAY.simulation.signalStrength));
        }
      }
      const assist = support.get(animal.id);
      if (assist && canOccupy(level2, old.x + assist.x * 0.7, old.z + assist.z * 0.7, physicalRadius) && clearSignal(level2, old, { x: old.x + assist.x, z: old.z + assist.z }, physicalRadius)) {
        desiredX += assist.x;
        desiredZ += assist.z;
      }
      if (pressure < 0.03) {
        desiredX += Math.sin(level2.time * 0.6 + animal.id * 2.1) * 0.12;
        desiredZ += Math.cos(level2.time * 0.5 + animal.id * 1.7) * 0.12;
      }
      if (wander2 && !(wander2.departAt > level2.time + 1e-9)) {
        const dx = wander2.x - old.x, dz = wander2.z - old.z, d = Math.hypot(dx, dz);
        if (d > 0.35) {
          desiredX += dx / d * (wander2.bolting ? 5.8 : 2.1);
          desiredZ += dz / d * (wander2.bolting ? 5.8 : 2.1);
        } else {
          settle();
          wander2 = null;
        }
      }
      if (animal.wanderHome && !dogActivelyHerding && !helperActivelyHerding) {
        const home2 = animal.wanderHome, phase = animal.id * 2.39996;
        desiredX = (home2.x + Math.sin(level2.time * 0.24 + phase) * 1.4 - old.x) * 0.35 + sx * 0.2;
        desiredZ = (home2.z + Math.cos(level2.time * 0.19 + phase) * 1.4 - old.z) * 0.35 + sz * 0.2;
      }
    }
    const watchingBuddy = level2.helpers.some(
      (h) => h.type === "helper" && h.mode !== "standby" && h.clusterIds?.includes(animal.id) && distance$2(h, animal) < 12 && hasClearGroundPath(browseGround, h, animal, 0.15)
    );
    const browse = unattendedBrowse(
      level2,
      animal,
      dogActivelyHerding || helperActivelyHerding || watchingBuddy || Boolean(socialDog) || holding || Boolean(crossing) || Boolean(wander2) || Boolean(animal.wanderHome) || pressure > 0.03,
      dt
    );
    if (browse) {
      desiredX = browse.x + sx * 0.3;
      desiredZ = browse.z + sz * 0.3;
    }
    let socialApproach;
    if (socialDog) {
      const dx = socialDog.x - old.x, dz = socialDog.z - old.z, gap = Math.hypot(dx, dz);
      const angle = animal.id * 2.39996;
      const toward = gap > 0.01 ? normal(dx, dz) : { x: Math.sin(angle), z: Math.cos(angle) };
      const { buddyBodyScale, dogRadius, dogSocialRadius } = GAMEPLAY.simulation;
      const dogScale = socialDog.model ? socialDog.model === "buddy" ? buddyBodyScale : 1 : socialDog === dog2 ? 1 : buddyBodyScale;
      const boundary = Math.min(4 + physicalRadius, dogSocialRadius * 0.8);
      const band = animal.id + (level2.seed ?? 0) & 3;
      const fraction = (1 + Math.min(band, 2)) / 3;
      const space = Math.max(boundary * fraction * dogScale, dogRadius * dogScale + physicalRadius);
      const pace2 = clamp$4((gap - space) * 0.65, -0.85, 0.65);
      socialApproach = { toward, remaining: Math.max(0, gap - space) };
      desiredX = toward.x * pace2 + sx * 0.65;
      desiredZ = toward.z * pace2 + sz * 0.65;
      if (gap <= space) {
        const inward = Math.max(0, desiredX * toward.x + desiredZ * toward.z - pace2);
        desiredX -= toward.x * inward;
        desiredZ -= toward.z * inward;
      }
      pressure = 0;
    }
    const preparation = browse?.preparing ? browse : wander2 && !wander2.bolting && wander2.departAt > level2.time + 1e-9 ? {
      heading: Math.atan2(wander2.x - old.x, wander2.z - old.z),
      anticipation: clamp$4(1 - (wander2.departAt - level2.time) / 0.35, 0.01, 1)
    } : null;
    if (preparation) {
      desiredX = sx * 0.3;
      desiredZ = sz * 0.3;
      animal.ordinaryAnticipation = preparation.anticipation;
      animal.ordinaryAttentionHeading = preparation.heading;
    } else {
      delete animal.ordinaryAnticipation;
      delete animal.ordinaryAttentionHeading;
    }
    updateRelaxation(
      level2,
      animal,
      pressure,
      dt,
      dogActivelyHerding ? Math.atan2(dog2.x - animal.x, dog2.z - animal.z) : animal.heading
    );
    if (pressure > 0.03 && !crossing && !holding && !animal.wanderHome && !wander2?.bolting) {
      const help = buddyActivelyHerding ? buddy.forces.get(animal.id) : null;
      const intent = {
        x: (dogActivelyHerding ? playerSignal.x : 0) + (help?.x || 0),
        z: (dogActivelyHerding ? playerSignal.z : 0) + (help?.z || 0)
      };
      ({ x: desiredX, z: desiredZ } = yieldAtOpening(
        level2,
        animal,
        old,
        snapshot,
        { x: desiredX, z: desiredZ },
        intent,
        { x: sx * 2.5, z: sz * 2.5 }
      ));
    } else delete animal.chokeYield;
    if (crossing) {
      const lateral = clamp$4(sx * crossing.forward.z - sz * crossing.forward.x, -0.7, 0.7);
      const speed = animal.type === "cow" ? 2.7 : 3.2;
      desiredX = crossing.x * speed + crossing.forward.z * lateral * 0.5;
      desiredZ = crossing.z * speed - crossing.forward.x * lateral * 0.5;
      pressure = Math.max(pressure, 0.4);
    }
    if (pressure > 0.03 && !crossing) {
      const steer = openingSteer(level2, animal, desiredX, desiredZ, physicalRadius);
      desiredX += steer.x;
      desiredZ += steer.z;
    }
    const maxSpeed = animal.wanderHome && !holding ? GAMEPLAY.simulation.homeSpeed : wander2?.bolting ? GAMEPLAY.simulation.boltSpeed : animal.type === "cow" ? GAMEPLAY.simulation.cowSpeed : GAMEPLAY.simulation.sheepSpeed, desiredSpeed = Math.hypot(desiredX, desiredZ);
    if (desiredSpeed > maxSpeed) {
      desiredX *= maxSpeed / desiredSpeed;
      desiredZ *= maxSpeed / desiredSpeed;
    }
    const smoothing = 1 - Math.exp(
      -dt * (holding ? GAMEPLAY.simulation.holdResponse : animal.type === "cow" ? GAMEPLAY.simulation.cowResponse : GAMEPLAY.simulation.sheepResponse)
    );
    animal.vx += (desiredX - animal.vx) * smoothing;
    animal.vz += (desiredZ - animal.vz) * smoothing;
    if (socialApproach) {
      const { toward, remaining } = socialApproach;
      const inwardSpeed = animal.vx * toward.x + animal.vz * toward.z;
      const excess = Math.max(0, inwardSpeed - remaining / dt);
      animal.vx -= toward.x * excess;
      animal.vz -= toward.z * excess;
    }
    const home = !holding && animal.wanderHome;
    const outsideHome = home && Math.hypot(animal.x + animal.vx * dt - home.x, animal.z + animal.vz * dt - home.z) > 3;
    const collision = moveBody(
      level2,
      animal,
      outsideHome ? 0 : animal.vx * dt,
      outsideHome ? 0 : animal.vz * dt,
      physicalRadius
    );
    if ((collision.blockedX || collision.blockedZ) && pressure > 0.03) {
      const forward = normal(animal.vx, animal.vz), travel = Math.min(0.24, Math.hypot(animal.vx, animal.vz) * dt);
      for (const angle of [Math.PI / 6, -Math.PI / 6, Math.PI / 3, -Math.PI / 3, Math.PI / 2, -Math.PI / 2]) {
        const dx = (forward.x * Math.cos(angle) - forward.z * Math.sin(angle)) * travel;
        const dz = (forward.x * Math.sin(angle) + forward.z * Math.cos(angle)) * travel;
        if (canOccupy(level2, animal.x + dx, animal.z + dz, physicalRadius)) {
          moveBody(level2, animal, dx, dz, physicalRadius);
          break;
        }
      }
    }
    if (collision.blockedX) animal.vx *= 0.45;
    if (collision.blockedZ) animal.vz *= 0.45;
    if (preparation) animal.heading = preparation.heading;
    else if (Math.hypot(animal.vx, animal.vz) > 0.1) animal.heading = Math.atan2(animal.vx, animal.vz);
    else if (holding && animal.buddyRest?.facing !== void 0) {
      const heading = animal.heading || 0, target2 = animal.buddyRest.facing;
      const delta = Math.atan2(Math.sin(target2 - heading), Math.cos(target2 - heading));
      const rate = animal.type === "cow" ? Math.PI / 1.5 : Math.PI;
      animal.heading = heading + clamp$4(delta, -rate * dt, rate * dt);
    } else animal.heading ||= 0;
    animal.alert = pressure;
    animal.pushed = dogActivelyHerding || buddyActivelyHerding;
    if (dt > 0 && playerAtDestination && !holding && containsTarget(level2.target, animal, physicalRadius) && clearSignal(level2, dog2, animal)) {
      animal.saved = true;
      animal.vx = 0;
      animal.vz = 0;
      delete animal.wander;
      delete animal.wanderHome;
      delete animal.nextWanderCheck;
      delete animal.wanderOpportunity;
      delete animal.buddyNavigation;
      delete animal.bridgeCrossing;
      delete animal.chokeYield;
      delete animal.lastBridge;
      delete animal.pushed;
      events.push({ type: "animalSaved", id: animal.id, animalType: animal.type });
    }
  }
  const remainingCohort = prepareWanderCohort(level2);
  for (const animal of level2.animals)
    if (!animal.saved && animal.wander && !remainingCohort.has(animal.id)) {
      animal.wanderHome = { x: animal.x, z: animal.z };
      delete animal.wander;
    }
  return completeDelivery(level2, events, dogCollision);
}
const MEADOW_PAGE_SIZE = 20;
function continuation(profile2) {
  const index = Math.max(0, Math.min(99, Math.floor(Number(profile2.highestLevel) || 0)));
  const returning = index > 0 || (profile2.completedLevels || []).length > 0;
  return { index, label: returning ? `Continue · Level ${index + 1}` : "Start herding" };
}
function meadowPage(profile2, page = 0) {
  const current = continuation(profile2).index, completed = new Set(profile2.completedLevels || []);
  page = Math.max(0, Math.min(4, Math.floor(Number(page) || 0)));
  return {
    page,
    start: page * MEADOW_PAGE_SIZE + 1,
    end: (page + 1) * MEADOW_PAGE_SIZE,
    levels: Array.from({ length: MEADOW_PAGE_SIZE }, (_, offset) => {
      const index = page * MEADOW_PAGE_SIZE + offset, locked = index > current;
      return {
        index,
        locked,
        completed: completed.has(index),
        current: index === current,
        label: `Level ${index + 1}, ${locked ? "locked" : completed.has(index) ? "completed" : "unlocked"}${index === current ? ", campaign continuation" : ""}`
      };
    })
  };
}
function meadowSelectorHTML(profile2, page) {
  const data = meadowPage(profile2, page);
  return `<p id="meadow-range" role="status" aria-live="polite">Levels ${data.start}–${data.end} of 100</p><div class="meadow-key"><span>✓ Completed</span><span>● Current</span><span>🔒 Locked</span></div><div class="meadow-grid">${data.levels.map((item) => `<button data-level="${item.index}" class="${item.current ? "current " : ""}${item.completed ? "completed" : ""}" aria-label="${item.label}" ${item.current ? 'aria-current="step"' : ""} ${item.locked ? "disabled" : ""}>${item.index + 1}<small aria-hidden="true">${item.locked ? "🔒" : item.completed ? "✓" : item.current ? "●" : "·"}</small></button>`).join("")}</div><nav class="meadow-pagination" aria-label="Meadow pages"><button id="meadows-prev" ${data.page === 0 ? "disabled" : ""}>Previous</button><span>${data.page + 1} / 5</span><button id="meadows-next" ${data.page === 4 ? "disabled" : ""}>Next</button></nav>`;
}
function showcaseRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 1831565813;
    let value = Math.imul(state ^ state >>> 15, 1 | state);
    value ^= value + Math.imul(value ^ value >>> 7, 61 | value);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}
function grazingSpot(level2, point, radius, animal) {
  if (!canOccupy(level2, point.x, point.z, radius) || containsTarget(level2.target, point, radius)) return false;
  return grazingFootprint({ ...animal, ...point }).every((foot) => canGrazeAt(level2, foot));
}
function createShowcase(profile2, seed = Math.floor(Math.random() * 4294967296)) {
  const random = showcaseRandom(seed);
  const index = 3 + Math.floor(random() * 10);
  const level2 = createLevel(index, seed);
  const bounds = level2.bounds;
  const placed = [];
  for (const animal of level2.animals) {
    const radius = animalRadius(animal);
    animal.heading = random() * Math.PI * 2;
    let point;
    for (let attempt = 0; attempt < 6e3; attempt++) {
      const candidate = {
        x: bounds.minX + 3 + random() * (bounds.maxX - bounds.minX - 6),
        z: bounds.minZ + 3 + random() * (bounds.maxZ - bounds.minZ - 6)
      };
      if (Math.hypot(candidate.x - level2.dog.x, candidate.z - level2.dog.z) > 6 && grazingSpot(level2, candidate, radius, animal) && placed.every(
        (other) => Math.hypot(other.x - candidate.x, other.z - candidate.z) > radius + animalRadius(other) + 1.5
      )) {
        point = candidate;
        break;
      }
    }
    if (!point) {
      for (let x = bounds.minX + 3; x <= bounds.maxX - 3 && !point; x += 2) {
        for (let z = bounds.minZ + 3; z <= bounds.maxZ - 3; z += 2) {
          const candidate = { x, z };
          if (Math.hypot(x - level2.dog.x, z - level2.dog.z) > 6 && grazingSpot(level2, candidate, radius, animal) && placed.every((other) => Math.hypot(other.x - x, other.z - z) > radius + animalRadius(other) + 1.5)) {
            point = candidate;
            break;
          }
        }
      }
    }
    if (!point) throw new Error("Could not find safe grazing space in the showcase meadow.");
    Object.assign(animal, point, { vx: 0, vz: 0, alert: 0, relaxation: 1 });
    placed.push(animal);
  }
  const dog2 = { ...level2.dog, heading: random() * Math.PI * 2, vx: 0, vz: 0 };
  level2.showcase = { random, wanderers: /* @__PURE__ */ new Map() };
  level2.helpers = [];
  for (let ring = 2; ring <= 5 && !level2.helpers.length; ring++) {
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const point = { x: dog2.x + Math.sin(angle) * ring, z: dog2.z + Math.cos(angle) * ring };
      if (canOccupy(level2, point.x, point.z, 0.65) && level2.animals.every((a) => Math.hypot(a.x - point.x, a.z - point.z) > 3)) {
        level2.helpers.push({
          type: "helper",
          ...point,
          heading: random() * Math.PI * 2,
          vx: 0,
          vz: 0,
          mode: "standby"
        });
        break;
      }
    }
  }
  if (!level2.helpers.length) throw new Error("No resting space for the showcase companion.");
  return { level: level2, dog: dog2 };
}
function showcaseRestSeconds(dog2, random) {
  return (dog2.type === "helper" ? 30 : 36) + random() * 10;
}
function stepShowcase(level2, dog2, dt) {
  if (!(dt > 0) || !Number.isFinite(dt) || !level2.showcase) return;
  for (const actor of [dog2, ...level2.helpers || []]) {
    let state = level2.showcase.wanderers.get(actor);
    if (!state) {
      state = { random: level2.showcase.random, rest: showcaseRestSeconds(actor, level2.showcase.random), target: null };
      level2.showcase.wanderers.set(actor, state);
    }
    stepRestingActor(level2, actor, state, dt, [dog2, ...level2.helpers || []]);
  }
}
function stepRestingActor(level2, dog2, state, dt, companions2) {
  dog2.vx = dog2.vz = 0;
  if (state.rest > 0) {
    state.rest = Math.max(0, state.rest - dt);
    return;
  }
  if (!state.target) {
    for (let attempt = 0; attempt < 24; attempt++) {
      const angle = state.random() * Math.PI * 2;
      const distance3 = 2 + state.random() * 5;
      const target2 = { x: dog2.x + Math.sin(angle) * distance3, z: dog2.z + Math.cos(angle) * distance3 };
      if (canOccupy(level2, target2.x, target2.z, 0.65) && hasClearGroundPath(level2, dog2, target2, 0.65) && level2.animals.every((a) => Math.hypot(a.x - target2.x, a.z - target2.z) > 4)) {
        state.target = target2;
        break;
      }
    }
    if (!state.target) {
      state.rest = 2;
      return;
    }
  }
  const dx = state.target.x - dog2.x, dz = state.target.z - dog2.z;
  const distance2 = Math.hypot(dx, dz);
  const desired = Math.atan2(dx, dz);
  const turn2 = Math.atan2(Math.sin(desired - dog2.heading), Math.cos(desired - dog2.heading));
  dog2.heading += Math.max(-dt * 0.8, Math.min(dt * 0.8, turn2));
  if (Math.abs(turn2) > 0.35) return;
  const step = Math.min(distance2, 0.8 * Math.min(dt, 0.05));
  const next = {
    x: dog2.x + dx / Math.max(distance2, 1e-3) * step,
    z: dog2.z + dz / Math.max(distance2, 1e-3) * step
  };
  if (companions2.some((other) => other !== dog2 && Math.hypot(other.x - next.x, other.z - next.z) < 1.6) || !canOccupy(level2, next.x, next.z, 0.65) || level2.animals.some((a) => Math.hypot(a.x - next.x, a.z - next.z) < 3)) {
    state.target = null;
    state.rest = 2;
    return;
  }
  dog2.vx = (next.x - dog2.x) / dt;
  dog2.vz = (next.z - dog2.z) / dt;
  Object.assign(dog2, next);
  if (distance2 < 0.15) {
    state.target = null;
    state.rest = showcaseRestSeconds(dog2, state.random);
  }
}
const tree = { "centralCrowns": [[0.14, 3.12, 0.02], [-0.26, 2.85, -0.13], [0.32, 2.83, 0.27]], "extraCrowns": [[-0.52, 2.64, 0.47], [0.52, 2.75, -0.47], [-0.48, 3.19, 0.27], [0.44, 3.21, -0.3]], "crownCount": [7, 9, 11], "materialVariants": ["leaves", "leavesDark", "leavesLight"], "radius": 0.59, "radialTaper": 0.21, "maxTaperRadius": 1.2, "jitter": 0.12, "stretch": [1.02, 0.1, 0.94, 0.08], "sculpt": 0.075, "detail": 8, "marksPerCrown": 2, "markGeometry": [1, 6, 3], "markSize": [0.14, 0.07, 0.11], "trunkWidth": { "minScale": 1.015, "maxScale": 3.1, "widthAtMin": 0.7, "widthGrowth": 0.2 } };
const fence = { "span": 1.8, "post": { "radius": 0.075, "height": 0.92, "centerY": 0.46, "segments": 10, "capPosition": 0.94, "capSize": [0.083, 0.065, 0.083], "capGeometry": [1, 8, 6] }, "rail": { "heights": [0.34, 0.69], "overhang": 0.03, "height": 0.105, "depth": 0.085 }, "materials": { "post": "paleWood", "rails": "wood" } };
const bridge = { "deck": { "spacing": 0.3, "thickness": 0.18, "gap": 0.025, "rise": 0.12, "drapeSpacing": 0.6 }, "bolt": { "inset": 0.16, "clearance": 4e-3, "size": [0.025, 0.01, 0.025], "detail": 6 }, "post": { "count": 4, "radius": 0.065, "height": 0.96, "supportedY": 0.38, "flatY": 0.56 }, "rail": { "drapeSpacing": 0.6, "flatOverhang": 0.2, "jointOverlap": 0.015, "upper": { "size": [0.1, 0.1], "flatY": 0.86, "supportedY": 0.56 }, "lower": { "size": [0.08, 0.075], "flatY": 0.46, "supportedY": 0.16 } }, "materials": { "deck": ["wood", "paleWood", "paleWood"], "bolt": "brass", "post": "wood", "upperRail": "paleWood", "lowerRail": "wood" } };
const flowers = { "typeCount": 6, "radius": 0.65, "stem": { "height": 0.18, "heightStep": 0.03, "radiiCount": 4, "radius": 0.014 }, "petal": { "count": 5, "radius": 0.05, "size": [0.045, 0.022, 0.045], "detail": 6, "materials": ["flowerYellow", "flowerPink", "flowerWhite"] }, "center": { "offset": 0.015, "size": [0.027, 0.023, 0.027], "detail": 6, "material": "flowerCenter" }, "stemMaterial": "stem" };
const bush = { "materialVariants": ["leaves", "leavesDark", "leavesLight"], "stem": { "position": [0, 0.16, 0], "radius": 0.08, "height": 0.3, "material": "bark" }, "mounds": [{ "position": [0, 0.42, 0], "size": [0.62, 0.46, 0.48] }, { "position": [-0.42, 0.28, 0.12], "size": [0.38, 0.34, 0.35] }, { "position": [0.42, 0.34, -0.1], "size": [0.4, 0.37, 0.36] }, { "position": [0.1, 0.65, -0.13], "size": [0.38, 0.34, 0.37] }], "moundSculpt": 0.075, "leaves": { "count": 4, "phase": 0.29, "reach": [0.52, 0.42], "height": 0.46, "alternateRise": 0.1, "size": [0.25, 0.16, 0.33], "sculpt": 0.04 } };
const sceneryAsset = {
  tree,
  fence,
  bridge,
  flowers,
  bush
};
const terrain = { "apronSize": 90, "textureRepeatMetres": 15, "verge": 2, "exteriorSpacing": 2.4, "maxCellSubdivisions": 16, "errorMetres": 0.024, "boundaryOffset": -0.025, "lowColor": [0.9, 0.94, 0.88], "riseColor": [0.14, 0.09, 0.1], "hill": { "geometry": [1, 20, 12], "palette": ["#799552", "#6f914e", "#93a75d"], "groundInset": 0.3 }, "surfaceUvLength": 4 };
const groundMaterials = { "grass": { "color": "#ffffff", "vertexColors": true, "roughness": 0.96, "bumpScale": 0.12 }, "path": { "color": "#fff1d3", "roughness": 0.95, "bumpScale": 0.08 }, "shoulder": { "color": "#a99261", "roughness": 1, "transparent": true, "opacity": 0.36, "depthWrite": false }, "water": { "color": "#4b9fae", "roughness": 0.29, "metalness": 0.08 }, "bank": { "color": "#6c8960", "roughness": 1 } };
const surfaceTile = { "size": 512, "broadCount": 90, "broadRadius": [12, 57], "broadOval": 0.6, "broadAlpha": 0.08, "detailCount": 7200, "detailAlpha": [0.14, 0.25], "detailWidth": [0.35, 0.85], "bump": { "background": "#909090", "broad": ["#858585", "#999999", "#aaaaaa"], "detail": ["#777777", "#bbbbbb", "#dddddd"] }, "grass": { "seed": 83, "background": "#779c4d", "broad": ["#92ad56", "#4f854a", "#bdba67", "#6a964d"], "detail": ["#496f39", "#9eb568", "#d0c480", "#789b4b"], "detailHeight": [1.2, 3.8] }, "path": { "seed": 193, "background": "#b79763", "broad": ["#c9ad78", "#9c8055", "#ddc18e"], "detail": ["#826b48", "#e4c995", "#b99a6a"], "detailHeight": [0.3, 1.4] } };
const road = { "coreOffset": 7e-3, "shoulderOffset": 3e-3, "shoulderWidthExtra": 0.65, "shoulderSeedOffset": 5, "defaultOffset": 8e-3, "terminalFade": 2.4, "capSegments": 24, "raggedFrequency": 0.72, "raggedAmplitude": 0.11, "edgeJitter": 0.17, "roundReversalAngle": 2.8, "roundOuterAngle": 0.16, "sampleError": 0.025, "sampleSpan": 2.5 };
const river = { "bankWidthExtra": 0.8, "bankOffset": 2e-3, "flatSurfaceOffset": 0.018, "ribbonSegments": 20 };
const destination = { "surfaceMaterial": { "color": "#ffe8a0", "transparent": true, "opacity": 0.56, "depthWrite": false }, "surfaceOffset": 0.033, "outlineOffset": 0.04, "outlineWidth": 0.26, "outlineColor": "#fff0b5", "mapFill": "#f9e7a2", "surfaceUv": [0, 0, 1, 0, 1, 1, 0, 1], "surfaceIndices": [0, 1, 2, 0, 2, 3], "barn": { "wallSpan": 3, "wallHeight": 2.4, "wallThickness": 0.22, "wallTrimHeight": 0.14, "wallTrimThickness": 0.25, "wallTrimY": 2.35, "floorOffset": 0.013, "roofOverhang": 0.3, "roofRowWidth": 2.4, "roofGrooveWidth": 0.045, "roofGrooveDepth": 0.025, "roofRidgeBase": 3.29, "roofPitch": 0.21, "cutawayOpacity": 0.7, "materials": { "wall": "barn", "trim": "barnTrim", "roof": "roof" } }, "field": { "hedgeSpacing": 1.4, "hedgeScale": 0.75 }, "sign": { "scale": [4.5, 1.125, 1], "frontOffset": 1, "height": 3 } };
const grass = { "geometry": [0.024, 0.55], "color": "#839c61", "material": { "color": "#ffffff", "roughness": 1, "transparent": true, "opacity": 1, "depthWrite": false } };
const bankReed = { "geometry": [0.025, 0.95], "material": { "color": "#5b7951", "roughness": 1 }, "lean": 0.25 };
const barkMark = { "segments": 64, "innerRadius": 0.9, "outerRadius": 1.1, "flatY": 0.055, "supportClearance": 0.04, "boundHeight": 0.2, "boundPadding": 0.4 };
const meadowAsset = {
  terrain,
  groundMaterials,
  surfaceTile,
  road,
  river,
  destination,
  grass,
  bankReed,
  barkMark
};
const halo = { "ring": [0.82, 0.95, 40], "color": "#fff0bb", "opacity": 0.9, "elevation": 0.03 };
const goalPointer = { "points": [[0, 1.45], [-0.19, 1.05], [0.19, 1.05]] };
const bark$1 = { "color": "#fff6d8" };
const confetti = { "box": [0.12, 0.12, 0.05], "colors": ["#f0b65c", "#f8e8ad", "#e99585", "#80b398"], "spawnHeight": 1.5, "spinSpeed": 2, "spread": 3, "phaseStep": 2.4, "upwardSpeed": 2, "upwardVariants": 5 };
const goalPulse = { "opacity": 0.38, "frequency": 2, "amplitude": 0.09 };
const feedback = {
  halo,
  goalPointer,
  bark: bark$1,
  confetti,
  goalPulse
};
const clump = { "rootColor": "#697b48", "tipColor": "#a5ad73", "angleStep": 2.399963, "height": 0.44, "heightJitter": 0.065, "reach": 0.29, "reachJitter": 0.07, "bend": 0.64, "rootOffset": 0.055, "widths": [0.025, 0.07, 0], "ridgeHeight": 0.65, "colorBlend": 0.76 };
const rock$1 = { "geometry": [1, 1], "darkColor": "#7e8378", "lightColor": "#afb09a", "grainFrequency": [9, 4, 7], "pinch": 0.84, "pinchVariation": 0.12, "height": 0.5, "baseTint": 0.25, "grainTint": 0.5, "heightTint": 0.2 };
const asset$4 = {
  clump,
  rock: rock$1
};
function pastureClumpGeometry(blades = 7) {
  if (!Number.isInteger(blades) || blades < 3 || blades > 11 || blades % 2 === 0) {
    throw new RangeError("Pasture clumps require 3, 5, 7, 9 or 11 blades");
  }
  const { clump: clump2 } = asset$4;
  const positions = [], colors = [], indices = [];
  const root = new Color(clump2.rootColor), tip = new Color(clump2.tipColor);
  for (let leaf = 0; leaf < blades; leaf++) {
    const angle = leaf * clump2.angleStep, sx = Math.cos(angle), sz = Math.sin(angle);
    const height = clump2.height + leaf % 4 * clump2.heightJitter, reach = clump2.reach + leaf % 3 * clump2.reachJitter;
    const start = positions.length / 3;
    for (let station = 0; station < 3; station++) {
      const t = station / 2, y = height * Math.sin(t * Math.PI * clump2.bend);
      const outward = clump2.rootOffset + reach * t * t;
      const width = clump2.widths[station];
      const color = root.clone().lerp(tip, t * clump2.colorBlend);
      for (const [side, ridge] of [
        [-1, 0],
        [1, 0],
        [0, width * clump2.ridgeHeight]
      ]) {
        positions.push(sx * outward - sz * width * side, y + ridge, sz * outward + sx * width * side);
        colors.push(color.r, color.g, color.b);
      }
    }
    for (let station = 0; station < 2; station++)
      for (const [first, second] of [
        [0, 2],
        [2, 1]
      ]) {
        const a = start + station * 3 + first, b = start + station * 3 + second;
        if (station === 1) indices.push(a, b, start + 6);
        else indices.push(a, b, b + 3, a, b + 3, a + 3);
      }
  }
  const geometry2 = new BufferGeometry();
  geometry2.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry2.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry2.setIndex(indices);
  geometry2.computeVertexNormals();
  geometry2.userData.bladesPerClump = blades;
  return geometry2;
}
function pastureRockGeometry() {
  const model = getModelAsset("pasture-rock");
  if (model) {
    model.scene.updateMatrixWorld(true);
    const rock3 = getModelNode(model, "PastureRock");
    return rock3.geometry.clone().applyMatrix4(rock3.matrixWorld);
  }
  const { rock: rock2 } = asset$4;
  const geometry2 = new IcosahedronGeometry(...rock2.geometry), p = geometry2.attributes.position;
  const colors = [], dark = new Color(rock2.darkColor), light = new Color(rock2.lightColor);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const grain2 = Math.sin(x * rock2.grainFrequency[0] + z * rock2.grainFrequency[2] + y * rock2.grainFrequency[1]) * 0.5 + 0.5;
    const pinch = rock2.pinch + grain2 * rock2.pinchVariation;
    p.setXYZ(i, x * pinch, (y + 1) * rock2.height, z * pinch);
    const color = dark.clone().lerp(light, rock2.baseTint + rock2.grainTint * grain2 + rock2.heightTint * Math.max(0, y));
    colors.push(color.r, color.g, color.b);
  }
  geometry2.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry2.computeVertexNormals();
  return geometry2;
}
const blade = { "heightBase": 0.65, "heightVariation": 0.55, "radialSegments": 3, "radiusMultiplier": 5, "variationSequence": 0.61803398875, "variationCountWeight": 0.173 };
const asset$3 = {
  blade
};
function oddBladeCount(random) {
  return 3 + 2 * Math.min(4, Math.floor(random() * 5));
}
function plantBladeHeight(random) {
  return asset$3.blade.heightBase + random() * asset$3.blade.heightVariation;
}
function plantClumpGeometry(radius, height, blades = 5) {
  if (!Number.isInteger(blades) || blades < 3 || blades > 11 || blades % 2 === 0) {
    throw new RangeError("Plant clumps require 3, 5, 7, 9 or 11 blades");
  }
  const pieces = [];
  for (let i = 0; i < blades; i++) {
    const angle = i * Math.PI * 2 / blades;
    const variation = (i * asset$3.blade.variationSequence + blades * asset$3.blade.variationCountWeight) % 1;
    const bladeHeight = height * plantBladeHeight(() => variation);
    const geometry2 = new ConeGeometry(radius, bladeHeight, asset$3.blade.radialSegments);
    geometry2.translate(
      Math.cos(angle) * radius * asset$3.blade.radiusMultiplier,
      bladeHeight / 2,
      Math.sin(angle) * radius * asset$3.blade.radiusMultiplier
    );
    pieces.push(geometry2);
  }
  const result = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  result.userData.bladesPerClump = blades;
  return result;
}
function bankClumpSites(river2, random, bounds) {
  const segments = [];
  let total = 0;
  for (let i = 1; i < river2.points.length; i++) {
    const a = river2.points[i - 1], b = river2.points[i];
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length > 0) {
      segments.push({ a, b, length, start: total });
      total += length;
    }
  }
  const sites = [];
  const count = Math.min(36, Math.ceil(total / 6));
  for (let attempt = 0; attempt < count * 8 && sites.length < count; attempt++) {
    const distance2 = random() * total;
    const segment = segments.find((s) => distance2 < s.start + s.length);
    if (!segment) continue;
    const { a, b, length, start } = segment;
    const t = (distance2 - start) / length;
    const dx = (b.x - a.x) / length, dz = (b.z - a.z) / length;
    const offset = (river2.width / 2 + 0.65 + random() * 3) * (random() < 0.5 ? -1 : 1);
    const x = a.x + dx * length * t - dz * offset;
    const z = a.z + dz * length * t + dx * offset;
    if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) continue;
    if ((river2.bridges || []).some((v2) => Math.hypot(x - v2.x, z - v2.z) < v2.length / 2 + v2.width)) continue;
    if (sites.some((p) => Math.hypot(x - p.x, z - p.z) < 1.2)) continue;
    sites.push({ x, z });
  }
  return sites;
}
const { turn } = actorMotion.livestock.clips;
function updateAnimalTurn(pose, animal, dt) {
  if (!(dt > 0) || !Number.isFinite(dt)) return;
  const target2 = animal.heading ?? Math.PI / 2;
  const delta = Math.atan2(Math.sin(target2 - pose.rotation.y), Math.cos(target2 - pose.rotation.y));
  const rate = animal.type === "cow" ? turn.cowRate : turn.sheepRate;
  const step = Math.max(-rate * dt, Math.min(rate * dt, delta));
  pose.rotation.y += step;
  pose.userData.turnSpeed = Math.abs(step) / dt;
}
function animalGaitSpeed(animal, turnSpeed = 0) {
  return Math.max(Math.hypot(animal.vx, animal.vz), Math.min(turn.pivotGaitCap, turnSpeed));
}
function seeded$2(seed) {
  let state = seed >>> 0;
  return () => (state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296;
}
function distance$1(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
function hasRootHedge(level2, obstacle) {
  const h = Math.imul(Math.round(obstacle.x * 8) ^ 2654435769, 2246822507) ^ Math.imul(Math.round(obstacle.z * 8), 3266489909);
  return (Math.imul(h ^ (level2.seed || 0), 668265263) >>> 0) % 3 === 0;
}
function footprintGround(groundAt, x, z, radius) {
  let lowest = groundAt(x, z);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    lowest = Math.min(lowest, groundAt(x + Math.cos(angle) * radius, z + Math.sin(angle) * radius));
  }
  return lowest;
}
function segmentDistance$2(point, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(point.x - a.x - dx * t, point.z - a.z - dz * t);
}
function lineDistance$1(point, points) {
  let nearest = Infinity;
  for (let i = 1; i < (points || []).length; i++)
    nearest = Math.min(nearest, segmentDistance$2(point, points[i - 1], points[i]));
  return nearest;
}
function safeBushPosition(level2, point, clearance = 0.8) {
  const b = level2.bounds, target2 = level2.target, spawn = level2.spawn;
  if (point.x < b.minX + 2 || point.x > b.maxX - 2 || point.z < b.minZ + 2 || point.z > b.maxZ - 2) return false;
  if (!canOccupy(level2, point.x, point.z, clearance)) return false;
  if (spawn && distance$1(point, spawn) < 14) return false;
  if (target2 && distance$1(point, target2) < (target2.radius || 5) + 11) return false;
  if ((level2.roads || []).some((road2) => lineDistance$1(point, road2.points) < (road2.width || 4) / 2 + 2.8)) return false;
  if ((level2.rivers || []).some((river2) => lineDistance$1(point, river2.points) < river2.width / 2 + 1.4)) return false;
  if ((level2.obstacles || []).some((tree2) => distance$1(point, tree2) < (tree2.radius || 1) + 2.1)) return false;
  if ((level2.fenceSegments || []).some((wall) => segmentDistance$2(point, wall.a, wall.b) < 2.8)) return false;
  return true;
}
function generateBushClusters(level2, { seed = (level2.seed || 42) + 93371, maxClusters } = {}) {
  const bounds = level2.bounds;
  const area = (bounds.maxX - bounds.minX) * (bounds.maxZ - bounds.minZ);
  const naturalCount = Math.max(3, Math.min(24, Math.ceil(area / 1600)));
  const clusterLimit = Math.max(0, Math.min(32, Math.floor(maxClusters ?? naturalCount)));
  const random = seeded$2(seed);
  const placements = [];
  const anchors = [];
  for (let attempts = 0; attempts < clusterLimit * 90 && anchors.length < clusterLimit; attempts++) {
    const anchor = {
      x: bounds.minX + 2 + random() * (bounds.maxX - bounds.minX - 4),
      z: bounds.minZ + 2 + random() * (bounds.maxZ - bounds.minZ - 4)
    };
    if (!safeBushPosition(level2, anchor, 0.85) || anchors.some((other) => distance$1(anchor, other) < 5.5)) continue;
    const count = 3 + Math.floor(random() * 3);
    const cluster = anchors.length;
    const members = [];
    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2, radius = i === 0 ? 0 : 0.55 + random() * 1.25;
      const point = { x: anchor.x + Math.cos(angle) * radius, z: anchor.z + Math.sin(angle) * radius };
      if (!safeBushPosition(level2, point, 0.55)) continue;
      members.push({
        x: point.x,
        z: point.z,
        variant: Math.floor(random() * 3),
        scale: 0.66 + random() * 0.48,
        cluster
      });
    }
    if (members.length < 2) continue;
    anchors.push(anchor);
    placements.push(...members);
  }
  return placements;
}
const riverRock = { "geometry": [1, 0], "material": { "color": "#797c72", "roughness": 0.96 }, "size": [0.23, 0.23], "verticalOffset": 0.02, "tilt": [0.15, 0.1], "scaleY": 0.72, "scaleZ": 0.85 };
const wake$1 = { "footingRadius": 0.18, "verticalOffset": 6e-3, "length": 2.3, "width": 0.55, "radiusLength": 2, "start": 0.5, "startWidth": 0.55, "color": [0.77, 0.9, 0.91], "phaseAlong": 25, "phaseAcross": 4, "phaseSpeed": 4, "crestShape": 7, "edgeFade": 0.62, "startFade": 0.08, "strength": 0.22, "weatherStrength": 0.3, "speedCap": 1.5, "speedBaseline": 0.8, "speedStrength": 0.2 };
const vegetation = { "grass": { "geometry": [0.024, 1, 4], "color": "#66864b", "bladeSpread": [0.11, 0.04] }, "reed": { "geometry": [0.018, 0.025, 1, 4], "curvedGeometry": [0.018, 0.025, 1, 4, 6], "color": "#627b43", "bladeSpread": [0.06, 0.03], "curveReach": 0.1, "curvedInterval": 3 }, "head": { "geometry": [0.045, 0.045, 1, 5], "color": "#72513a", "height": 0.19 }, "rootDepth": 0.06 };
const flow$1 = { "material": { "color": "#ffffff", "transparent": true, "opacity": 0.2, "depthWrite": false, "toneMapped": false }, "texture": { "size": 128, "color": [185, 218, 224], "baseRepeat": [1, 5], "overlayRepeat": [1, 1], "primaryPeriod": 8, "primaryBends": [0.22, 0.09], "secondaryPeriod": 13, "secondaryBend": 0.12, "crestPowers": [7, 10], "crestGains": [0.78, 0.4], "gapRange": [0.12, 0.88], "bankStart": 0.36, "bankFade": 0.14 }, "uvLength": 4, "fallbackWidth": 4, "verticalOffset": 3e-3, "speed": 0.12, "sunMultiplier": 0.7, "weatherMultiplier": 3.2, "opacity": [0.195, 0.23, 0.04] };
const puddle = { "geometry": [1, 20], "pool": { "segments": 32, "rings": 8, "growthSteps": 128 }, "flattening": 0.62, "material": { "color": "#456a69", "transparent": true, "opacity": 0.2, "depthWrite": false }, "opacity": [0.18, 0.24], "visibilityDepth": 8e-3, "verticalOffset": 0.024 };
const splash$1 = { "geometry": [0.2, 0.025, 4, 12], "material": { "color": "#c9eef0", "transparent": true, "opacity": 0.78, "depthWrite": false }, "fadeRate": 2.4, "spawnScale": 0.35, "baseScale": 0.4, "scaleGain": 2.3, "spawnYOffset": 0.08, "yOffset": 0.06, "yTravel": 0.06 };
const wetness$1 = { "grassColor": "#42634a", "pathColor": "#58432f", "grassBlend": 0.62, "pathBlend": 0.85, "surfaceMinRoughness": 0.28, "surfaceRoughnessReduction": 0.22, "waterTintReduction": 0.48, "waterMinRoughness": 0.12, "waterRoughnessReduction": 0.16 };
const asset$2 = {
  riverRock,
  wake: wake$1,
  vegetation,
  flow: flow$1,
  puddle,
  splash: splash$1,
  wetness: wetness$1
};
const SETTINGS$1 = resolveConfig(presentationSettings, "presentation", CONFIG_CONTRACTS.presentation).terrain;
function installSlopeSoil(material2, soilMap, soilBumpMap) {
  const compile = material2.onBeforeCompile, key = material2.customProgramCacheKey();
  material2.onBeforeCompile = function(shader, renderer2) {
    compile.call(this, shader, renderer2);
    shader.uniforms.meadowSoilMap = { value: soilMap };
    shader.uniforms.meadowSoilBumpMap = { value: soilBumpMap };
    shader.vertexShader = "varying float meadowNormalY;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nmeadowNormalY = normal.y;");
    shader.fragmentShader = `varying float meadowNormalY;
      uniform sampler2D meadowSoilMap;
      uniform sampler2D meadowSoilBumpMap;
      float meadowSoilWeight() {
        return 1.0 - smoothstep(${Math.cos(TERRAIN.soilFullDegrees * Math.PI / 180)}, ${Math.cos(TERRAIN.soilStartDegrees * Math.PI / 180)}, meadowNormalY);
      }
      ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      ShaderChunk.map_fragment.replace(
        "diffuseColor *= sampledDiffuseColor;",
        "sampledDiffuseColor = mix(sampledDiffuseColor, texture2D(meadowSoilMap, vMapUv), meadowSoilWeight());\ndiffuseColor *= sampledDiffuseColor;"
      )
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <bumpmap_pars_fragment>",
      ShaderChunk.bumpmap_pars_fragment.replace(
        /texture2D\( bumpMap, ([^)]*) \)\.x/g,
        "mix(texture2D(bumpMap, $1).x, texture2D(meadowSoilBumpMap, $1).x, meadowSoilWeight())"
      )
    );
  };
  material2.customProgramCacheKey = () => key + ":slope-soil-v1";
  registerShared("meadowSoilMap", soilMap);
  registerShared("meadowSoilBumpMap", soilBumpMap);
  addMaterialPatch(material2, {
    name: "slopeSoil",
    soil: "meadowSoilMap",
    soilBump: "meadowSoilBumpMap",
    cosFull: Math.cos(TERRAIN.soilFullDegrees * Math.PI / 180),
    cosStart: Math.cos(TERRAIN.soilStartDegrees * Math.PI / 180)
  });
  material2.needsUpdate = true;
  return material2;
}
function installTerrainRelief(material2, enabled) {
  const compile = material2.onBeforeCompile, cacheKey = material2.customProgramCacheKey;
  material2.onBeforeCompile = function(shader, renderer2) {
    compile.call(this, shader, renderer2);
    shader.uniforms.terrainReliefEnabled = enabled;
    shader.uniforms.terrainReliefFloor = { value: -TERRAIN.channelDepth - TERRAIN.downstreamDrop };
    shader.uniforms.terrainReliefRange = {
      value: TERRAIN.valleyLift + TERRAIN.waveAmplitude + 2 * TERRAIN.downstreamDrop
    };
    shader.uniforms.terrainReliefLow = { value: SETTINGS$1.reliefLowBrightness };
    shader.uniforms.terrainReliefHigh = { value: SETTINGS$1.reliefHighBrightness };
    shader.vertexShader = "varying float vTerrainReliefHeight;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvTerrainReliefHeight = (modelMatrix * vec4(position, 1.0)).y;"
    );
    shader.fragmentShader = `varying float vTerrainReliefHeight;
      uniform float terrainReliefEnabled;
      uniform float terrainReliefFloor;
      uniform float terrainReliefRange;
      uniform float terrainReliefLow;
      uniform float terrainReliefHigh;
      ` + shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
        #include <color_fragment>
        float reliefHeight = smoothstep(0.0, 1.0,
          (vTerrainReliefHeight - terrainReliefFloor) / terrainReliefRange);
        diffuseColor.rgb *= mix(1.0, mix(terrainReliefLow, terrainReliefHigh, reliefHeight), terrainReliefEnabled);`
    );
  };
  material2.customProgramCacheKey = function() {
    return cacheKey.call(this) + ":terrain-relief-v1";
  };
  registerShared("terrainReliefEnabled", enabled);
  addMaterialPatch(material2, {
    name: "terrainRelief",
    enabled: "terrainReliefEnabled",
    floor: -TERRAIN.channelDepth - TERRAIN.downstreamDrop,
    range: TERRAIN.valleyLift + TERRAIN.waveAmplitude + 2 * TERRAIN.downstreamDrop,
    low: SETTINGS$1.reliefLowBrightness,
    high: SETTINGS$1.reliefHighBrightness
  });
  material2.needsUpdate = true;
  return material2;
}
function surfaceNormal(height, x, z) {
  const step = 0.025;
  return new Vector3(
    (height(x - step, z) - height(x + step, z)) / (2 * step),
    1,
    (height(x, z - step) - height(x, z + step)) / (2 * step)
  ).normalize();
}
function conformSurface(source2, height, { spacing = SETTINGS$1.surfaceSpacing, offset = 0 } = {}) {
  const attributes = [];
  let stride = 0, positionOffset = 0;
  for (const [name, attribute2] of Object.entries(source2.attributes)) {
    if (name === "normal") continue;
    if (name === "position") positionOffset = stride;
    attributes.push({ name, attribute: attribute2, offset: stride, output: [] });
    stride += attribute2.itemSize;
  }
  const normals = [], index = source2.index;
  const read = (i) => {
    const vertex = new Array(stride);
    for (const entry of attributes) {
      const size = entry.attribute.itemSize, input2 = entry.attribute.array;
      for (let component = 0; component < size; component++)
        vertex[entry.offset + component] = input2[i * size + component];
    }
    return vertex;
  };
  const split = (polygon, axis, line) => {
    const low = [], high = [];
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i], b = polygon[(i + 1) % polygon.length];
      const first = a[positionOffset + axis] - line, last2 = b[positionOffset + axis] - line;
      if (first <= 1e-9) low.push(a);
      if (first >= -1e-9) high.push(a);
      if (first * last2 < -1e-18) {
        const fraction = first / (first - last2), middle = new Array(stride);
        for (let component = 0; component < stride; component++)
          middle[component] = a[component] + (b[component] - a[component]) * fraction;
        low.push(middle);
        high.push(middle);
      }
    }
    return { low, high };
  };
  const cell = spacing / Math.SQRT2;
  const slice = (polygons, axis) => {
    const result = [];
    for (const polygon of polygons) {
      let minimum = Infinity, maximum = -Infinity;
      for (const vertex of polygon) {
        const value = vertex[positionOffset + axis];
        minimum = Math.min(minimum, value);
        maximum = Math.max(maximum, value);
      }
      let active = polygon;
      for (let line = (Math.floor(minimum / cell) + 1) * cell; line < maximum - 1e-9; line += cell) {
        const { low, high } = split(active, axis, line);
        if (low.length >= 3) result.push(low);
        active = high;
        if (active.length < 3) break;
      }
      if (active.length >= 3) result.push(active);
    }
    return result;
  };
  const sampleCache = /* @__PURE__ */ new Map();
  const emit = (vertex) => {
    const x = vertex[positionOffset], originalY = vertex[positionOffset + 1], z = vertex[positionOffset + 2];
    const key = x.toFixed(7) + "," + z.toFixed(7);
    let sample = sampleCache.get(key);
    if (!sample) {
      const normal2 = surfaceNormal(height, x, z);
      sample = [height(x, z), normal2.x, normal2.y, normal2.z];
      sampleCache.set(key, sample);
    }
    for (const entry of attributes) {
      if (entry.name === "position") entry.output.push(x, sample[0] + originalY + offset, z);
      else
        for (let component = 0; component < entry.attribute.itemSize; component++)
          entry.output.push(vertex[entry.offset + component]);
    }
    normals.push(sample[1], sample[2], sample[3]);
  };
  const numericalSliver = (a, b, c) => {
    const x = positionOffset, z = x + 2;
    const area = Math.abs((b[x] - a[x]) * (c[z] - a[z]) - (b[z] - a[z]) * (c[x] - a[x]));
    const longest = Math.max(
      Math.hypot(b[x] - a[x], b[z] - a[z]),
      Math.hypot(c[x] - b[x], c[z] - b[z]),
      Math.hypot(a[x] - c[x], a[z] - c[z])
    );
    return area < longest * 1e-6;
  };
  let triangles2 = [];
  const count = index?.count ?? source2.attributes.position.count;
  for (let i = 0; i < count; i += 3) {
    const triangle = [
      read(index ? index.getX(i) : i),
      read(index ? index.getX(i + 1) : i + 1),
      read(index ? index.getX(i + 2) : i + 2)
    ];
    for (const polygon of slice(slice([triangle], 0), 2))
      for (let j = 1; j < polygon.length - 1; j++) {
        const a = polygon[0], b = polygon[j], c = polygon[j + 1];
        if (numericalSliver(a, b, c)) continue;
        triangles2.push([a, b, c]);
      }
  }
  const pointKeys = /* @__PURE__ */ new WeakMap();
  const pointKey2 = (p) => {
    let key = pointKeys.get(p);
    if (key === void 0) {
      key = p[positionOffset].toFixed(7) + "," + p[positionOffset + 2].toFixed(7);
      pointKeys.set(p, key);
    }
    return key;
  };
  const edgeKey = (a, b) => {
    const first = pointKey2(a), last2 = pointKey2(b);
    return first < last2 ? first + ":" + last2 : last2 + ":" + first;
  };
  const midpoint = (a, b) => a.map((value, i) => (value + b[i]) / 2);
  const supportCache = /* @__PURE__ */ new Map();
  const support = (p) => {
    const key = pointKey2(p);
    if (!supportCache.has(key)) supportCache.set(key, height(p[positionOffset], p[positionOffset + 2]));
    return supportCache.get(key);
  };
  const converged = /* @__PURE__ */ new WeakSet();
  for (let pass = 0; pass < 10; pass++) {
    const splits = /* @__PURE__ */ new Map();
    for (const triangle of triangles2) {
      if (converged.has(triangle)) continue;
      let split2 = false;
      for (let e = 0; e < 3; e++) {
        const a = triangle[e], b = triangle[(e + 1) % 3], middle = midpoint(a, b);
        if (Math.abs(support(middle) - (support(a) + support(b)) / 2) > 0.012) {
          splits.set(edgeKey(a, b), middle);
          split2 = true;
        }
      }
      if (split2)
        for (let e = 0; e < 3; e++) {
          const a = triangle[e], b = triangle[(e + 1) % 3];
          splits.set(edgeKey(a, b), midpoint(a, b));
        }
      if (!split2) {
        const interiorError = [
          [1 / 3, 1 / 3, 1 / 3],
          [0.6, 0.2, 0.2],
          [0.2, 0.6, 0.2],
          [0.2, 0.2, 0.6]
        ].some((weights) => {
          let x = 0, z = 0, interpolated = 0;
          for (let j = 0; j < 3; j++) {
            x += triangle[j][positionOffset] * weights[j];
            z += triangle[j][positionOffset + 2] * weights[j];
            interpolated += support(triangle[j]) * weights[j];
          }
          return Math.abs(height(x, z) - interpolated) > 0.012;
        });
        if (interiorError) {
          for (let e = 0; e < 3; e++) {
            const a = triangle[e], b = triangle[(e + 1) % 3];
            splits.set(edgeKey(a, b), midpoint(a, b));
          }
        } else converged.add(triangle);
      }
    }
    if (!splits.size) break;
    const next = [];
    for (const triangle of triangles2) {
      const middles = triangle.map(
        (a, e) => splits.has(edgeKey(a, triangle[(e + 1) % 3])) ? midpoint(a, triangle[(e + 1) % 3]) : void 0
      );
      const count2 = middles.filter(Boolean).length;
      if (!count2) next.push(triangle);
      else if (count2 === 3) {
        const [a, b, c] = triangle, [ab, bc, ca] = middles;
        next.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
      } else {
        const start = count2 === 1 ? middles.findIndex(Boolean) : (middles.findIndex((p) => !p) + 1) % 3;
        const a = triangle[start], b = triangle[(start + 1) % 3], c = triangle[(start + 2) % 3];
        const ab = middles[start], bc = middles[(start + 1) % 3];
        if (count2 === 1) next.push([a, ab, c], [ab, b, c]);
        else next.push([ab, b, bc], [a, ab, c], [ab, bc, c]);
      }
    }
    triangles2 = next;
  }
  for (const triangle of triangles2) {
    if (numericalSliver(...triangle)) continue;
    for (const vertex of triangle) emit(vertex);
  }
  const geometry2 = new BufferGeometry();
  for (const entry of attributes)
    geometry2.setAttribute(entry.name, new Float32BufferAttribute(entry.output, entry.attribute.itemSize));
  geometry2.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  source2.dispose();
  const indexed = mergeVertices(geometry2, 1e-6);
  geometry2.dispose();
  return indexed;
}
const meadowGrids = /* @__PURE__ */ new WeakMap();
const terrainAsset$1 = meadowAsset.terrain;
function meadowGrid(level2, width, depth, centerX, centerZ) {
  const key = [width, depth, centerX, centerZ].join(",");
  let cache2 = meadowGrids.get(level2);
  if (!cache2) meadowGrids.set(level2, cache2 = /* @__PURE__ */ new Map());
  if (cache2.has(key)) return cache2.get(key);
  const axis = (extent, center2, low, high) => {
    const start = center2 - extent / 2, end = center2 + extent / 2;
    const cuts = [
      start,
      Math.max(start, Math.min(end, low - terrainAsset$1.verge)),
      Math.max(start, Math.min(end, high + terrainAsset$1.verge)),
      end
    ];
    const values = [Math.fround(start)];
    for (let section = 0; section < 3; section++) {
      const a = cuts[section], b = cuts[section + 1];
      const spacing = section === 1 ? SETTINGS$1.groundSpacing : terrainAsset$1.exteriorSpacing;
      const count = Math.ceil((b - a) / spacing);
      for (let i = 1; i <= count; i++) values.push(Math.fround(a + (b - a) * i / count));
    }
    return values;
  };
  const xs = axis(width, centerX, level2.bounds.minX, level2.bounds.maxX);
  const zs = axis(depth, centerZ, level2.bounds.minZ, level2.bounds.maxZ);
  const nx = xs.length - 1, nz = zs.length - 1;
  const height = (x, z) => groundHeight(level2, x, z) + GROUND_SURFACE_OFFSET;
  const cells = Array.from({ length: nx * nz }, () => ({ pieces: 1, triangles: [] }));
  const weights = [
    [1 / 3, 1 / 3, 1 / 3],
    [0.6, 0.2, 0.2],
    [0.2, 0.6, 0.2],
    [0.2, 0.2, 0.6],
    [0.5, 0.5, 0],
    [0.5, 0, 0.5],
    [0, 0.5, 0.5]
  ];
  const error = (triangle) => {
    const heights = triangle.map(([x, z]) => height(x, z));
    return Math.max(
      ...weights.map((weight) => {
        const x = triangle.reduce((sum, p, i) => sum + p[0] * weight[i], 0);
        const z = triangle.reduce((sum, p, i) => sum + p[1] * weight[i], 0);
        return Math.abs(heights.reduce((sum, y, i) => sum + y * weight[i], 0) - height(x, z));
      })
    );
  };
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x0 = xs[i], x1 = xs[i + 1], z0 = zs[j], z1 = zs[j + 1];
      const bounds = level2.bounds;
      if (x1 < bounds.minX - terrainAsset$1.verge || x0 > bounds.maxX + terrainAsset$1.verge || z1 < bounds.minZ - terrainAsset$1.verge || z0 > bounds.maxZ + terrainAsset$1.verge)
        continue;
      let pieces = 1;
      while (pieces < terrainAsset$1.maxCellSubdivisions) {
        let maximum = 0;
        for (let v2 = 0; v2 < pieces; v2++)
          for (let u = 0; u < pieces; u++) {
            const xa = x0 + (x1 - x0) * u / pieces, xb = x0 + (x1 - x0) * (u + 1) / pieces;
            const za = z0 + (z1 - z0) * v2 / pieces, zb = z0 + (z1 - z0) * (v2 + 1) / pieces;
            maximum = Math.max(
              maximum,
              error([
                [xa, za],
                [xa, zb],
                [xb, za]
              ]),
              error([
                [xa, zb],
                [xb, zb],
                [xb, za]
              ])
            );
          }
        if (maximum < terrainAsset$1.errorMetres) break;
        pieces *= 2;
      }
      cells[j * nx + i].pieces = pieces;
    }
  const positions = [], normals = [], uvs = [], colors = [], indices = [], vertices = /* @__PURE__ */ new Map();
  const vertex = (x, z) => {
    x = Math.fround(x);
    z = Math.fround(z);
    const key2 = x + "," + z;
    if (vertices.has(key2)) return vertices.get(key2);
    const index = positions.length / 3, y = height(x, z), n = terrainNormal(level2, x, z);
    positions.push(x, y, z);
    normals.push(n.x, n.y, n.z);
    uvs.push((x - centerX + width / 2) / width, 1 - (z - centerZ + depth / 2) / depth);
    const high = Math.max(
      0,
      Math.min(
        1,
        (y - GROUND_SURFACE_OFFSET + TERRAIN.channelDepth + TERRAIN.downstreamDrop) / (TERRAIN.valleyLift + TERRAIN.waveAmplitude + 2 * TERRAIN.downstreamDrop)
      )
    );
    for (let channel = 0; channel < 3; channel++)
      colors.push(terrainAsset$1.lowColor[channel] + high * terrainAsset$1.riseColor[channel]);
    vertices.set(key2, index);
    return index;
  };
  const piecesAt = (i, j) => i < 0 || j < 0 || i >= nx || j >= nz ? 1 : cells[j * nx + i].pieces;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const cell = cells[j * nx + i], pieces = cell.pieces;
      const triangle = (a, b, c) => {
        indices.push(a, b, c);
        cell.triangles.push([a, b, c]);
      };
      for (let v2 = 0; v2 < pieces; v2++)
        for (let u = 0; u < pieces; u++) {
          const x0 = xs[i] + (xs[i + 1] - xs[i]) * u / pieces, x1 = xs[i] + (xs[i + 1] - xs[i]) * (u + 1) / pieces;
          const z0 = zs[j] + (zs[j + 1] - zs[j]) * v2 / pieces, z1 = zs[j] + (zs[j + 1] - zs[j]) * (v2 + 1) / pieces;
          const corners = [
            [x0, z0],
            [x0, z1],
            [x1, z1],
            [x1, z0]
          ];
          const edgePieces = [
            u === 0 ? piecesAt(i - 1, j) : pieces,
            v2 === pieces - 1 ? piecesAt(i, j + 1) : pieces,
            u === pieces - 1 ? piecesAt(i + 1, j) : pieces,
            v2 === 0 ? piecesAt(i, j - 1) : pieces
          ].map((n) => Math.max(1, n / pieces));
          if (edgePieces.every((n) => n === 1)) {
            const [a, b, c, d] = corners.map(([x, z]) => vertex(x, z));
            triangle(a, b, d);
            triangle(b, c, d);
          } else {
            const rim = [];
            for (let e = 0; e < 4; e++)
              for (let k = 0; k < edgePieces[e]; k++) {
                const a = corners[e], b = corners[(e + 1) % 4], t = k / edgePieces[e];
                rim.push(vertex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t));
              }
            const center2 = vertex((x0 + x1) / 2, (z0 + z1) / 2);
            for (let k = 0; k < rim.length; k++) triangle(center2, rim[k], rim[(k + 1) % rim.length]);
          }
        }
    }
  const grid = { xs, zs, nx, nz, cells, positions: new Float32Array(positions), normals, uvs, colors, indices };
  cache2.set(key, grid);
  return grid;
}
function meadowGeometry(level2, width, depth, centerX, centerZ) {
  if (!level2.terrain?.enabled) {
    const geometry3 = new PlaneGeometry(width, depth);
    geometry3.rotateX(-Math.PI / 2);
    geometry3.translate(centerX, GROUND_SURFACE_OFFSET, centerZ);
    geometry3.setAttribute("color", new Float32BufferAttribute(new Float32Array(12).fill(1), 3));
    return geometry3;
  }
  const grid = meadowGrid(level2, width, depth, centerX, centerZ), geometry2 = new BufferGeometry();
  geometry2.setAttribute("position", new Float32BufferAttribute(grid.positions, 3));
  geometry2.setAttribute("normal", new Float32BufferAttribute(grid.normals, 3));
  geometry2.setAttribute("uv", new Float32BufferAttribute(grid.uvs, 2));
  geometry2.setAttribute("color", new Float32BufferAttribute(grid.colors, 3));
  geometry2.setIndex(grid.indices);
  return geometry2;
}
function meadowSurfaceHeight(level2, x, z) {
  if (!level2.terrain?.enabled) return GROUND_SURFACE_OFFSET;
  const b = level2.bounds, width = b.maxX - b.minX + terrainAsset$1.apronSize, depth = b.maxZ - b.minZ + terrainAsset$1.apronSize;
  const g = meadowGrid(level2, width, depth, (b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2);
  const interval2 = (values, value) => {
    let low = 0, high = values.length - 1;
    while (high - low > 1) {
      const middle = low + high >> 1;
      if (values[middle] <= value) low = middle;
      else high = middle;
    }
    return Math.min(values.length - 2, low);
  };
  const ix = interval2(g.xs, x), iz = interval2(g.zs, z);
  for (const triangle of g.cells[iz * g.nx + ix].triangles) {
    const [a, b2, c] = triangle.map((index) => index * 3), p = g.positions;
    const denominator = (p[b2 + 2] - p[c + 2]) * (p[a] - p[c]) + (p[c] - p[b2]) * (p[a + 2] - p[c + 2]);
    const u = ((p[b2 + 2] - p[c + 2]) * (x - p[c]) + (p[c] - p[b2]) * (z - p[c + 2])) / denominator;
    const v2 = ((p[c + 2] - p[a + 2]) * (x - p[c]) + (p[a] - p[c]) * (z - p[c + 2])) / denominator;
    if (u >= -1e-5 && v2 >= -1e-5 && u + v2 <= 1 + 1e-5) return u * p[a + 1] + v2 * p[b2 + 1] + (1 - u - v2) * p[c + 1];
  }
  return groundHeight(level2, x, z) + GROUND_SURFACE_OFFSET;
}
function alignAnimalToTerrain(pose, animal, level2) {
  if (!level2.terrain?.enabled) return;
  const scale = Math.abs(pose.scale.x), cow2 = animal.type === "cow";
  const side = (cow2 ? 0.3225 : 0.22) * scale;
  const front = (cow2 ? 0.4125 : 0.22) * scale;
  const back = (cow2 ? -0.440625 : -0.24) * scale;
  const heading = pose.rotation.y, sine = Math.sin(heading), cosine = Math.cos(heading);
  const sample = (x, z) => terrainHeight(level2, animal.x + cosine * x + sine * z, animal.z - sine * x + cosine * z);
  const left = (sample(-side, front) + sample(-side, back)) / 2;
  const right = (sample(side, front) + sample(side, back)) / 2;
  const ahead = (sample(-side, front) + sample(side, front)) / 2;
  const behind = (sample(-side, back) + sample(side, back)) / 2;
  pose.rotation.order = "YXZ";
  pose.rotation.x += -Math.atan2(ahead - behind, front - back);
  pose.rotation.z += Math.atan2(right - left, side * 2);
  pose.position.y = (left + right) / 2;
}
function drapeGroundGuide(mesh2, level2, rootHeight) {
  if (!level2.terrain?.enabled) return;
  const position = mesh2.geometry.attributes.position;
  const state = mesh2.userData.groundGuide ||= {
    authored: position.array.slice(),
    point: new Vector3()
  };
  mesh2.updateWorldMatrix(true, false);
  for (let i = 0; i < position.count; i++) {
    state.point.fromArray(state.authored, i * 3).applyMatrix4(mesh2.matrixWorld);
    const clearance = state.point.y - rootHeight;
    state.point.y = terrainHeight(level2, state.point.x, state.point.z) + clearance;
    mesh2.worldToLocal(state.point);
    position.setXYZ(i, state.point.x, state.point.y, state.point.z);
  }
  position.needsUpdate = true;
}
function alignGroundProp(group, height, x, z) {
  group.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), surfaceNormal(height, x, z));
}
const { riverRock: rock, wake } = asset$2;
const clamp$3 = (v2) => Math.max(0, Math.min(1, v2));
const cross$2 = (a, b, c) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
function roll(seed, salt) {
  let n = (seed ^ Math.imul(salt, 2654435769)) >>> 0;
  n = Math.imul(n ^ n >>> 16, 569420461);
  return ((n ^ n >>> 15) >>> 0) / 4294967296;
}
function triangles(geometry2) {
  const p = geometry2.attributes.position, index = geometry2.index, result = [];
  for (let i = 0; i < (index?.count ?? p.count); i += 3) {
    const t = [];
    for (let j = 0; j < 3; j++) {
      const k = index ? index.getX(i + j) : i + j;
      t.push({ x: p.getX(k), z: p.getZ(k) });
    }
    if (Math.abs(cross$2(...t)) > 1e-9) result.push(t);
  }
  return result;
}
function contains(tris, x, z) {
  const p = { x, z };
  return tris.some((t) => {
    const a = cross$2(t[0], t[1], p), b = cross$2(t[1], t[2], p), c = cross$2(t[2], t[0], p), epsilon = 2e-5 * Math.max(
      1,
      Math.hypot(t[1].x - t[0].x, t[1].z - t[0].z),
      Math.hypot(t[2].x - t[1].x, t[2].z - t[1].z),
      Math.hypot(t[0].x - t[2].x, t[0].z - t[2].z)
    );
    return a >= -epsilon && b >= -epsilon && c >= -epsilon || a <= epsilon && b <= epsilon && c <= epsilon;
  });
}
function tangent(river2, p) {
  const points = river2.points || [];
  let best = Infinity, result = { x: -Math.sin(river2.heading || 0), z: -Math.cos(river2.heading || 0) };
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
    if (l < 1e-8) continue;
    const t = clamp$3(((p.x - a.x) * dx + (p.z - a.z) * dz) / (l * l)), d = Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
    if (d < best) {
      best = d;
      result = { x: -dx / l, z: -dz / l };
    }
  }
  return result;
}
function bankSites(river2, tris) {
  const sites = [];
  for (const bridge2 of river2.bridges || [])
    for (const side of [-1, 1]) {
      const dx = Math.sin(bridge2.heading), dz = Math.cos(bridge2.heading), x = bridge2.x + side * dz * bridge2.width / 2, z = bridge2.z - side * dx * bridge2.width / 2, intervals = [];
      for (const t of tris) {
        const hits = [];
        for (let i = 0; i < 3; i++) {
          const a = t[i], b = t[(i + 1) % 3], ex = b.x - a.x, ez = b.z - a.z, den = dx * ez - dz * ex;
          if (Math.abs(den) < 1e-9) continue;
          const ax = a.x - x, az = a.z - z, u = (ax * dz - az * dx) / den, s = (ax * ez - az * ex) / den;
          if (u >= -1e-6 && u <= 1 + 1e-6) hits.push(s);
        }
        if (hits.length > 1) {
          const lo = Math.max(-bridge2.length / 2, Math.min(...hits)), hi = Math.min(bridge2.length / 2, Math.max(...hits));
          if (hi > lo + 1e-7) intervals.push([lo, hi]);
        }
      }
      intervals.sort((a, b) => a[0] - b[0]);
      const merged = [];
      for (const v2 of intervals) {
        const last2 = merged.at(-1);
        if (last2 && v2[0] <= last2[1] + 1e-5) last2[1] = Math.max(last2[1], v2[1]);
        else merged.push(v2.slice());
      }
      for (const v2 of merged)
        for (const s of v2) {
          if (Math.abs(s) >= bridge2.length / 2 - 1e-4) continue;
          const p = { x: x + dx * s, z: z + dz * s, kind: "footing", radius: wake.footingRadius };
          sites.push({ ...p, direction: tangent(river2, p) });
        }
    }
  return sites;
}
function clipToTriangle(poly, triangle) {
  const sign = Math.sign(cross$2(...triangle));
  for (let i = 0; i < 3 && poly.length; i++) {
    const a = triangle[i], b = triangle[(i + 1) % 3], next = [];
    for (let j = 0; j < poly.length; j++) {
      const p = poly[j], q = poly[(j + 1) % poly.length], dp = sign * cross$2(a, b, p), dq = sign * cross$2(a, b, q), inside = dp >= -1e-8;
      if (inside) next.push(p);
      if (inside !== dq >= -1e-8) {
        const t = dp / (dp - dq);
        next.push({
          x: p.x + (q.x - p.x) * t,
          z: p.z + (q.z - p.z) * t,
          u: p.u + (q.u - p.u) * t,
          v: p.v + (q.v - p.v) * t
        });
      }
    }
    poly = next;
  }
  return poly;
}
function wakeGeometry(sites, tris, y, heightAt) {
  const positions = [], uv = [];
  for (const s of sites) {
    const d = s.direction, nx = -d.z, nz = d.x, length = wake.length + s.radius * wake.radiusLength, width = wake.width + s.radius;
    const vertex = (along2, across, u, v2) => ({
      x: s.x + d.x * along2 + nx * across,
      z: s.z + d.z * along2 + nz * across,
      u,
      v: v2
    });
    const quad = [
      vertex(s.radius * wake.start, -s.radius * wake.startWidth, 0, 0),
      vertex(length, -width, 0, 1),
      vertex(length, width, 1, 1),
      vertex(s.radius * wake.start, s.radius * wake.startWidth, 1, 0)
    ];
    const minX = Math.min(...quad.map((p) => p.x)), maxX = Math.max(...quad.map((p) => p.x)), minZ = Math.min(...quad.map((p) => p.z)), maxZ = Math.max(...quad.map((p) => p.z));
    for (const t of tris) {
      if (t.every((p) => p.x < minX) || t.every((p) => p.x > maxX) || t.every((p) => p.z < minZ) || t.every((p) => p.z > maxZ))
        continue;
      const clipped = clipToTriangle(quad, t);
      for (let i = 1; i < clipped.length - 1; i++)
        for (const p of [clipped[0], clipped[i], clipped[i + 1]]) {
          positions.push(p.x, heightAt ? heightAt(p.x, p.z) + wake.verticalOffset : y, p.z);
          uv.push(p.u, p.v);
        }
    }
  }
  const geometry2 = new BufferGeometry();
  geometry2.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry2.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  return geometry2;
}
class WakeMaterial extends ShaderMaterial {
  constructor(parameters) {
    super(parameters);
    this.type = "FlockWakeMaterial";
  }
}
class RiverDetails {
  constructor(root, river2, seed = 0, vegetationSites = []) {
    this.root = new Group();
    this.root.name = "River rocks and wakes";
    this.root.position.copy(river2.mesh.position);
    this.root.rotation.copy(river2.mesh.rotation);
    this.root.scale.copy(river2.mesh.scale);
    root.add(this.root);
    const tris = triangles(river2.mesh.geometry), points = river2.points || [];
    this.sites = [];
    this.resources = [];
    if (!tris.length) return;
    const segments = [];
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length > 1e-6) {
        segments.push({ a, b, length, start: total });
        total += length;
      }
    }
    const count = Math.min(18, Math.max(1, Math.floor(total / 18)));
    for (let attempt = 0; attempt < count * 12 && this.sites.length < count; attempt++) {
      const i = attempt;
      const distance2 = roll(seed, i * 7 + 1) * total, segment = segments.find((s) => distance2 <= s.start + s.length);
      if (!segment) continue;
      const { a, b, length } = segment, t = (distance2 - segment.start) / length, dx = (b.x - a.x) / length, dz = (b.z - a.z) / length, lateral = (roll(seed, i * 7 + 2) - 0.5) * river2.width, radius = rock.size[0] + roll(seed, i * 7 + 3) * rock.size[1], x = a.x + (b.x - a.x) * t - dz * lateral, z = a.z + (b.z - a.z) * t + dx * lateral;
      if ((river2.bridges || []).some((bridge2) => {
        const heading = bridge2.heading ?? 0;
        const px = x - bridge2.x, pz = z - bridge2.z;
        const along2 = px * Math.sin(heading) + pz * Math.cos(heading);
        const across = px * Math.cos(heading) - pz * Math.sin(heading);
        return Math.abs(along2) < bridge2.length / 2 + radius + 0.5 && Math.abs(across) < bridge2.width / 2 + radius + 0.5;
      }))
        continue;
      if (!Array.from(
        { length: 12 },
        (_, k) => contains(tris, x + Math.cos(k * Math.PI / 6) * radius, z + Math.sin(k * Math.PI / 6) * radius)
      ).every(Boolean))
        continue;
      if (this.sites.some((p) => Math.hypot(p.x - x, p.z - z) < p.radius + radius + 0.25)) continue;
      this.sites.push({
        x,
        z,
        radius,
        direction: { x: -dx, z: -dz },
        kind: "rock",
        rotation: roll(seed, i * 7 + 4) * Math.PI * 2
      });
    }
    const y = river2.mesh.geometry.attributes.position.getY(0), rocks = this.sites.length;
    if (rocks) {
      const geometry3 = new IcosahedronGeometry(...rock.geometry), material3 = new MeshStandardMaterial(rock.material), mesh2 = new InstancedMesh(geometry3, material3, rocks), pose = new Object3D();
      mesh2.name = "Seeded river rocks";
      mesh2.userData.staticEnvironment = true;
      for (let i = 0; i < rocks; i++) {
        const p = this.sites[i];
        pose.position.set(p.x, (river2.heightAt?.(p.x, p.z) ?? y) + rock.verticalOffset, p.z);
        pose.rotation.set(rock.tilt[0], p.rotation, rock.tilt[1]);
        pose.scale.set(p.radius, p.radius * rock.scaleY, p.radius * rock.scaleZ);
        pose.updateMatrix();
        mesh2.setMatrixAt(i, pose.matrix);
      }
      mesh2.castShadow = true;
      mesh2.receiveShadow = true;
      this.root.add(mesh2);
      this.resources.push(geometry3, material3);
    }
    this.sites.push(...bankSites(river2, tris));
    this.sites.push(
      ...vegetationSites.map((site) => ({ ...site, kind: "vegetation", direction: tangent(river2, site) }))
    );
    const geometry2 = wakeGeometry(this.sites, tris, y + wake.verticalOffset, river2.heightAt), material2 = new WakeMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      toneMapped: false,
      uniforms: {
        time: { value: 0 },
        strength: { value: wake.strength },
        speed: { value: 1 },
        wakeColor: { value: new Vector3(...wake.color) },
        wave: { value: new Vector4(wake.phaseAlong, wake.phaseAcross, wake.phaseSpeed, wake.crestShape) },
        fade: { value: new Vector2(wake.edgeFade, wake.startFade) }
      },
      vertexShader: "varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader: "varying vec2 vUv; uniform float time; uniform float strength; uniform float speed; uniform vec3 wakeColor; uniform vec4 wave; uniform vec2 fade; void main(){float edge=abs(vUv.x-.5)*2.; float phase=vUv.y*wave.x-edge*wave.y-time*speed*wave.z; float crest=pow(max(0.,sin(phase)),wave.w); float alpha=crest*(1.-vUv.y)*(1.-smoothstep(fade.x,1.,edge))*smoothstep(0.,fade.y,vUv.y)*strength; gl_FragColor=vec4(wakeColor,alpha); }"
    });
    this.wakes = new Mesh(geometry2, material2);
    this.wakes.name = "Rock and footing wakes";
    this.root.add(this.wakes);
    this.resources.push(geometry2, material2);
  }
  update(dt, activity, currentSpeed = asset$2.flow.speed) {
    if (!this.wakes) return;
    const u = this.wakes.material.uniforms;
    const speedRatio = Math.max(0, currentSpeed) / asset$2.flow.speed;
    u.time.value += dt * speedRatio;
    u.strength.value = (wake.strength + activity * wake.weatherStrength) * Math.min(wake.speedCap, wake.speedBaseline + speedRatio * wake.speedStrength);
    u.speed.value = 1;
  }
  dispose() {
    this.root.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
    });
    this.root.removeFromParent();
    for (const r of this.resources) r.dispose();
    this.resources.length = 0;
  }
}
const SETTINGS = resolveConfig(presentationSettings, "presentation", CONFIG_CONTRACTS.presentation).waterVegetation;
const CLUMP_RADIUS = 0.28;
const { grass: grassModel, reed, head, rootDepth } = asset$2.vegetation;
function randomSequence(seed) {
  let state = (seed ^ 1994698129) >>> 0;
  return () => {
    state = state + 1831565813 >>> 0;
    let value = Math.imul(state ^ state >>> 15, state | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}
const cross$1 = (a, b, c) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
const pointKey = (point) => `${Math.round(point.x * 1e5)},${Math.round(point.z * 1e5)}`;
function waterSurface(geometry2) {
  const positions = geometry2.attributes.position;
  const index = geometry2.index;
  const triangles2 = [];
  const edges = /* @__PURE__ */ new Map();
  let area = 0;
  for (let offset = 0; offset < (index?.count ?? positions.count); offset += 3) {
    const points = Array.from({ length: 3 }, (_, vertex) => {
      const i = index ? index.getX(offset + vertex) : offset + vertex;
      return { x: positions.getX(i), y: positions.getY(i), z: positions.getZ(i) };
    });
    const triangleArea = Math.abs(cross$1(...points)) / 2;
    if (triangleArea < 1e-8) continue;
    area += triangleArea;
    triangles2.push({ points, endArea: area });
    for (let i = 0; i < 3; i++) {
      const a = points[i], b = points[(i + 1) % 3];
      const key = [pointKey(a), pointKey(b)].sort().join("|");
      const previous = edges.get(key);
      if (previous) previous.count++;
      else edges.set(key, { a, b, count: 1 });
    }
  }
  return { triangles: triangles2, area, banks: [...edges.values()].filter((edge) => edge.count === 1) };
}
function distanceToEdge(point, edge) {
  const dx = edge.b.x - edge.a.x, dz = edge.b.z - edge.a.z;
  const lengthSquared = dx * dx + dz * dz;
  const t = Math.max(0, Math.min(1, ((point.x - edge.a.x) * dx + (point.z - edge.a.z) * dz) / lengthSquared));
  return Math.hypot(point.x - edge.a.x - dx * t, point.z - edge.a.z - dz * t);
}
function clearOfBridge(point, bridge2) {
  const heading = bridge2.heading ?? 0;
  const dx = point.x - bridge2.x, dz = point.z - bridge2.z;
  const along2 = dx * Math.sin(heading) + dz * Math.cos(heading);
  const across = dx * Math.cos(heading) - dz * Math.sin(heading);
  return Math.abs(along2) > bridge2.length / 2 + CLUMP_RADIUS + 0.6 || Math.abs(across) > bridge2.width / 2 + CLUMP_RADIUS + 0.6;
}
function waterVegetationSites(geometry2, seed, bridges = []) {
  const random = randomSequence(seed);
  if (random() >= SETTINGS.bodyChance) return [];
  const { triangles: triangles2, banks, area } = waterSurface(geometry2);
  if (!triangles2.length || !banks.length) return [];
  const count = Math.min(SETTINGS.maximumClumps, Math.max(3, Math.ceil(area / SETTINGS.areaPerClump)));
  const sites = [];
  for (let attempt = 0; attempt < count * 60 && sites.length < count; attempt++) {
    const choice = random() * area;
    const {
      points: [a, b, c]
    } = triangles2.find((triangle) => choice <= triangle.endArea) ?? triangles2.at(-1);
    const u = Math.sqrt(random()), v2 = random();
    const point = {
      x: a.x * (1 - u) + b.x * u * (1 - v2) + c.x * u * v2,
      y: a.y * (1 - u) + b.y * u * (1 - v2) + c.y * u * v2,
      z: a.z * (1 - u) + b.z * u * (1 - v2) + c.z * u * v2
    };
    const edgeDistance = Math.min(...banks.map((edge) => distanceToEdge(point, edge)));
    if (edgeDistance < CLUMP_RADIUS) continue;
    const reed2 = random() < 0.55;
    const baseline = reed2 ? 0.06 : SETTINGS.grassInteriorAcceptance;
    const acceptance = baseline + (1 - baseline) * Math.exp(-(edgeDistance - CLUMP_RADIUS) / SETTINGS.edgeFalloffMeters);
    if (random() > acceptance || !bridges.every((bridge2) => clearOfBridge(point, bridge2))) continue;
    if (sites.some((site) => Math.hypot(point.x - site.x, point.z - site.z) < CLUMP_RADIUS * 3)) continue;
    sites.push({
      ...point,
      radius: CLUMP_RADIUS,
      edgeDistance,
      reed: reed2,
      rotation: random() * Math.PI * 2,
      scale: 0.8 + random() * 0.4
    });
  }
  return sites;
}
class WaterVegetation {
  constructor(parent, water, seed) {
    this.root = new Group();
    this.root.name = "Standing water grass and reeds";
    this.root.position.copy(water.mesh.position);
    this.root.rotation.copy(water.mesh.rotation);
    this.root.scale.copy(water.mesh.scale);
    parent.add(this.root);
    this.sites = waterVegetationSites(water.mesh.geometry, seed, water.bridges);
    this.meshes = [];
    if (!this.sites.length) return;
    const grass2 = [], stems = [], bentStems = [], heads = [];
    const detailRandom = randomSequence(seed ^ 1668052333);
    for (const [clump2, site] of this.sites.entries()) {
      site.bladeCount = oddBladeCount(detailRandom);
      for (let blade2 = 0; blade2 < site.bladeCount; blade2++) {
        const angle = site.rotation + blade2 * Math.PI * 2 / site.bladeCount;
        const spread = blade2 === 0 ? 0 : site.reed ? reed.bladeSpread[0] + detailRandom() * reed.bladeSpread[1] : grassModel.bladeSpread[0] + detailRandom() * grassModel.bladeSpread[1];
        const height = (site.reed ? SETTINGS.reedHeight : SETTINGS.grassHeight) * site.scale * plantBladeHeight(detailRandom);
        const x = site.x + Math.cos(angle) * spread, z = site.z + Math.sin(angle) * spread;
        const pose = { clump: clump2, x, z, y: site.y - rootDepth + height / 2, height, angle };
        if (site.reed) {
          const bent = (clump2 + blade2) % reed.curvedInterval === 0;
          const direction = tangent(water, site);
          const flowAngle = Math.atan2(direction.x, direction.z);
          if (bent) bentStems.push({ ...pose, angle: flowAngle });
          else stems.push(pose);
          if (blade2 % 2 === 0)
            heads.push({
              ...pose,
              x: x + (bent ? direction.x * reed.curveReach : 0),
              z: z + (bent ? direction.z * reed.curveReach : 0),
              y: site.y - rootDepth + height,
              height: head.height * site.scale,
              angle: bent ? flowAngle : angle,
              tilt: bent ? Math.atan(reed.curveReach * 2 / height) : 0
            });
        } else grass2.push(pose);
      }
    }
    this.addBatch(grass2, new ConeGeometry(...grassModel.geometry), grassModel.color);
    this.addBatch(stems, new CylinderGeometry(...reed.geometry), reed.color);
    const curved = new CylinderGeometry(...reed.curvedGeometry);
    const positions = curved.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const t = positions.getY(i) + 0.5;
      positions.setZ(i, positions.getZ(i) + reed.curveReach * t * t);
    }
    curved.computeVertexNormals();
    this.addBatch(bentStems, curved, reed.color);
    this.addBatch(heads, new CylinderGeometry(...head.geometry), head.color);
  }
  addBatch(poses, geometry2, color) {
    if (!poses.length) {
      geometry2.dispose();
      return;
    }
    const material2 = new MeshStandardMaterial({ color, roughness: 1 });
    const mesh2 = new InstancedMesh(geometry2, material2, poses.length);
    const transform = new Object3D();
    mesh2.userData.shadowGroups = poses.map((pose) => pose.clump);
    poses.forEach((pose, index) => {
      transform.position.set(pose.x, pose.y, pose.z);
      transform.rotation.set(pose.tilt || 0, pose.angle, 0, "YXZ");
      transform.scale.set(1, pose.height, 1);
      transform.updateMatrix();
      mesh2.setMatrixAt(index, transform.matrix);
    });
    mesh2.castShadow = mesh2.receiveShadow = false;
    mesh2.computeBoundingSphere();
    this.root.add(mesh2);
    this.meshes.push(mesh2);
  }
  dispose() {
    this.root.removeFromParent();
    for (const mesh2 of this.meshes) {
      mesh2.dispose();
      mesh2.geometry.dispose();
      mesh2.material.dispose();
    }
    this.meshes.length = 0;
    this.root.clear();
  }
}
const { segments: SEGMENTS, rings: RINGS, growthSteps: GROWTH_STEPS } = asset$2.puddle.pool;
class HorizontalPoolGeometry extends BufferGeometry {
  constructor({ x, z, radius, height, groundHeight: groundHeight2 }) {
    super();
    this.site = { x, z, radius, height };
    this.groundHeight = groundHeight2;
    this.growth = -1;
    this.samples = new Float64Array((1 + SEGMENTS * RINGS) * 3);
    this.triangles = [];
    for (let ring = 0; ring < RINGS; ring++)
      for (let sector = 0; sector < SEGMENTS; sector++) {
        const next = (sector + 1) % SEGMENTS;
        const outer = 1 + ring * SEGMENTS, inner = outer - SEGMENTS;
        if (!ring) this.triangles.push(0, outer + sector, outer + next);
        else
          this.triangles.push(inner + sector, outer + sector, outer + next, inner + sector, outer + next, inner + next);
      }
    const positions = new Float32Array(this.triangles.length * 6);
    this.setAttribute("position", new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage));
    this.corners = Array.from({ length: 4 }, () => ({ x: 0, z: 0 }));
    this.boundingSphere = new Sphere(new Vector3(), radius);
    this.setDrawRange(0, 0);
  }
  setGrowth(fraction) {
    const growth = Math.floor(Math.max(0, Math.min(1, fraction)) * GROWTH_STEPS) / GROWTH_STEPS;
    if (growth === this.growth) return;
    this.growth = growth;
    if (!growth) {
      this.setDrawRange(0, 0);
      return;
    }
    const { x, z, radius, height } = this.site, samples = this.samples;
    const size = radius * Math.sqrt(growth);
    const sample = (index, px, pz) => {
      samples[index * 3] = px;
      samples[index * 3 + 1] = pz;
      samples[index * 3 + 2] = this.groundHeight(x + px, z + pz) - height;
    };
    sample(0, 0, 0);
    for (let ring = 1; ring <= RINGS; ring++)
      for (let sector = 0; sector < SEGMENTS; sector++) {
        const angle = sector * Math.PI * 2 / SEGMENTS, distance2 = size * ring / RINGS;
        sample(
          1 + (ring - 1) * SEGMENTS + sector,
          Math.cos(angle) * distance2,
          Math.sin(angle) * distance2 * asset$2.puddle.flattening
        );
      }
    const positions = this.attributes.position.array, corners = this.corners;
    let written = 0;
    for (let i = 0; i < this.triangles.length; i += 3) {
      let count = 0;
      for (let edge = 0; edge < 3; edge++) {
        const a = this.triangles[i + edge] * 3, b = this.triangles[i + (edge + 1) % 3] * 3;
        const wetA = samples[a + 2] <= 0, wetB = samples[b + 2] <= 0;
        if (wetA) {
          corners[count].x = samples[a];
          corners[count++].z = samples[a + 1];
        }
        if (wetA !== wetB) {
          let wet = wetA ? 0 : 1, dry = 1 - wet;
          for (let iteration = 0; iteration < 12; iteration++) {
            const t = (wet + dry) / 2;
            const px = samples[a] + (samples[b] - samples[a]) * t;
            const pz = samples[a + 1] + (samples[b + 1] - samples[a + 1]) * t;
            if (this.groundHeight(x + px, z + pz) <= height) wet = t;
            else dry = t;
          }
          corners[count].x = samples[a] + (samples[b] - samples[a]) * wet;
          corners[count++].z = samples[a + 1] + (samples[b + 1] - samples[a + 1]) * wet;
        }
      }
      for (let corner = 1; corner + 1 < count; corner++)
        for (let vertex = 0; vertex < 3; vertex++) {
          const index = vertex === 0 ? 0 : vertex === 1 ? corner : corner + 1;
          positions[written++] = corners[index].x;
          positions[written++] = 0;
          positions[written++] = corners[index].z;
        }
    }
    this.setDrawRange(0, written / 3);
    this.attributes.position.needsUpdate = true;
  }
  /** Match splashes to the drawn triangles, including dry shoreline cutouts. */
  contains(x, z) {
    const positions = this.attributes.position.array;
    for (let i = 0; i < this.drawRange.count * 3; i += 9) {
      const area = (positions[i + 3] - positions[i]) * (positions[i + 8] - positions[i + 2]) - (positions[i + 6] - positions[i]) * (positions[i + 5] - positions[i + 2]);
      if (Math.abs(area) < 1e-10) continue;
      let positive = false, negative = false;
      for (let edge = 0; edge < 3; edge++) {
        const a = i + edge * 3, b = i + (edge + 1) % 3 * 3;
        const cross2 = (positions[b] - positions[a]) * (z - positions[a + 2]) - (positions[b + 2] - positions[a + 2]) * (x - positions[a]);
        positive ||= cross2 > 1e-8;
        negative ||= cross2 < -1e-8;
      }
      if (!(positive && negative)) return true;
    }
    return false;
  }
}
const { flow, puddle: puddleAsset, splash, wetness } = asset$2;
const clamp$2 = (v2, a = 0, b = 1) => Math.max(a, Math.min(b, v2));
function waterWeatherActivity(weather2 = {}) {
  return clamp$2(
    clamp$2((weather2.cloudCoverage ?? 0.22) - 0.22) / 0.63 * 0.3 + clamp$2(1 - (weather2.daylight ?? 1)) * 0.2 + (weather2.type === "rain" ? clamp$2(weather2.rainIntensity ?? weather2.intensity ?? 0) : 0) * 0.35 + clamp$2(weather2.severity ?? 0) * 0.4 + clamp$2((weather2.windIntensity ?? 0.12) - 0.12) * 0.05
  );
}
function puddleGrowthSeconds(level2) {
  const journey = Math.max(0, ...(level2.routes || []).map((r) => Number.isFinite(r.length) ? r.length : 0));
  return clamp$2(journey / 2 + deliveryCountdownSeconds(level2), 45, 240);
}
function puddleRoll(seed, salt) {
  let n = ((seed || 0) ^ Math.imul(salt, 2654435769)) >>> 0;
  n = Math.imul(n ^ n >>> 16, 569420461);
  n = Math.imul(n ^ n >>> 15, 1935289751);
  return ((n ^ n >>> 15) >>> 0) / 4294967296;
}
const flat = (p) => p?.position ? { x: p.position.x, z: p.position.z } : p;
const GRASS_WET = new Color(wetness.grassColor), PATH_WET = new Color(wetness.pathColor);
function segmentDistance$1(p, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, t = clamp$2(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
}
function safePuddleSite(level2, p) {
  if (!canOccupy(level2, p.x, p.z, 0.4)) return false;
  if (level2.terrain?.enabled && (level2.roads || []).some(
    (road2) => road2.points.some((a, i) => i && segmentDistance$1(p, road2.points[i - 1], a) < road2.width / 2 + 0.7)
  ))
    return false;
  for (const river2 of level2.rivers || []) {
    if (river2.points.some((a, i) => i && segmentDistance$1(p, river2.points[i - 1], a) < river2.width / 2 + 0.8))
      return false;
    for (const b of river2.bridges || []) {
      const dx = p.x - b.x, dz = p.z - b.z, along2 = dx * Math.sin(b.heading) + dz * Math.cos(b.heading), across = dx * Math.cos(b.heading) - dz * Math.sin(b.heading);
      if (Math.abs(along2) < b.length / 2 + 0.45 && Math.abs(across) < b.width / 2 + 0.45) return false;
    }
  }
  return true;
}
function flowTexture() {
  const profile2 = flow.texture;
  const n = profile2.size, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4, u = x / (n - 1), v2 = y / (n - 1), tau2 = Math.PI * 2;
      const bend = profile2.primaryBends[0] * Math.sin(u * tau2 * 2) + profile2.primaryBends[1] * Math.sin((u * 3 + v2 * 2) * tau2);
      const wave = Math.sin(tau2 * (v2 * profile2.primaryPeriod + bend)), secondary = Math.sin(
        tau2 * (v2 * profile2.secondaryPeriod - u * 3 + profile2.secondaryBend * Math.sin((u + v2) * tau2 * 2))
      );
      const gaps = Math.pow(0.5 + 0.5 * Math.sin(tau2 * (u * 5 + v2 * 3)), 2);
      const fineGaps = 0.5 + 0.5 * Math.sin(tau2 * (u * 7 - v2 * 2));
      const crest = clamp$2(
        Math.pow(Math.max(0, wave), profile2.crestPowers[0]) * (profile2.gapRange[0] + profile2.gapRange[1] * gaps) * profile2.crestGains[0] + Math.pow(Math.max(0, secondary), profile2.crestPowers[1]) * fineGaps * profile2.crestGains[1]
      );
      const edge = Math.abs(u <= 0.5 ? u : u - 1), bank = 1 - clamp$2((edge - profile2.bankStart) / profile2.bankFade);
      data[i] = profile2.color[0];
      data[i + 1] = profile2.color[1];
      data[i + 2] = profile2.color[2];
      data[i + 3] = Math.round(255 * crest * bank);
    }
  const t = new DataTexture(data, n, n);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(...profile2.baseRepeat);
  t.magFilter = t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}
function flowGeometry(river2, source2) {
  const points = river2.points.filter((p, i, all) => !i || Math.hypot(p.x - all[i - 1].x, p.z - all[i - 1].z) > 1e-6);
  if (points.length < 2) return source2.clone();
  const positions = [], uvs = [], indices = [], half = (river2.width || flow.fallbackWidth) / 2, y = source2.attributes.position.getY(0), normals = [];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x, dz = points[i].z - points[i - 1].z, length = Math.hypot(dx, dz);
    normals.push({ x: -dz / length, z: dx / length });
  }
  let along2 = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i], a = normals[Math.max(0, i - 1)], b = normals[Math.min(normals.length - 1, i)];
    if (i) along2 += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z);
    const nx = (a.x + b.x) * 0.5, nz = (a.z + b.z) * 0.5;
    for (const side of [-1, 0, 1]) {
      const x = p.x + nx * half * side, z = p.z + nz * half * side;
      positions.push(x, river2.heightAt?.(x, z) ?? y, z);
      uvs.push(side * 0.5, along2 / flow.uvLength);
    }
    if (i) {
      const j = (i - 1) * 3, k = i * 3;
      indices.push(j, j + 1, k + 1, j, k + 1, k, j + 1, j + 2, k + 2, j + 1, k + 2, k + 1);
    }
  }
  const geometry2 = new BufferGeometry();
  geometry2.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry2.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry2.setIndex(indices);
  return geometry2;
}
class WaterEffects {
  constructor(scene, { maxSplashes = 12, maxPuddles = 8 } = {}) {
    this.scene = scene;
    this.root = new Group();
    this.root.name = "Water and wetness effects";
    scene.add(this.root);
    this.maxSplashes = Math.max(0, maxSplashes | 0);
    this.maxPuddles = Math.max(0, maxPuddles | 0);
    this.elapsed = 0;
    this.wetness = 0;
    this.level = null;
    this.flowMap = flowTexture();
    this.flowMaterial = new MeshBasicMaterial({
      ...flow.material,
      map: this.flowMap,
      side: DoubleSide
    });
    this.splashGeometry = new TorusGeometry(...splash.geometry);
    this.waterVegetation = [];
    this.riverDetails = [];
    this.waterActivity = 0;
    this.splashes = [];
    this.puddles = [];
    this.materialSnapshots = [];
    this.riverSnapshots = [];
    this.lastMoverPositions = /* @__PURE__ */ new Map();
    this.lastSplashAt = /* @__PURE__ */ new Map();
  }
  setLevel(level2, { grassMaterials = [], pathMaterials = [], waterMaterial = null, terrain: terrain2 = null, rivers = [], weather: weather2 = null } = {}) {
    this.restoreMaterials();
    this.clearEffects();
    this.level = level2;
    this.terrain = terrain2;
    this.rivers = rivers;
    this.wetness = 0;
    this.elapsed = 0;
    this.puddleGrowthDuration = puddleGrowthSeconds(level2);
    this.rainElapsed = 0;
    this.waterActivity = waterWeatherActivity(weather2 || {});
    this.lastMoverPositions.clear();
    this.lastSplashAt.clear();
    for (const [kind, materials] of [
      ["grass", grassMaterials],
      ["path", pathMaterials]
    ])
      for (const material2 of Array.isArray(materials) ? materials : [materials])
        if (material2?.color) {
          this.materialSnapshots.push({ material: material2, kind, color: material2.color.clone(), roughness: material2.roughness });
        }
    this.waterSnapshot = waterMaterial ? { material: waterMaterial, color: waterMaterial.color?.clone(), roughness: waterMaterial.roughness } : null;
    for (let riverIndex = 0; riverIndex < rivers.length; riverIndex++) {
      const river2 = rivers[riverIndex];
      if (!river2?.mesh) continue;
      const mesh2 = river2.mesh;
      const vegetation2 = new WaterVegetation(
        this.root,
        river2,
        (level2.seed ?? level2.index ?? 0) ^ Math.imul(riverIndex + 1, 7919)
      );
      this.waterVegetation.push(vegetation2);
      this.riverDetails.push(
        new RiverDetails(
          this.root,
          river2,
          (level2.seed ?? level2.index ?? 0) ^ Math.imul(riverIndex + 1, 7919),
          vegetation2.sites
        )
      );
      const map = this.flowMap.clone();
      map.repeat.set(...flow.texture.overlayRepeat);
      const material2 = this.flowMaterial.clone();
      material2.map = map;
      material2.userData.ownedFlowMap = map;
      const points = river2.points, geometry2 = points?.length > 1 ? flowGeometry(river2, mesh2.geometry) : mesh2.geometry.clone();
      const overlay = new Mesh(geometry2, material2);
      overlay.name = "River flow";
      overlay.position.copy(mesh2.position);
      overlay.position.y += flow.verticalOffset;
      overlay.rotation.copy(mesh2.rotation);
      overlay.scale.copy(mesh2.scale);
      overlay.frustumCulled = mesh2.frustumCulled;
      overlay.userData.flow = {
        heading: river2.heading || 0,
        speed: river2.flowSpeed ?? flow.speed,
        localUV: Boolean(points?.length > 1)
      };
      this.root.add(overlay);
    }
    for (let i = 0; i < this.maxSplashes; i++) {
      const material2 = new MeshBasicMaterial(splash.material);
      const mesh2 = new Mesh(this.splashGeometry, material2);
      mesh2.visible = false;
      mesh2.rotation.x = -Math.PI / 2;
      this.root.add(mesh2);
      this.splashes.push({ mesh: mesh2, material: material2, age: 1 });
    }
    const puddleGeometry = new CircleGeometry(...puddleAsset.geometry);
    this.puddleResources = { geometry: puddleGeometry };
    const seed = level2.seed ?? level2.index ?? 0, initialCount = puddleRoll(seed, 71) < 0.5 ? 0 : 1 + Math.floor(puddleRoll(seed, 72) * 3);
    for (const site of this.findPuddleSites()) {
      const pool = level2.terrain?.enabled ? new HorizontalPoolGeometry({ ...site, groundHeight: (x, z) => meadowSurfaceHeight(level2, x, z) }) : null;
      if (pool) {
        pool.setGrowth(1);
        if (!pool.drawRange.count) {
          pool.dispose();
          continue;
        }
      }
      const material2 = new MeshBasicMaterial({
        ...puddleAsset.material,
        side: DoubleSide
      });
      const mesh2 = new Mesh(pool || puddleGeometry, material2);
      if (!pool) mesh2.rotation.x = -Math.PI / 2;
      mesh2.visible = false;
      mesh2.position.set(
        site.x,
        site.height ?? terrainHeight(level2, site.x, site.z) + puddleAsset.verticalOffset,
        site.z
      );
      this.root.add(mesh2);
      const puddle2 = {
        mesh: mesh2,
        material: material2,
        pool,
        depth: 0,
        site,
        initialDepth: this.puddles.length < initialCount ? 0.1 + puddleRoll(seed, 80 + this.puddles.length) * 0.1 : 0
      };
      this.puddles.push(puddle2);
      this.applyPuddleAppearance(puddle2);
    }
    if (weather2) {
      this.wetness = weather2.kind === "storm" ? 0.6 : weather2.kind === "heavy-rain" ? 0.35 : weather2.type === "rain" ? 0.03 : 0;
      for (const p of this.puddles) {
        p.depth = weather2.type === "rain" ? p.initialDepth : 0;
        this.applyPuddleAppearance(p);
      }
      this.applySurfaceWeather(weather2);
    }
  }
  findPuddleSites() {
    const level2 = this.level, b = level2.bounds, sites = [], w = b.maxX - b.minX, d = b.maxZ - b.minZ, seed = level2.seed ?? level2.index ?? 0;
    const add = (p, radius) => {
      const { x, z } = p;
      const pooling = poolingSite(level2, x, z, radius);
      if (!pooling.eligible) return false;
      const footprint = Array.from({ length: 48 }, (_, j) => {
        const ring = 1 + Math.floor(j / 16), angle = j % 16 * Math.PI / 8;
        return {
          x: x + Math.cos(angle) * radius * ring / 3,
          z: z + Math.sin(angle) * radius * puddleAsset.flattening * ring / 3
        };
      });
      if (!safePuddleSite(level2, p) || footprint.some((edge) => !safePuddleSite(level2, edge)) || sites.some((s) => Math.hypot(s.x - x, s.z - z) < s.radius + radius + 0.3))
        return false;
      let minimum = meadowSurfaceHeight(level2, x, z);
      if (level2.terrain?.enabled)
        for (let ring = 1; ring <= 8; ring++)
          for (let sector = 0; sector < 32; sector++) {
            const angle = sector * Math.PI / 16, distance2 = radius * ring / 8;
            minimum = Math.min(
              minimum,
              meadowSurfaceHeight(level2, x + Math.cos(angle) * distance2, z + Math.sin(angle) * distance2 * 0.62)
            );
          }
      sites.push({ ...p, radius, ...level2.terrain?.enabled ? { height: minimum + 8e-3 } : {} });
      return true;
    };
    const routes = (level2.routes || []).filter((r) => r.points?.length > 1);
    for (let slot = 0; slot < this.maxPuddles && routes.length; slot++) {
      const route = routes[slot % routes.length], points = route.points;
      const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.z - points[i].z)), total = lengths.reduce((a, v2) => a + v2, 0);
      const radius = 1.35 + puddleRoll(seed, 150 + slot) * 0.69, progress = slot / Math.max(1, this.maxPuddles - 1);
      for (let attempt = 0; attempt < (level2.terrain?.enabled ? 196 : 35); attempt++) {
        let remaining = clamp$2(progress + (attempt < 7 ? 0 : (Math.ceil((attempt - 6) / 7) % 2 ? 1 : -1) * 0.035)) * total, index = 0;
        while (index < lengths.length - 1 && remaining > lengths[index]) remaining -= lengths[index++];
        const a = points[index], next = points[index + 1], length = lengths[index] || 1, t = clamp$2(remaining / length);
        const lateral = (level2.terrain?.enabled ? [0, 5.5, -5.5, 6.5, -6.5, 8, -8] : [0, 2.5, -2.5, 4, -4, 6, -6])[attempt % 7] * (puddleRoll(seed, 200 + slot) < 0.5 ? -1 : 1);
        const p = {
          x: a.x + (next.x - a.x) * t - (next.z - a.z) / length * lateral,
          z: a.z + (next.z - a.z) * t + (next.x - a.x) / length * lateral
        };
        if (add(p, radius)) break;
      }
    }
    if (level2.terrain?.enabled)
      for (const route of routes)
        for (let segment = 1; segment < route.points.length && sites.length < this.maxPuddles; segment++) {
          const a = route.points[segment - 1], b2 = route.points[segment], dx = b2.x - a.x, dz = b2.z - a.z, length = Math.hypot(dx, dz);
          if (!length) continue;
          for (let along2 = 0; along2 < length && sites.length < this.maxPuddles; along2 += 1.5)
            for (const lateral of TERRAIN.poolSearchOffsets) {
              if (sites.length >= this.maxPuddles) break;
              add(
                {
                  x: a.x + dx * along2 / length - dz * lateral / length,
                  z: a.z + dz * along2 / length + dx * lateral / length
                },
                1.35
              );
            }
        }
    for (let i = 1; i < Math.max(100, this.maxPuddles * 80) && sites.length < this.maxPuddles; i++) {
      const x = b.minX + 2 + i * 0.61803398875 % 1 * Math.max(1, w - 4), z = b.minZ + 2 + i * 0.75487766625 % 1 * Math.max(1, d - 4);
      add({ x, z }, 1.35 + i * 37 % 70 / 100);
    }
    return sites;
  }
  applyPuddleAppearance(p) {
    const size = Math.sqrt(p.depth);
    if (p.pool) p.pool.setGrowth(p.depth);
    else p.mesh.scale.set(p.site.radius * size, p.site.radius * puddleAsset.flattening * size, 1);
    p.mesh.visible = p.depth > puddleAsset.visibilityDepth && (!p.pool || p.pool.drawRange.count > 0);
    p.material.opacity = p.mesh.visible ? puddleAsset.opacity[0] + p.depth * puddleAsset.opacity[1] : 0;
  }
  restoreMaterials() {
    for (const s of this.materialSnapshots) {
      s.material.color.copy(s.color);
      if (s.roughness !== void 0) s.material.roughness = s.roughness;
      s.color.dispose?.();
    }
    this.materialSnapshots = [];
    if (this.waterSnapshot) {
      const s = this.waterSnapshot;
      if (s.color && s.material.color) s.material.color.copy(s.color);
      if (s.roughness !== void 0) s.material.roughness = s.roughness;
      s.color?.dispose?.();
      this.waterSnapshot = null;
    }
  }
  clearEffects() {
    for (const vegetation2 of this.waterVegetation) vegetation2.dispose();
    this.waterVegetation = [];
    for (const detail of this.riverDetails) detail.dispose();
    this.riverDetails = [];
    for (const e of this.splashes) {
      this.root.remove(e.mesh);
      e.material.dispose();
    }
    for (const e of this.puddles) {
      this.root.remove(e.mesh);
      e.material.dispose();
      e.pool?.dispose();
    }
    this.splashes = [];
    this.puddles = [];
    if (this.puddleResources) {
      this.puddleResources.geometry.dispose();
      this.puddleResources = null;
    }
    for (const child of [...this.root.children])
      if (child.name === "River flow") {
        this.root.remove(child);
        child.material.userData.ownedFlowMap?.dispose();
        child.material.dispose();
        child.geometry.dispose();
      }
  }
  applySurfaceWeather(weather2 = {}) {
    weather2.type === "rain" ? clamp$2(weather2.rainIntensity ?? weather2.intensity ?? 0) : 0;
    for (const s of this.materialSnapshots) {
      const amount = this.wetness * (s.kind === "grass" ? wetness.grassBlend : wetness.pathBlend);
      s.material.color.copy(s.color).lerp(s.kind === "grass" ? GRASS_WET : PATH_WET, amount);
      if (s.roughness !== void 0)
        s.material.roughness = Math.max(
          wetness.surfaceMinRoughness,
          s.roughness - this.wetness * wetness.surfaceRoughnessReduction
        );
    }
    if (this.waterSnapshot) {
      const s = this.waterSnapshot;
      if (s.material.color && s.color)
        s.material.color.copy(s.color).multiplyScalar(1 - this.waterActivity * wetness.waterTintReduction);
      if (s.roughness !== void 0)
        s.material.roughness = clamp$2(
          s.roughness - this.waterActivity * wetness.waterRoughnessReduction,
          wetness.waterMinRoughness,
          1
        );
    }
  }
  update(dt, { weather: weather2 = {}, movers = [], paused = false } = {}) {
    if (!this.level || paused || !(dt > 0)) return;
    dt = Math.min(dt, 0.1);
    this.elapsed += dt;
    this.waterActivity += (waterWeatherActivity(weather2) - this.waterActivity) * (1 - Math.exp(-dt * 2));
    if (this.waterActivity < 1e-7) this.waterActivity = 0;
    const flowMultiplier = flow.sunMultiplier + this.waterActivity * flow.weatherMultiplier;
    for (let i = 0; i < this.riverDetails.length; i++) {
      const river2 = this.rivers[i];
      this.riverDetails[i].update(dt, this.waterActivity, (river2.flowSpeed ?? flow.speed) * flowMultiplier);
    }
    const rain = weather2.type === "rain" ? clamp$2(weather2.rainIntensity ?? weather2.intensity ?? 0) : 0;
    this.wetness = clamp$2(this.wetness + rain * dt * 0.012 - dt * (weather2.type === "sun" ? 4e-3 : 12e-4));
    this.applySurfaceWeather(weather2);
    for (const overlay of this.root.children)
      if (overlay.userData.flow) {
        const f = overlay.userData.flow, map = overlay.material.map, speed = dt * f.speed * flowMultiplier;
        map.offset.x = (map.offset.x + (f.localUV ? 0 : Math.sin(f.heading)) * speed) % 1;
        map.offset.y = (map.offset.y + (f.localUV ? 1 : Math.cos(f.heading)) * speed) % 1;
        overlay.material.opacity = flow.opacity[0] + this.waterActivity * flow.opacity[1] + (weather2.lightningFlash || 0) * flow.opacity[2];
      }
    if (rain > 0) this.rainElapsed += dt;
    for (const p of this.puddles) {
      p.depth = rain > 0 ? clamp$2(p.initialDepth + (1 - p.initialDepth) * this.rainElapsed / this.puddleGrowthDuration) : clamp$2(p.depth - dt * (weather2.type === "sun" ? 6e-3 : 8e-4));
      this.applyPuddleAppearance(p);
    }
    for (const mover of movers) {
      const pos = flat(mover);
      if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.z)) continue;
      const id = mover.id ?? mover.kind ?? "mover", prev = flat(mover.previousPosition) || (Number.isFinite(mover.previousX) ? { x: mover.previousX, z: mover.previousZ } : this.lastMoverPositions.get(id));
      const moved2 = prev && Math.hypot(pos.x - prev.x, pos.z - prev.z) > 8e-3;
      const puddle2 = this.puddles.find(
        (p) => p.mesh.visible && (pos.x - p.site.x) ** 2 / p.site.radius ** 2 + (pos.z - p.site.z) ** 2 / (p.site.radius * puddleAsset.flattening) ** 2 < p.depth && (!p.pool || p.pool.contains(pos.x - p.site.x, pos.z - p.site.z))
      );
      if (moved2 && puddle2 && safePuddleSite(this.level, pos) && this.elapsed - (this.lastSplashAt.get(id) || -10) > 0.22) {
        this.spawnSplash(pos, puddle2.pool ? puddle2.site.height : void 0);
        this.lastSplashAt.set(id, this.elapsed);
      }
      this.lastMoverPositions.set(id, { x: pos.x, z: pos.z });
    }
    for (const s of this.splashes) {
      if (s.age >= 1) continue;
      s.age = Math.min(1, s.age + dt * splash.fadeRate);
      s.mesh.scale.setScalar(splash.baseScale + s.age * splash.scaleGain);
      s.mesh.position.y = (s.waterHeight ?? terrainHeight(this.level, s.mesh.position.x, s.mesh.position.z)) + splash.yOffset + s.age * splash.yTravel;
      s.material.opacity = splash.material.opacity * (1 - s.age);
      if (s.age >= 1) s.mesh.visible = false;
    }
  }
  spawnSplash(pos, waterHeight) {
    const s = this.splashes.find((v2) => v2.age >= 1);
    if (!s) return;
    s.age = 0;
    s.waterHeight = waterHeight;
    s.mesh.position.set(pos.x, (waterHeight ?? terrainHeight(this.level, pos.x, pos.z)) + splash.spawnYOffset, pos.z);
    s.mesh.scale.setScalar(splash.spawnScale);
    s.mesh.visible = true;
  }
  dispose() {
    this.restoreMaterials();
    this.clearEffects();
    this.root.removeFromParent();
    this.flowMap.dispose();
    this.flowMaterial.dispose();
    this.splashGeometry.dispose();
    this.level = null;
    this.scene = null;
  }
}
const sphereSegments = [10, 8];
const roughness = 0.94;
const bird$1 = [{ "part": "body", "at": [0, 0.23, -0.015], "scale": [0.115, 0.14, 0.21], "color": "#667f82" }, { "part": "breast", "at": [0, 0.235, 0.11], "scale": [0.1, 0.115, 0.115], "color": "#c1c5b5" }, { "part": "head", "at": [0, 0.36, 0.155], "scale": [0.105, 0.11, 0.11], "color": "#728e8e" }, { "part": "beak", "at": [0, 0.345, 0.285], "scale": [0.034, 0.025, 0.075], "color": "#c49b56" }, { "part": "tail", "at": [0, 0.205, -0.25], "scale": [0.082, 0.035, 0.16], "color": "#4b656b", "tilt": -0.12 }, { "part": "eye", "at": [-0.089, 0.392, 0.211], "scale": [0.017, 0.019, 0.017], "color": "#151d21" }, { "part": "eye", "at": [0.089, 0.392, 0.211], "scale": [0.017, 0.019, 0.017], "color": "#151d21" }, { "part": "leg", "at": [-0.062, 0.072, 0.025], "scale": [0.014, 0.065, 0.014], "color": "#8c694d" }, { "part": "leg", "at": [0.062, 0.072, 0.025], "scale": [0.014, 0.065, 0.014], "color": "#8c694d" }, { "part": "foot", "at": [-0.062, 0.02, 0.06], "scale": [0.032, 0.02, 0.072], "color": "#8c694d" }, { "part": "foot", "at": [0.062, 0.02, 0.06], "scale": [0.032, 0.02, 0.072], "color": "#8c694d" }];
const squirrel$1 = [{ "part": "body", "at": [0, 0.31, 0], "scale": [0.2, 0.23, 0.32], "color": "#a97552" }, { "part": "head", "at": [0, 0.47, 0.2], "scale": [0.17, 0.17, 0.17], "color": "#bd8960" }, { "part": "tail", "at": [0, 0.48, -0.34], "scale": [0.2, 0.31, 0.19], "color": "#8e5b3e", "tilt": -0.48 }, { "part": "ear", "at": [-0.1, 0.62, 0.19], "scale": [0.055, 0.095, 0.045], "color": "#915b43" }, { "part": "ear", "at": [0.1, 0.62, 0.19], "scale": [0.055, 0.095, 0.045], "color": "#915b43" }, { "part": "paw", "at": [-0.14, 0.13, 0.13], "scale": [0.06, 0.1, 0.09], "color": "#74503b" }, { "part": "paw", "at": [0.14, 0.13, 0.13], "scale": [0.06, 0.1, 0.09], "color": "#74503b" }, { "part": "paw", "at": [-0.19, 0.12, -0.22], "scale": [0.085, 0.11, 0.13], "color": "#74503b" }, { "part": "paw", "at": [0.19, 0.12, -0.22], "scale": [0.085, 0.11, 0.13], "color": "#74503b" }, { "part": "eye", "at": [-0.105, 0.5, 0.33], "scale": [0.025, 0.03, 0.018], "color": "#171819" }, { "part": "eye", "at": [0.105, 0.5, 0.33], "scale": [0.025, 0.03, 0.018], "color": "#171819" }];
const rabbit$1 = [{ "part": "body", "at": [0, 0.31, -0.02], "scale": [0.25, 0.27, 0.34], "color": "#d6c7aa" }, { "part": "haunch", "at": [0, 0.25, -0.23], "scale": [0.23, 0.23, 0.22], "color": "#c4b08f" }, { "part": "head", "at": [0, 0.48, 0.25], "scale": [0.17, 0.17, 0.17], "color": "#e4d6bd" }, { "part": "ear", "at": [-0.09, 0.78, 0.25], "scale": [0.055, 0.27, 0.055], "color": "#b98278" }, { "part": "ear", "at": [0.09, 0.78, 0.25], "scale": [0.055, 0.27, 0.055], "color": "#b98278" }, { "part": "tail", "at": [0, 0.34, -0.4], "scale": [0.095, 0.1, 0.095], "color": "#f0e9dc" }, { "part": "paw", "at": [-0.15, 0.1, 0.2], "scale": [0.07, 0.1, 0.12], "color": "#b09b7c" }, { "part": "paw", "at": [0.15, 0.1, 0.2], "scale": [0.07, 0.1, 0.12], "color": "#b09b7c" }, { "part": "paw", "at": [-0.23, 0.1, -0.27], "scale": [0.095, 0.1, 0.18], "color": "#b09b7c" }, { "part": "paw", "at": [0.23, 0.1, -0.27], "scale": [0.095, 0.1, 0.18], "color": "#b09b7c" }, { "part": "eye", "at": [-0.12, 0.51, 0.36], "scale": [0.025, 0.03, 0.018], "color": "#211c19" }, { "part": "eye", "at": [0.12, 0.51, 0.36], "scale": [0.025, 0.03, 0.018], "color": "#211c19" }];
const birdWing$1 = { "pivot": [0.105, 0.28, 0], "pieces": [{ "at": [0.17, 0, -0.025], "scale": [0.18, 0.035, 0.13], "color": "#809b9b" }, { "at": [0.27, -4e-3, -0.09], "scale": [0.155, 0.026, 0.065], "color": "#66878b", "tilt": 0.12 }, { "at": [0.24, -5e-3, -0.15], "scale": [0.15, 0.024, 0.048], "color": "#58777e", "tilt": 0.14 }, { "at": [0.2, -6e-3, -0.195], "scale": [0.125, 0.022, 0.038], "color": "#4e6c75", "tilt": 0.16 }] };
const butterfly$2 = { "scale": 0.75, "roughness": 1, "body": { "color": "#65523f", "scale": [0.075, 0.06, 0.12] }, "wing": { "pivot": [0.054, 0.025, 0], "scale": [0.22, 0.025, 0.16] }, "colors": ["#f6da4f", "#f28a35", "#4d9eee", "#9962d9", "#ed79af"] };
const rigs = {
  sphereSegments,
  roughness,
  bird: bird$1,
  squirrel: squirrel$1,
  rabbit: rabbit$1,
  birdWing: birdWing$1,
  butterfly: butterfly$2
};
const bird = { "clips": { "wingFlap": { "frequency": 13, "bias": 0.18, "amplitude": 0.7, "foldYaw": 1.35, "foldRoll": -0.11 }, "peck": { "pitch": 0.76, "duration": 0.48, "exponent": 2, "recovery": 0.35, "recoveryJitter": 1.2 }, "hop": { "duration": 0.34, "lift": 0.17, "recovery": 0.3, "recoveryJitter": 0.9 }, "forage": { "duration": 5, "durationJitter": 7, "gestureDelay": 0.3, "gestureJitter": 1.2 }, "takeoff": { "spreadTime": 0.18, "pitch": -0.18, "duration": 0.75, "initialSpeed": 2.8, "speedGain": 2.4 }, "flight": { "pitch": -0.035, "cruiseAltitude": 2.6, "altitudeJitter": 0.8, "altitudeRate": 3, "duration": 3.5, "durationJitter": 3 }, "landing": { "foldRate": 4, "pitch": -0.12, "minDuration": 1.5, "distanceTimeScale": 2, "approachSpeed": 3.2, "travelExponent": 2 } } };
const rabbit = { "clips": { "hop": { "airborneFraction": 0.54, "frequency": 1.35, "height": 0.24, "baseHeight": 0.04, "crouch": 0.9, "pitch": -0.14, "pawLift": 0.08 } } };
const squirrel = { "clips": { "scurry": { "frequency": 1.7, "bounce": 0.1, "baseHeight": 0.12, "roll": 0.06 } } };
const butterfly$1 = { "clips": { "flutter": { "baseHeight": 3.2, "bobFrequency": 2, "bobAmplitude": 0.28, "flapFrequency": 18, "flapBias": 0.25, "flapAmplitude": 0.8 } } };
const quadruped = { "clips": { "walk": { "phase": [0, 3.141592653589793, 3.141592653589793, 0], "pawLift": 0.07, "fleeFrequency": 1.8, "driftFrequency": 1.2 } } };
const motion = {
  bird,
  rabbit,
  squirrel,
  butterfly: butterfly$1,
  quadruped
};
const unlock = { "sunOnlyThrough": { "value": 5, "_comment": "Public levels through this number always use sun, including explicit requests.", "min": 1, "max": 100 }, "rainLevel": { "value": 9, "_comment": "First public rain level and reliable light-rain fixture.", "min": 1, "max": 100 }, "heavyRainLevel": { "value": 16, "_comment": "First public heavy-rain level and reliable fixture.", "min": 1, "max": 100 }, "stormLevel": { "value": 24, "_comment": "First public storm level and reliable fixture.", "min": 1, "max": 100 } };
const selection = { "earlySunCutoff": { "value": 0.65, "_comment": "Sun cutoff before rain unlocks; remaining seeds select wind.", "min": 0, "max": 1 }, "rainCutoffs": { "value": [0.35, 0.5], "_comment": "Cumulative sun/wind cutoffs after rain unlocks; remainder is rain.", "min": 0, "max": 1 }, "heavyRainCutoffs": { "value": [0.25, 0.35, 0.65], "_comment": "Cumulative sun/wind/rain cutoffs after heavy rain unlocks.", "min": 0, "max": 1 }, "stormCutoffs": { "value": [0.2, 0.3, 0.5, 0.75], "_comment": "Cumulative sun/wind/rain/heavy-rain cutoffs after storms unlock.", "min": 0, "max": 1 } };
const presets$1 = { "sun": { "rainIntensity": { "value": 0, "_comment": "rainIntensity for the fixed sun preset, normalized from zero to one.", "min": 0, "max": 1 }, "windIntensity": { "value": 0.12, "_comment": "windIntensity for the fixed sun preset, normalized from zero to one.", "min": 0, "max": 1 }, "severity": { "value": 0, "_comment": "severity for the fixed sun preset, normalized from zero to one.", "min": 0, "max": 1 }, "cloudCoverage": { "value": 0.22, "_comment": "cloudCoverage for the fixed sun preset, normalized from zero to one.", "min": 0, "max": 1 }, "daylight": { "value": 1, "_comment": "daylight for the fixed sun preset, normalized from zero to one.", "min": 0, "max": 1 } }, "wind": { "rainIntensity": { "value": 0, "_comment": "rainIntensity for the fixed wind preset, normalized from zero to one.", "min": 0, "max": 1 }, "windIntensity": { "value": 0.6, "_comment": "windIntensity for the fixed wind preset, normalized from zero to one.", "min": 0, "max": 1 }, "severity": { "value": 0.3, "_comment": "severity for the fixed wind preset, normalized from zero to one.", "min": 0, "max": 1 }, "cloudCoverage": { "value": 0.4, "_comment": "cloudCoverage for the fixed wind preset, normalized from zero to one.", "min": 0, "max": 1 }, "daylight": { "value": 0.96, "_comment": "daylight for the fixed wind preset, normalized from zero to one.", "min": 0, "max": 1 } }, "rain": { "rainIntensity": { "value": 0.3, "_comment": "rainIntensity for the fixed rain preset, normalized from zero to one.", "min": 0, "max": 1 }, "windIntensity": { "value": 0.3, "_comment": "windIntensity for the fixed rain preset, normalized from zero to one.", "min": 0, "max": 1 }, "severity": { "value": 0.28, "_comment": "severity for the fixed rain preset, normalized from zero to one.", "min": 0, "max": 1 }, "cloudCoverage": { "value": 0.5, "_comment": "cloudCoverage for the fixed rain preset, normalized from zero to one.", "min": 0, "max": 1 }, "daylight": { "value": 0.94, "_comment": "daylight for the fixed rain preset, normalized from zero to one.", "min": 0, "max": 1 } }, "heavy-rain": { "rainIntensity": { "value": 0.65, "_comment": "rainIntensity for the fixed heavy-rain preset, normalized from zero to one.", "min": 0, "max": 1 }, "windIntensity": { "value": 0.55, "_comment": "windIntensity for the fixed heavy-rain preset, normalized from zero to one.", "min": 0, "max": 1 }, "severity": { "value": 0.6, "_comment": "severity for the fixed heavy-rain preset, normalized from zero to one.", "min": 0, "max": 1 }, "cloudCoverage": { "value": 0.7, "_comment": "cloudCoverage for the fixed heavy-rain preset, normalized from zero to one.", "min": 0, "max": 1 }, "daylight": { "value": 0.82, "_comment": "daylight for the fixed heavy-rain preset, normalized from zero to one.", "min": 0, "max": 1 } }, "storm": { "rainIntensity": { "value": 0.9, "_comment": "rainIntensity for the fixed storm preset, normalized from zero to one.", "min": 0, "max": 1 }, "windIntensity": { "value": 0.85, "_comment": "windIntensity for the fixed storm preset, normalized from zero to one.", "min": 0, "max": 1 }, "severity": { "value": 0.88, "_comment": "severity for the fixed storm preset, normalized from zero to one.", "min": 0, "max": 1 }, "cloudCoverage": { "value": 0.85, "_comment": "cloudCoverage for the fixed storm preset, normalized from zero to one.", "min": 0, "max": 1 }, "daylight": { "value": 0.7, "_comment": "daylight for the fixed storm preset, normalized from zero to one.", "min": 0, "max": 1 } } };
const ambience = { "windBase": { "value": 0.2, "_comment": "Base legacy wind amount before preset wind scaling.", "min": 0, "max": 5 }, "windScale": { "value": 1.6, "_comment": "Multiplier converting preset wind intensity to legacy wind amount.", "min": 0, "max": 10 }, "rainParticles": { "value": 128, "_comment": "Legacy particle budget advertised by a rainy weather state.", "min": 0, "max": 4096 }, "wetButterflies": { "value": 4, "_comment": "Legacy butterfly population advertised during rain; storms suppress it.", "min": 0, "max": 100 }, "dryButterflies": { "value": 8, "_comment": "Legacy butterfly population advertised without rain.", "min": 0, "max": 100 }, "birds": { "value": 5, "_comment": "Legacy bird population advertised outside storms.", "min": 0, "max": 100 }, "squirrels": { "value": 3, "_comment": "Legacy squirrel population advertised outside storms.", "min": 0, "max": 100 } };
const lightning = { "startSeconds": { "value": 8, "_comment": "Earliest first lightning event in a storm.", "min": 0, "max": 120 }, "intervalSeconds": { "value": 24, "_comment": "Interval between storm lightning events.", "min": 0.1, "max": 300 }, "thunderDelaySeconds": { "value": 0.8, "_comment": "Minimum paired thunder delay; seeded delay adds up to 0.8 seconds.", "min": 0, "max": 10 }, "flashSeconds": { "value": 0.22, "_comment": "Duration of a storm lightning flash.", "min": 1e-3, "max": 5 }, "flashStrength": { "value": 0.9, "_comment": "Initial renderer flash intensity.", "min": 0, "max": 5 } };
const settings$2 = {
  unlock,
  selection,
  presets: presets$1,
  ambience,
  lightning
};
const WEATHER = resolveConfig(settings$2, "weather", CONFIG_CONTRACTS.weather);
const unlockLevels = Object.values(WEATHER.unlock);
if (unlockLevels.some((level2, index) => index > 0 && level2 < unlockLevels[index - 1]))
  throw new RangeError("weather.unlock: public-level boundaries are out of order");
for (const [key, values] of Object.entries(WEATHER.selection)) {
  if (Array.isArray(values) && values.some((value, index) => index > 0 && value < values[index - 1]))
    throw new RangeError(`weather.selection.${key}: cumulative cutoffs must be ordered`);
}
const presets = WEATHER.presets;
function hash(seed, index) {
  let value = (seed ^ Math.imul(index + 1, 2654435769)) >>> 0;
  value = Math.imul(value ^ value >>> 16, 569420461);
  value = Math.imul(value ^ value >>> 15, 1935289751);
  return (value ^ value >>> 15) >>> 0;
}
function initial(level2, seed, index) {
  const number = index + 1;
  if (number <= WEATHER.unlock.sunOnlyThrough) return "sun";
  const requested = typeof level2.weather === "string" ? level2.weather : level2.weather?.kind || level2.weather?.type;
  const alias = requested === "light-rain" || requested === "snow" ? "rain" : requested;
  if (alias && presets[alias]) {
    if (alias === "sun" || alias === "wind") return alias;
    if (number < WEATHER.unlock.rainLevel) return "sun";
    if (alias === "storm" && number >= WEATHER.unlock.stormLevel) return "storm";
    if ((alias === "storm" || alias === "heavy-rain") && number >= WEATHER.unlock.heavyRainLevel) return "heavy-rain";
    return "rain";
  }
  if (number === WEATHER.unlock.rainLevel) return "rain";
  if (number === WEATHER.unlock.heavyRainLevel) return "heavy-rain";
  if (number === WEATHER.unlock.stormLevel) return "storm";
  const roll2 = hash(seed, index) / 4294967296;
  if (number < WEATHER.unlock.rainLevel) return roll2 < WEATHER.selection.earlySunCutoff ? "sun" : "wind";
  if (number < WEATHER.unlock.heavyRainLevel)
    return roll2 < WEATHER.selection.rainCutoffs[0] ? "sun" : roll2 < WEATHER.selection.rainCutoffs[1] ? "wind" : "rain";
  if (number < WEATHER.unlock.stormLevel)
    return roll2 < WEATHER.selection.heavyRainCutoffs[0] ? "sun" : roll2 < WEATHER.selection.heavyRainCutoffs[1] ? "wind" : roll2 < WEATHER.selection.heavyRainCutoffs[2] ? "rain" : "heavy-rain";
  return roll2 < WEATHER.selection.stormCutoffs[0] ? "sun" : roll2 < WEATHER.selection.stormCutoffs[1] ? "wind" : roll2 < WEATHER.selection.stormCutoffs[2] ? "rain" : roll2 < WEATHER.selection.stormCutoffs[3] ? "heavy-rain" : "storm";
}
function createWeatherState(level2 = {}) {
  const levelIndex = Number.isFinite(level2.index) ? Math.max(0, Math.floor(level2.index)) : 0;
  const seed = Number.isFinite(level2.seed) ? level2.seed >>> 0 : 42;
  const kind = initial(level2, seed, levelIndex), preset = presets[kind];
  const state = {
    ...preset,
    kind,
    type: kind === "heavy-rain" || kind === "storm" ? "rain" : kind,
    snowIntensity: 0,
    storm: kind === "storm",
    elapsed: 0,
    seed,
    levelIndex,
    intensity: Math.max(preset.rainIntensity, kind === "wind" ? preset.windIntensity : 0),
    wind: WEATHER.ambience.windBase + preset.windIntensity * WEATHER.ambience.windScale,
    particles: preset.rainIntensity > 0 ? WEATHER.ambience.rainParticles : 0,
    lightningId: null,
    lightningAge: Infinity,
    thunderDelay: WEATHER.lightning.thunderDelaySeconds,
    lightningFlash: 0,
    clouds: 0,
    butterflies: kind === "storm" ? 0 : preset.rainIntensity > 0 ? WEATHER.ambience.wetButterflies : WEATHER.ambience.dryButterflies,
    birds: kind === "storm" ? 0 : WEATHER.ambience.birds,
    squirrels: kind === "storm" ? 0 : WEATHER.ambience.squirrels,
    lightningStart: WEATHER.lightning.startSeconds + hash(seed, levelIndex + 1e3) % 401 / 100,
    lightningInterval: WEATHER.lightning.intervalSeconds
  };
  return state;
}
function stepWeather(state, dt) {
  if (Number.isFinite(dt) && dt > 0) state.elapsed += dt;
  if (!state.storm) return state;
  const event = Math.floor((state.elapsed - state.lightningStart) / state.lightningInterval);
  if (event < 0) return state;
  state.lightningId = `${state.seed}:${state.levelIndex}:${event}`;
  state.lightningAge = Math.max(0, state.elapsed - (state.lightningStart + event * state.lightningInterval));
  state.thunderDelay = WEATHER.lightning.thunderDelaySeconds + hash(state.seed, state.levelIndex + event + 2e3) % 9 / 10;
  state.lightningFlash = state.lightningAge < WEATHER.lightning.flashSeconds ? WEATHER.lightning.flashStrength * (1 - state.lightningAge / WEATHER.lightning.flashSeconds) : 0;
  return state;
}
const { hop: birdHop, peck: peck$1, forage, takeoff: takeoff$1, flight, landing } = motion.bird.clips;
const { hop: rabbitHop } = motion.rabbit.clips;
const { scurry: scurry$1 } = motion.squirrel.clips;
const { walk: walk$2 } = motion.quadruped.clips;
const clamp$1 = (v2, lo, hi) => Math.max(lo, Math.min(hi, v2));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const closerThan = (a, b, r) => {
  const dx = a.x - b.x, dz = a.z - b.z;
  return Math.abs(dx) < r && Math.abs(dz) < r && Math.hypot(dx, dz) < r;
};
const NO_THREATS = [];
const probe = { x: 0, z: 0 };
const seeded$1 = (seed) => () => {
  seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
  return seed / 4294967296;
};
function wildlifePopulation(level2, weather2 = createWeatherState(level2)) {
  if (weather2.kind === "storm" || weather2.storm) return { squirrel: 0, rabbit: 0, bird: 0, butterfly: 0 };
  const area = (level2.bounds.maxX - level2.bounds.minX) * (level2.bounds.maxZ - level2.bounds.minZ);
  const random = seeded$1((level2.seed || 42) ^ 1464421444);
  const scale = clamp$1(area / 3600, 0.55, 2.4);
  const count = (base, cap) => Math.min(cap, Math.max(1, Math.round(base * scale * (0.78 + random() * 0.44))));
  return {
    squirrel: count(2, 7),
    rabbit: count(2, 8),
    bird: Math.min(6, Math.max(2, Math.round(3 * scale))),
    butterfly: Math.min(8, Math.max(0, Math.round(5 * scale)))
  };
}
function routeDistance(level2, p) {
  let closest = Infinity;
  for (const road2 of level2.roads || []) {
    const points = road2.points || [road2.from, road2.to];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], dx = b.x - a.x, dz = b.z - a.z;
      const t = clamp$1(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      closest = Math.min(closest, Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t));
    }
  }
  return closest;
}
const occupancyVariants = /* @__PURE__ */ new WeakMap();
function wildlifeOccupancyLevel(level2, margin) {
  let variants = occupancyVariants.get(level2);
  if (!variants) {
    variants = /* @__PURE__ */ new Map();
    occupancyVariants.set(level2, variants);
  }
  let open = variants.get(margin);
  if (!open || open.sourceRivers !== level2.rivers || open.sourceObstacles !== level2.obstacles || open.sourceFenceSegments !== level2.fenceSegments || open.targetType !== level2.target?.type) {
    const b = level2.bounds;
    const solidSegments2 = (level2.fenceSegments || []).filter(
      (segment) => segment.kind === "wall" || segment.kind === "stone" || segment.material === "stone" || segment.kind === "target" && level2.target?.type === "barn"
    );
    open = {
      ...level2,
      sourceRivers: level2.rivers,
      sourceObstacles: level2.obstacles,
      sourceFenceSegments: level2.fenceSegments,
      targetType: level2.target?.type,
      fenceSegments: solidSegments2,
      bounds: {
        minX: b.minX - margin - 1,
        maxX: b.maxX + margin + 1,
        minZ: b.minZ - margin - 1,
        maxZ: b.maxZ + margin + 1
      }
    };
    variants.set(margin, open);
  }
  return open;
}
function wildlifeGroundPositionSafe(level2, p, margin = 0.45) {
  const b = level2.bounds;
  return p.x >= b.minX - margin && p.x <= b.maxX + margin && p.z >= b.minZ - margin && p.z <= b.maxZ + margin && canOccupy(wildlifeOccupancyLevel(level2, margin), p.x, p.z, 0.4);
}
function wildlifePositionSafe(level2, p, threats = [], margin = 0.45) {
  return routeDistance(level2, p) > 5.5 && wildlifeGroundPositionSafe(level2, p, margin) && threats.every((threat) => distance(p, threat) > 8);
}
function birdLandingPositionSafe(level2, p, threats = [], occupancy = wildlifeGroundPositionSafe) {
  if (!occupancy(level2, p, 0)) return false;
  for (const threat of threats) if (closerThan(p, threat, 12)) return false;
  for (const river2 of level2.rivers || []) {
    for (let i = 1; i < river2.points.length; i++) {
      const a = river2.points[i - 1], b = river2.points[i], dx = b.x - a.x, dz = b.z - a.z;
      const t = clamp$1(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      if (Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t) < river2.width / 2 + 0.5) return false;
    }
  }
  return true;
}
const smooth$1 = (t) => t * t * (3 - 2 * t);
function birdRandom(level2, bird2) {
  bird2.birdSeed = Math.imul(
    bird2.birdSeed ?? (level2.seed || 42) ^ 1112101444 ^ Math.imul((bird2.slot || 0) + 1, 1013904223),
    1664525
  ) + 1013904223 >>> 0;
  return bird2.birdSeed / 4294967296;
}
function birdTakeoff(level2, bird2) {
  bird2.birdState = "takeoff";
  bird2.birdStateTime = 0;
  bird2.altitude = Math.max(bird2.altitude || 0, bird2.hopHeight || 0);
  bird2.takeoffAltitude = bird2.altitude;
  bird2.cruiseAltitude = Math.max(
    bird2.altitude,
    flight.cruiseAltitude + birdRandom(level2, bird2) * flight.altitudeJitter
  );
  bird2.flightRemaining = flight.duration + birdRandom(level2, bird2) * flight.durationJitter;
  bird2.landingX = bird2.landingZ = void 0;
  bird2.hopElapsed = void 0;
  bird2.hopHeight = 0;
  bird2.peckElapsed = void 0;
  bird2.peck = 0;
}
function birdForage(level2, bird2) {
  bird2.birdState = "forage";
  bird2.birdStateTime = 0;
  bird2.altitude = 0;
  bird2.forageRemaining = forage.duration + birdRandom(level2, bird2) * forage.durationJitter;
  bird2.gestureWait = forage.gestureDelay + birdRandom(level2, bird2) * forage.gestureJitter;
  bird2.hopHeight = 0;
  bird2.peck = 0;
  bird2.hopElapsed = bird2.peckElapsed = void 0;
  bird2.landingX = bird2.landingZ = void 0;
}
function birdFlightMove(level2, bird2, dt, dx, dz, speed) {
  const b = level2.bounds;
  if (bird2.x < b.minX + 2 || bird2.x > b.maxX - 2 || bird2.z < b.minZ + 2 || bird2.z > b.maxZ - 2) {
    dx += ((b.minX + b.maxX) / 2 - bird2.x) * 0.5;
    dz += ((b.minZ + b.maxZ) / 2 - bird2.z) * 0.5;
  }
  if (Math.hypot(dx, dz) < 0.01) {
    dx = Math.sin(bird2.heading || 0);
    dz = Math.cos(bird2.heading || 0);
  }
  const desired = Math.atan2(dx, dz), heading = bird2.heading || 0;
  const turn2 = Math.atan2(Math.sin(desired - heading), Math.cos(desired - heading));
  bird2.heading = heading + clamp$1(turn2, -dt * 4.5, dt * 4.5);
  bird2.x = clamp$1(bird2.x + Math.sin(bird2.heading) * speed * dt, b.minX + 0.6, b.maxX - 0.6);
  bird2.z = clamp$1(bird2.z + Math.cos(bird2.heading) * speed * dt, b.minZ + 0.6, b.maxZ - 0.6);
}
function birdLandingSite(level2, bird2, threats, occupancy) {
  for (let i = 0; i < 24; i++) {
    const angle = (bird2.heading || 0) + (birdRandom(level2, bird2) - 0.5) * 1.8, radius = 2.5 + birdRandom(level2, bird2) * 6;
    const p = { x: bird2.x + Math.sin(angle) * radius, z: bird2.z + Math.cos(angle) * radius };
    let safe = birdLandingPositionSafe(level2, p, threats, occupancy);
    const steps = Math.ceil(radius / 0.5);
    for (let j = 1; j < steps && safe; j++)
      safe = birdLandingPositionSafe(
        level2,
        { x: bird2.x + (p.x - bird2.x) * j / steps, z: bird2.z + (p.z - bird2.z) * j / steps },
        threats,
        occupancy
      );
    if (safe) return p;
  }
  return null;
}
function foragePositionSafe(level2, bird2, occupancy) {
  const c = bird2.forageCheck;
  if (c && c.x === bird2.x && c.z === bird2.z && c.level === level2 && c.occupancy === occupancy && c.rivers === level2.rivers && c.obstacles === level2.obstacles && c.obstacleCount === level2.obstacles?.length && c.fenceSegments === level2.fenceSegments && c.targetType === level2.target?.type)
    return true;
  if (!birdLandingPositionSafe(level2, bird2, NO_THREATS, occupancy)) return false;
  bird2.forageCheck = {
    x: bird2.x,
    z: bird2.z,
    level: level2,
    occupancy,
    rivers: level2.rivers,
    obstacles: level2.obstacles,
    obstacleCount: level2.obstacles?.length,
    fenceSegments: level2.fenceSegments,
    targetType: level2.target?.type
  };
  return true;
}
function stepBird(level2, bird2, dt, threats, weather2, occupancy) {
  if (!bird2.birdState) birdForage(level2, bird2);
  bird2.altitude ??= bird2.birdState === "forage" ? 0 : 3;
  bird2.birdStateTime = (bird2.birdStateTime || 0) + dt;
  const oldX = bird2.x, oldZ = bird2.z, severity = clamp$1(Number(weather2?.severity) || 0, 0, 1);
  if (severity >= 0.64) bird2.sheltering = true;
  else if (severity < 0.52) bird2.sheltering = false;
  let dx = 0, dz = 0, flee = false;
  for (const threat of threats) {
    if (!closerThan(bird2, threat, 10)) continue;
    const d = distance(bird2, threat);
    flee = true;
    dx += (bird2.x - threat.x) / Math.max(0.1, d) * (10 - d);
    dz += (bird2.z - threat.z) / Math.max(0.1, d) * (10 - d);
  }
  if (flee) {
    bird2.alertTimer = 1.15;
    bird2.clearTime = 0;
    bird2.shelter = Math.max(0, (bird2.shelter || 0) - dt * 3.5);
    bird2.hidden = false;
    if (bird2.birdState === "forage" || bird2.birdState === "landing") birdTakeoff(level2, bird2);
  } else {
    bird2.alertTimer = Math.max(0, (bird2.alertTimer || 0) - dt);
    bird2.clearTime = (bird2.clearTime || 0) + dt;
    bird2.shelter = clamp$1((bird2.shelter || 0) + dt * (bird2.sheltering ? 0.32 : -0.48), 0, 1);
    if (bird2.sheltering) {
      const point = shelterPoint(level2, bird2);
      dx = point.x - bird2.x;
      dz = point.z - bird2.z;
      if (bird2.birdState === "forage" || bird2.birdState === "landing") birdTakeoff(level2, bird2);
    }
  }
  bird2.fleeing = flee;
  bird2.alert = flee || bird2.alertTimer > 0;
  bird2.hidden = bird2.shelter >= 0.995 && !flee;
  if (bird2.birdState === "forage") {
    if (!foragePositionSafe(level2, bird2, occupancy) || (bird2.forageRemaining -= dt) <= 0) birdTakeoff(level2, bird2);
    else if (bird2.hopElapsed !== void 0) {
      bird2.hopElapsed += dt;
      const t = clamp$1(bird2.hopElapsed / birdHop.duration, 0, 1);
      bird2.x = bird2.hopStartX + (bird2.hopX - bird2.hopStartX) * t;
      bird2.z = bird2.hopStartZ + (bird2.hopZ - bird2.hopStartZ) * t;
      bird2.hopHeight = Math.sin(t * Math.PI) * birdHop.lift;
      if (t === 1) {
        bird2.hopElapsed = void 0;
        bird2.hopHeight = 0;
        bird2.gestureWait = birdHop.recovery + birdRandom(level2, bird2) * birdHop.recoveryJitter;
      }
    } else if (bird2.peckElapsed !== void 0) {
      bird2.peckElapsed += dt;
      const t = clamp$1(bird2.peckElapsed / peck$1.duration, 0, 1);
      bird2.peck = Math.sin(t * Math.PI) ** peck$1.exponent;
      if (t === 1) {
        bird2.peckElapsed = void 0;
        bird2.peck = 0;
        bird2.gestureWait = peck$1.recovery + birdRandom(level2, bird2) * peck$1.recoveryJitter;
      }
    } else if ((bird2.gestureWait -= dt) <= 0) {
      if (birdRandom(level2, bird2) < 0.4) {
        const heading = (bird2.heading || 0) + (birdRandom(level2, bird2) - 0.5) * 2, length = 0.45 + birdRandom(level2, bird2) * 0.55;
        const p = { x: bird2.x + Math.sin(heading) * length, z: bird2.z + Math.cos(heading) * length };
        let safe = true;
        for (let i = 1; i <= 5 && safe; i++)
          safe = birdLandingPositionSafe(
            level2,
            { x: bird2.x + (p.x - bird2.x) * i / 5, z: bird2.z + (p.z - bird2.z) * i / 5 },
            threats,
            occupancy
          );
        if (safe) {
          bird2.hopStartX = bird2.x;
          bird2.hopStartZ = bird2.z;
          bird2.hopX = p.x;
          bird2.hopZ = p.z;
          bird2.hopElapsed = 0;
          bird2.heading = heading;
        } else bird2.gestureWait = 0.6;
      } else bird2.peckElapsed = 0;
    }
  }
  if (bird2.birdState === "takeoff") {
    const t = clamp$1(bird2.birdStateTime / takeoff$1.duration, 0, 1);
    bird2.altitude = bird2.takeoffAltitude + (bird2.cruiseAltitude - bird2.takeoffAltitude) * smooth$1(t);
    birdFlightMove(level2, bird2, dt, dx, dz, takeoff$1.initialSpeed + t * takeoff$1.speedGain);
    if (t === 1) {
      bird2.birdState = "flight";
      bird2.birdStateTime = 0;
    }
  } else if (bird2.birdState === "flight") {
    bird2.altitude += ((bird2.cruiseAltitude || 3) - bird2.altitude) * Math.min(1, dt * flight.altitudeRate);
    bird2.courseRemaining = (bird2.courseRemaining || 0) - dt;
    if (bird2.courseRemaining <= 0) {
      bird2.course = (bird2.heading || 0) + (birdRandom(level2, bird2) - 0.5) * 1.8;
      bird2.courseRemaining = 1 + birdRandom(level2, bird2) * 2;
    }
    if (!flee && !bird2.sheltering) {
      dx = Math.sin(bird2.course);
      dz = Math.cos(bird2.course);
    }
    birdFlightMove(level2, bird2, dt, dx, dz, flee ? 5.2 : 3.2);
    bird2.flightRemaining = (bird2.flightRemaining ?? 4) - dt;
    bird2.landingRetry = Math.max(0, (bird2.landingRetry || 0) - dt);
    if (!flee && !bird2.sheltering && bird2.clearTime >= 2.5 && bird2.flightRemaining <= 0 && bird2.landingRetry === 0) {
      const point = birdLandingSite(level2, bird2, threats, occupancy);
      bird2.landingRetry = 1.5;
      if (point) {
        bird2.birdState = "landing";
        bird2.birdStateTime = 0;
        bird2.landingX = point.x;
        bird2.landingZ = point.z;
        bird2.landingStartX = bird2.x;
        bird2.landingStartZ = bird2.z;
        bird2.landingAltitude = bird2.altitude;
        bird2.landingDuration = Math.max(
          landing.minDuration,
          distance(bird2, point) * landing.distanceTimeScale / landing.approachSpeed
        );
      }
    }
  } else if (bird2.birdState === "landing") {
    if (!birdLandingPositionSafe(level2, { x: bird2.landingX, z: bird2.landingZ }, threats, occupancy))
      birdTakeoff(level2, bird2);
    else {
      const t = clamp$1(bird2.birdStateTime / bird2.landingDuration, 0, 1), travel = 1 - (1 - t) ** landing.travelExponent;
      const desired = Math.atan2(bird2.landingX - bird2.landingStartX, bird2.landingZ - bird2.landingStartZ), turn2 = Math.atan2(Math.sin(desired - bird2.heading), Math.cos(desired - bird2.heading));
      bird2.heading += clamp$1(turn2, -dt * 4.5, dt * 4.5);
      bird2.x = bird2.landingStartX + (bird2.landingX - bird2.landingStartX) * travel;
      bird2.z = bird2.landingStartZ + (bird2.landingZ - bird2.landingStartZ) * travel;
      bird2.altitude = bird2.landingAltitude * (1 - smooth$1(t));
      if (t === 1) birdForage(level2, bird2);
    }
  }
  bird2.moving = Math.hypot(bird2.x - oldX, bird2.z - oldZ) > 1e-3;
  return bird2;
}
const shelterThreshold = { butterfly: 0.54, squirrel: 0.58, bird: 0.64, rabbit: 0.76 };
function shelterPoint(level2, animal) {
  let nearest = null, nearestDistance = 18;
  for (const tree2 of level2.obstacles || []) {
    const d = distance(animal, tree2);
    if (d >= nearestDistance || d < 0.01) continue;
    const clearance = tree2.radius + 0.85, awayX = (animal.x - tree2.x) / d, awayZ = (animal.z - tree2.z) / d;
    const candidate = { x: tree2.x + awayX * clearance, z: tree2.z + awayZ * clearance };
    if (wildlifeGroundPositionSafe(level2, candidate, 0.2)) {
      nearest = candidate;
      nearestDistance = d;
    }
  }
  return nearest || { x: animal.homeX, z: animal.homeZ };
}
function randomizeWaypoint(animal) {
  const random = seeded$1(animal.randomSeed || (Math.floor((animal.phase || 0) * 1e6) ^ animal.slot || 1) >>> 0);
  animal.randomSeed = Math.floor(random() * 4294967295) || 1;
  const angle = random() * Math.PI * 2, radius = 3 + random() * 8;
  animal.waypointX = animal.homeX + Math.cos(angle) * radius;
  animal.waypointZ = animal.homeZ + Math.sin(angle) * radius;
  animal.waitTimer = 0;
}
function stepWildlife(level2, animal, dt, threats = [], time = 0, weather2 = level2.weather, occupancy = wildlifeGroundPositionSafe) {
  const legacyOccupancy = typeof weather2 === "function";
  if (legacyOccupancy) {
    occupancy = weather2;
    weather2 = level2.weather;
  }
  if (!(dt > 0)) return animal;
  if (animal.kind === "bird")
    return stepBird(
      level2,
      animal,
      dt,
      threats,
      weather2,
      legacyOccupancy ? (l, p) => occupancy(l, p.x, p.z, 0.4) : occupancy
    );
  const oldX = animal.x, oldZ = animal.z;
  const severity = clamp$1(Number(weather2?.severity) || 0, 0, 1);
  const threshold = shelterThreshold[animal.kind] ?? 0.64;
  if (severity >= threshold) animal.sheltering = true;
  else if (severity < threshold - 0.12) animal.sheltering = false;
  const threatRadius = animal.kind === "bird" ? 10 : animal.kind === "butterfly" ? 6 : 7.5;
  let flee = false, dx = 0, dz = 0;
  for (const threat of threats) {
    if (closerThan(animal, threat, threatRadius)) {
      const d = distance(animal, threat);
      flee = true;
      dx += (animal.x - threat.x) / Math.max(0.1, d) * (threatRadius - d);
      dz += (animal.z - threat.z) / Math.max(0.1, d) * (threatRadius - d);
    }
  }
  if (flee) {
    if (!animal.fleeing) {
      animal.homeX = animal.x;
      animal.homeZ = animal.z;
    }
    animal.waypointX = void 0;
    animal.waypointZ = void 0;
    animal.alertTimer = 1.15;
    animal.shelter = Math.max(0, (animal.shelter || 0) - dt * 3.5);
    animal.hidden = false;
    animal.shelterX = void 0;
  } else {
    animal.alertTimer = Math.max(0, (animal.alertTimer || 0) - dt);
    if (animal.sheltering) {
      if (animal.shelterX === void 0) {
        const point = shelterPoint(level2, animal);
        animal.shelterX = point.x;
        animal.shelterZ = point.z;
      }
      animal.shelter = Math.min(1, (animal.shelter || 0) + dt * 0.32);
      dx = animal.shelterX - animal.x;
      dz = animal.shelterZ - animal.z;
    } else {
      animal.shelter = Math.max(0, (animal.shelter || 0) - dt * 0.48);
      animal.hidden = animal.shelter >= 0.995;
      if (animal.shelterX !== void 0 && animal.shelter === 0) {
        animal.shelterX = void 0;
        animal.shelterZ = void 0;
        animal.waypointX = void 0;
      }
      if (animal.alertTimer > 0) {
        dx = dz = 0;
      } else if ((animal.waitTimer || 0) > 0) {
        animal.waitTimer = Math.max(0, animal.waitTimer - dt);
        dx = dz = 0;
      } else {
        if (animal.waypointX !== void 0 && distance(animal, { x: animal.waypointX, z: animal.waypointZ }) < 0.45) {
          const random = seeded$1(animal.randomSeed || 1);
          animal.randomSeed = Math.floor(random() * 4294967295) || 1;
          animal.waypointX = void 0;
          animal.waypointZ = void 0;
          animal.waitTimer = 0.55 + random() * 2.1;
          dx = dz = 0;
        } else {
          if (animal.waypointX === void 0) randomizeWaypoint(animal);
          dx = animal.waypointX - animal.x;
          dz = animal.waypointZ - animal.z;
        }
      }
    }
  }
  let length = Math.hypot(dx, dz);
  if (flee && length < 0.01) {
    const angle = Number.isFinite(animal.heading) ? animal.heading : animal.phase || 0;
    dx = Math.sin(angle);
    dz = Math.cos(angle);
    length = 1;
  }
  const isRabbit = animal.kind === "rabbit";
  const gaitPhase = ((animal.gait || 0) % 1 + 1) % 1;
  const airborne = !isRabbit || gaitPhase < rabbitHop.airborneFraction;
  let speed = flee ? animal.kind === "bird" ? 5.2 : isRabbit ? 4.2 : 3.5 : animal.kind === "squirrel" ? 0.9 : isRabbit ? 3.5 : animal.kind === "bird" ? 1.4 : 0.8;
  if (animal.sheltering && !flee) speed = 0.95;
  const travel = length > 0.01 && airborne ? Math.min(length, dt * speed) : 0;
  if (travel) {
    const nx = animal.x + dx / length * travel, nz = animal.z + dz / length * travel;
    const valid = (x, z) => {
      probe.x = x;
      probe.z = z;
      return legacyOccupancy ? occupancy(level2, x, z, 0.4) : occupancy(level2, probe, 0.45);
    };
    if (animal.kind === "bird" || valid(nx, nz)) {
      animal.x = nx;
      animal.z = nz;
    } else if (valid(nx, animal.z)) animal.x = nx;
    else if (valid(animal.x, nz)) animal.z = nz;
  }
  animal.moving = Math.hypot(animal.x - oldX, animal.z - oldZ) > 1e-3;
  if (animal.moving) {
    animal.heading = Math.atan2(animal.x - oldX, animal.z - oldZ);
    animal.stuckTimer = 0;
  } else if (travel > 1e-3) {
    animal.stuckTimer = (animal.stuckTimer || 0) + dt;
    if (animal.stuckTimer >= 1) {
      const b = level2.bounds;
      animal.waypointX = animal.x > b.maxX - 0.2 ? b.maxX - 1.2 : animal.x < b.minX + 0.2 ? b.minX + 1.2 : clamp$1(animal.homeX, b.minX + 1.2, b.maxX - 1.2);
      animal.waypointZ = animal.z > b.maxZ - 0.2 ? b.maxZ - 1.2 : animal.z < b.minZ + 0.2 ? b.minZ + 1.2 : clamp$1(animal.homeZ, b.minZ + 1.2, b.maxZ - 1.2);
      animal.shelterX = void 0;
      animal.shelterZ = void 0;
      animal.stuckTimer = 0;
      animal.waitTimer = 0.2;
    }
  }
  animal.fleeing = flee;
  animal.alert = flee || animal.alertTimer > 0;
  animal.gait = (animal.gait || 0) + dt * (flee ? walk$2.fleeFrequency : isRabbit ? rabbitHop.frequency : animal.kind === "squirrel" ? scurry$1.frequency : walk$2.driftFrequency);
  animal.hidden = animal.shelter >= 0.995 && !flee;
  return animal;
}
const wildlifeParts = { bird: rigs.bird, squirrel: rigs.squirrel, rabbit: rigs.rabbit };
function anatomyGeometry(parts) {
  const positions = [], normals = [], colors = [];
  const unitSphere = new SphereGeometry(1, ...rigs.sphereSegments).toNonIndexed();
  const sourcePositions = unitSphere.getAttribute("position");
  const sourceNormals = unitSphere.getAttribute("normal");
  const color = new Color();
  const normalMatrix = new Matrix3();
  for (const part of parts) {
    if (part.part === "paw") continue;
    const rotation = new Euler(part.tilt || 0, 0, 0);
    const matrix = new Matrix4().compose(
      new Vector3(...part.at),
      new Quaternion().setFromEuler(rotation),
      new Vector3(...part.scale)
    );
    normalMatrix.getNormalMatrix(matrix);
    color.set(part.color);
    for (let i = 0; i < sourcePositions.count; i++) {
      const point = new Vector3().fromBufferAttribute(sourcePositions, i).applyMatrix4(matrix);
      const normal2 = new Vector3().fromBufferAttribute(sourceNormals, i).applyMatrix3(normalMatrix).normalize();
      positions.push(point.x, point.y, point.z);
      normals.push(normal2.x, normal2.y, normal2.z);
      colors.push(color.r, color.g, color.b);
    }
  }
  unitSphere.dispose();
  const geometry2 = new BufferGeometry();
  geometry2.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry2.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry2.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry2.computeBoundingSphere();
  return geometry2;
}
function wildlifeBodyGeometry(kind) {
  return anatomyGeometry(wildlifeParts[kind]);
}
function birdWingGeometry() {
  return anatomyGeometry(rigs.birdWing.pieces);
}
const tiers = { "light": { "count": 96, "speed": 16, "length": 0.8, "opacity": 0.48 }, "heavy": { "count": 176, "speed": 23, "length": 1.3, "opacity": 0.6 }, "storm": { "count": 256, "speed": 30, "length": 1.8, "opacity": 0.7 } };
const material = { "color": "#e5f2f4", "transparent": true, "opacity": 0.62, "depthWrite": false, "depthTest": false };
const screenMargin = 1.25;
const windScale = 3;
const stormMinimumWind = 10;
const stormWindScale = 16;
const asset$1 = {
  tiers,
  material,
  screenMargin,
  windScale,
  stormMinimumWind,
  stormWindScale
};
const SCREEN_MARGIN = asset$1.screenMargin;
class RainView {
  constructor(scene) {
    this.root = new Group();
    this.root.name = "Visible rain";
    scene.add(this.root);
    this.geometry = new BufferGeometry();
    this.material = new LineBasicMaterial(asset$1.material);
    this.lines = new LineSegments(this.geometry, this.material);
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 20;
    this.root.add(this.lines);
    this.randomState = 8029;
    this.positions = new Float32Array(0);
    this.drops = [];
    this.active = 0;
    this.fallbackCamera = new OrthographicCamera(-30, 30, 20, -20, 0.1, 180);
    this.fallbackCamera.position.set(0, 36, 29);
    this.fallbackCamera.lookAt(0, 0, -2);
    this.velocity = new Vector3();
    this.origin = new Vector3();
    this.projectedVelocity = new Vector3();
    this.start = new Vector3();
    this.end = new Vector3();
  }
  random() {
    this.randomState = Math.imul(this.randomState, 1664525) + 1013904223 >>> 0;
    return this.randomState / 4294967296;
  }
  resize(count) {
    if (count === this.active) return;
    this.active = count;
    this.positions = new Float32Array(count * 6);
    this.drops = Array.from({ length: count }, () => ({
      x: (this.random() * 2 - 1) * SCREEN_MARGIN,
      y: (this.random() * 2 - 1) * SCREEN_MARGIN
    }));
    this.geometry.setAttribute("position", new BufferAttribute(this.positions, 3));
    this.geometry.setDrawRange(0, count * 2);
  }
  update(dt, { weather: weather2 = {}, camera: camera2 = this.fallbackCamera, paused = false } = {}) {
    const kind = weather2.kind || weather2.type;
    const intensity = Math.max(0, Math.min(1, weather2.rainIntensity ?? weather2.intensity ?? 0));
    const tier = kind === "storm" || weather2.severity >= 0.78 ? "storm" : kind === "heavy-rain" || intensity >= 0.68 ? "heavy" : kind === "rain" && intensity > 0.02 ? "light" : null;
    const profile2 = asset$1.tiers[tier];
    this.resize(profile2?.count ?? 0);
    if (!this.active) return;
    this.material.opacity = profile2.opacity;
    const step = paused ? 0 : Math.min(0.1, Math.max(0, Number(dt) || 0));
    const requestedWind = Math.max(-8, Math.min(8, weather2.windIntensity ?? weather2.wind ?? 0));
    const { speed, length } = profile2;
    const wind = tier === "storm" ? (requestedWind < 0 ? -1 : 1) * Math.max(asset$1.stormMinimumWind, Math.abs(requestedWind) * asset$1.stormWindScale) : requestedWind * asset$1.windScale;
    const velocity = this.velocity.set(wind, -speed, 0);
    camera2.updateMatrixWorld(true);
    const origin2 = this.origin.set(0, 0, 0).unproject(camera2);
    const projectedVelocity = this.projectedVelocity.copy(origin2).add(velocity).project(camera2);
    for (let i = 0; i < this.active; i++) {
      const drop = this.drops[i];
      drop.x += projectedVelocity.x * step;
      drop.y += projectedVelocity.y * step;
      if (drop.y < -SCREEN_MARGIN) {
        drop.y += SCREEN_MARGIN * 2;
        drop.x = (this.random() * 2 - 1) * SCREEN_MARGIN;
      }
      if (drop.x > SCREEN_MARGIN) drop.x -= SCREEN_MARGIN * 2;
      if (drop.x < -SCREEN_MARGIN) drop.x += SCREEN_MARGIN * 2;
      const start = this.start.set(drop.x, drop.y, 0).unproject(camera2);
      const end = this.end.copy(start).addScaledVector(velocity, length / speed);
      start.toArray(this.positions, i * 6);
      end.toArray(this.positions, i * 6 + 3);
    }
    this.geometry.attributes.position.needsUpdate = true;
  }
  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.root.removeFromParent();
  }
}
const { birdWing, butterfly } = rigs;
const { wingFlap, peck, takeoff, flight: flightPose, landing: landingPose } = motion.bird.clips;
const { hop } = motion.rabbit.clips;
const { flutter } = motion.butterfly.clips;
const { scurry } = motion.squirrel.clips;
const { walk: walk$1 } = motion.quadruped.clips;
const clamp = (v2, a, b) => Math.max(a, Math.min(b, v2));
function seeded(seed) {
  let s = seed >>> 0;
  return () => (s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296;
}
const pawParts = Object.fromEntries(
  Object.entries(wildlifeParts).map(([kind, parts]) => [kind, parts.filter((part) => part.part === "paw")])
);
function mirroredWing(source2) {
  const geometry2 = source2.clone().scale(-1, 1, 1);
  const index = geometry2.index;
  const count = index?.count ?? geometry2.attributes.position.count;
  const indices = [];
  for (let i = 0; i < count; i += 3) {
    indices.push(index?.getX(i) ?? i, index?.getX(i + 2) ?? i + 2, index?.getX(i + 1) ?? i + 1);
  }
  geometry2.setIndex(indices);
  const tangents = geometry2.getAttribute("tangent");
  if (tangents) for (let i = 0; i < tangents.count; i++) tangents.setW(i, -tangents.getW(i));
  return geometry2;
}
class MeadowNature {
  constructor(scene) {
    this.scene = scene;
    this.root = new Group();
    this.root.name = "Meadow nature";
    scene.add(this.root);
    this.resources = /* @__PURE__ */ new Set();
    this.time = 0;
    this.wildlife = [];
    this.batches = {};
    this.batchList = [];
    this.threats = [];
    this.transform = new Object3D();
    this.birdRoot = new Matrix4();
    this.birdFeetRoot = new Matrix4();
    this.partMatrix = new Matrix4();
  }
  own(r) {
    this.resources.add(r);
    return r;
  }
  clear() {
    this.root.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
    });
    this.root.clear();
    this.resources.forEach((r) => r.dispose());
    this.resources.clear();
    this.rainView?.dispose();
    this.rainView = null;
    this.wildlife = [];
    this.batches = {};
    this.batchList = [];
    this.precipitation = null;
  }
  batch(name, geo, mat, count) {
    const m = new InstancedMesh(geo, mat, count);
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = true;
    this.root.add(m);
    this.batches[name] = m;
    this.batchList.push(m);
    return m;
  }
  setLevel(level2) {
    this.clear();
    this.level = level2;
    this.time = 0;
    this.weather = createWeatherState(level2);
    const rand = seeded((level2.seed || 42) + 71053), b = level2.bounds, w = b.maxX - b.minX, d = b.maxZ - b.minZ, threats = [level2.dog || level2.spawn, ...level2.animals || []].filter(Boolean);
    const sphere2 = this.own(new SphereGeometry(1, ...rigs.sphereSegments));
    const counts = wildlifePopulation(level2);
    const kinds = ["butterfly", "bird", "squirrel", "rabbit"];
    for (const kind of kinds) {
      const count = counts[kind] || 0;
      if (!count) continue;
      for (let i = 0; i < count; i++) {
        let p = null;
        for (let attempt = 0; attempt < 240; attempt++) {
          const route = (level2.roads || []).flatMap((r) => r.points || [r.from, r.to]).filter(Boolean), anchor = attempt < 120 && route.length ? route[Math.floor(rand() * route.length)] : null, ang = rand() * Math.PI * 2, off = 8 + rand() * 13, candidate = anchor ? { x: anchor.x + Math.cos(ang) * off, z: anchor.z + Math.sin(ang) * off } : { x: b.minX + 2 + rand() * (w - 4), z: b.minZ + 2 + rand() * (d - 4) };
          if (wildlifePositionSafe(level2, candidate, threats, 0.5)) {
            p = candidate;
            break;
          }
        }
        this.wildlife.push({
          kind,
          slot: i,
          x: p?.x ?? 0,
          z: p?.z ?? 0,
          homeX: p?.x ?? 0,
          homeZ: p?.z ?? 0,
          phase: rand() * Math.PI * 2,
          heading: rand() * Math.PI * 2,
          visible: !!p,
          gait: 0,
          hidden: false,
          hideTimer: 0
        });
      }
    }
    if (counts.bird) {
      const parts = wildlifeParts.bird, body2 = this.batch(
        "birdBody",
        sphere2,
        this.own(new MeshStandardMaterial({ roughness: rigs.roughness })),
        counts.bird * parts.length
      );
      for (let i = 0; i < counts.bird; i++)
        for (let j = 0; j < parts.length; j++) body2.setColorAt(i * parts.length + j, new Color(parts[j].color));
      this.batch(
        "birdWing",
        this.own(birdWingGeometry()),
        this.own(new MeshStandardMaterial({ vertexColors: true, roughness: rigs.roughness })),
        counts.bird * 2
      );
    }
    this.butterflyModel = null;
    if (counts.butterfly) {
      const model = getModelAsset("butterfly");
      if (model) {
        const body2 = getModelNode(model, "ButterflyBody");
        const wing = getModelNode(model, "ButterflyWing");
        const hinge = getModelNode(model, "WingHinge");
        const clip = model.animations.find(({ name }) => name === "Flutter");
        const track = clip.tracks.find(({ name }) => name === `${hinge.name}.quaternion`);
        this.butterflyModel = { body: body2, wing, hinge, duration: clip.duration, flap: track.createInterpolant() };
      }
      this.batch(
        "butterflyBody",
        this.butterflyModel?.body.geometry ?? sphere2,
        this.own(
          this.butterflyModel?.body.material.clone() ?? new MeshStandardMaterial({ color: butterfly.body.color, roughness: butterfly.roughness })
        ),
        counts.butterfly
      );
      const wingModel = this.butterflyModel?.wing;
      const wingMaterial = this.own(
        wingModel?.material.clone() ?? new MeshStandardMaterial({ roughness: butterfly.roughness })
      );
      const wings = this.batch(
        "butterflyWing",
        wingModel?.geometry ?? sphere2,
        wingMaterial,
        wingModel ? counts.butterfly : counts.butterfly * 2
      );
      const leftWings = wingModel && this.batch("butterflyWingLeft", this.own(mirroredWing(wingModel.geometry)), wingMaterial, counts.butterfly);
      const palette2 = [...butterfly.colors];
      const colorRandom = seeded((level2.seed ?? 42) ^ 1112888404);
      for (let i = palette2.length - 1; i > 0; i--) {
        const j = Math.floor(colorRandom() * (i + 1));
        [palette2[i], palette2[j]] = [palette2[j], palette2[i]];
      }
      const tint = new Color();
      for (let i = 0; i < counts.butterfly; i++) {
        tint.set(palette2[i % palette2.length]);
        if (leftWings) {
          leftWings.setColorAt(i, tint);
          wings.setColorAt(i, tint);
        } else {
          wings.setColorAt(i * 2, tint);
          wings.setColorAt(i * 2 + 1, tint);
        }
      }
      wings.instanceColor.needsUpdate = true;
      if (leftWings) leftWings.instanceColor.needsUpdate = true;
    }
    for (const kind of ["squirrel", "rabbit"]) {
      const count = counts[kind] || 0;
      if (!count) continue;
      this.batch(
        `${kind}Body`,
        this.own(wildlifeBodyGeometry(kind)),
        this.own(new MeshStandardMaterial({ vertexColors: true, roughness: rigs.roughness })),
        count
      );
      const pawColor = wildlifeParts[kind].find((part) => part.part === "paw").color;
      this.batch(
        `${kind}Paw`,
        sphere2,
        this.own(new MeshStandardMaterial({ color: pawColor, roughness: rigs.roughness })),
        count * pawParts[kind].length
      );
    }
    this.rainView = new RainView(this.root);
    this.update(0, { dog: level2.dog || level2.spawn, animals: level2.animals });
  }
  pose(batch, i, x, y, z, sx, sy, sz, heading = 0, roll2 = 0, pitch = 0) {
    const t = this.transform;
    t.position.set(x, y, z);
    t.rotation.set(pitch, heading, roll2);
    t.scale.set(sx, sy, sz);
    t.updateMatrix();
    batch.setMatrixAt(i, t.matrix);
  }
  hideParts(a) {
    if (a.kind === "bird" || a.kind === "butterfly") {
      const stride = a.kind === "bird" ? wildlifeParts.bird.length : 1;
      for (let k = 0; k < stride; k++)
        this.pose(this.batches[`${a.kind}Body`], a.slot * stride + k, 0, -100, 0, 0, 0, 0);
      if (a.kind === "butterfly" && this.butterflyModel) {
        this.pose(this.batches.butterflyWing, a.slot, 0, -100, 0, 0, 0, 0);
        this.pose(this.batches.butterflyWingLeft, a.slot, 0, -100, 0, 0, 0, 0);
      } else {
        for (let k = 0; k < 2; k++) this.pose(this.batches[`${a.kind}Wing`], a.slot * 2 + k, 0, -100, 0, 0, 0, 0);
      }
    } else {
      this.pose(this.batches[`${a.kind}Body`], a.slot, 0, -100, 0, 0, 0, 0);
      const stride = pawParts[a.kind].length;
      for (let k = 0; k < stride; k++)
        this.pose(this.batches[`${a.kind}Paw`], a.slot * stride + k, 0, -100, 0, 0, 0, 0);
    }
  }
  poseBird(a, now) {
    const state = a.birdState || "forage", visibility = Math.max(0.06, 1 - (a.shelter || 0) * 0.94), landing2 = state === "landing" ? clamp((a.birdStateTime || 0) / a.landingDuration, 0, 1) : 0;
    const flight2 = state === "forage" ? 0 : state === "takeoff" ? clamp((a.birdStateTime || 0) / takeoff.spreadTime, 0, 1) : state === "landing" ? clamp((1 - landing2) * landingPose.foldRate, 0, 1) : 1;
    const y = terrainHeight(this.level, a.x, a.z) + (a.altitude || 0) + (a.hopHeight || 0), pitch = state === "forage" ? (a.peck || 0) * peck.pitch : state === "takeoff" ? takeoff.pitch * flight2 : state === "landing" ? landingPose.pitch * flight2 : flightPose.pitch;
    const t = this.transform;
    t.position.set(a.x, y, a.z);
    t.rotation.set(0, a.heading || 0, 0);
    if (this.level.terrain?.enabled && flight2 === 0) {
      const normal2 = terrainNormal(this.level, a.x, a.z);
      const sine = Math.sin(a.heading || 0), cosine = Math.cos(a.heading || 0);
      const rightGrade = -(normal2.x * cosine - normal2.z * sine) / normal2.y;
      const forwardGrade = -(normal2.x * sine + normal2.z * cosine) / normal2.y;
      t.rotation.order = "YXZ";
      t.rotation.x = -Math.atan(forwardGrade);
      t.rotation.z = Math.atan(rightGrade);
    }
    t.scale.setScalar(visibility);
    t.updateMatrix();
    this.birdFeetRoot.copy(t.matrix);
    t.position.set(0, 0, 0);
    t.rotation.set(pitch, 0, 0);
    t.scale.setScalar(1);
    t.updateMatrix();
    this.birdRoot.multiplyMatrices(this.birdFeetRoot, t.matrix);
    const parts = wildlifeParts.bird;
    for (let j = 0; j < parts.length; j++) {
      const p = parts[j];
      t.position.set(...p.at);
      t.rotation.set(p.tilt || 0, 0, 0);
      t.scale.set(...p.scale);
      t.updateMatrix();
      this.partMatrix.multiplyMatrices(
        p.part === "foot" || p.part === "leg" ? this.birdFeetRoot : this.birdRoot,
        t.matrix
      );
      this.batches.birdBody.setMatrixAt(a.slot * parts.length + j, this.partMatrix);
    }
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1, flap = wingFlap.bias + Math.sin(now * wingFlap.frequency + a.phase) * wingFlap.amplitude;
      const [wingX, wingY, wingZ] = birdWing.pivot;
      t.position.set(side * wingX, wingY, wingZ);
      t.rotation.set(
        0,
        side * (1 - flight2) * wingFlap.foldYaw,
        (j ? 0 : Math.PI) + side * ((1 - flight2) * wingFlap.foldRoll + flight2 * flap)
      );
      t.scale.setScalar(1);
      t.updateMatrix();
      this.partMatrix.multiplyMatrices(this.birdRoot, t.matrix);
      this.batches.birdWing.setMatrixAt(a.slot * 2 + j, this.partMatrix);
    }
  }
  /** Refills one buffer each frame; stepWildlife only reads it. */
  collectThreats(dog2, animals) {
    const threats = this.threats;
    threats.length = 0;
    if (dog2) threats.push(dog2);
    for (const animal of animals) if (animal) threats.push(animal);
    for (const helper of this.level.helpers || []) if (helper) threats.push(helper);
    return threats;
  }
  update(dt, { dog: dog2, animals = [], camera: camera2, paused = false } = {}) {
    if (!this.level) return;
    dt = paused ? 0 : clamp(Number(dt) || 0, 0, 0.1);
    this.time += dt;
    stepWeather(this.weather, dt);
    const now = this.time, threats = this.collectThreats(dog2, animals);
    for (const a of this.wildlife) {
      stepWildlife(this.level, a, dt, threats, now, this.weather);
      if (!a.visible || a.hidden) {
        this.hideParts(a);
        continue;
      }
      if (a.kind === "bird") {
        this.poseBird(a, now);
        continue;
      }
      const flying = a.kind === "butterfly", squirrel2 = a.kind === "squirrel", rabbit2 = a.kind === "rabbit";
      const gaitPhase = ((a.gait || 0) % 1 + 1) % 1, airborne = gaitPhase < hop.airborneFraction, hopHeight = rabbit2 && a.moving && airborne ? Math.sin(gaitPhase / hop.airborneFraction * Math.PI) * hop.height : squirrel2 && a.moving ? Math.abs(Math.sin(gaitPhase * Math.PI * 2)) * scurry.bounce : 0, visibility = Math.max(0.06, 1 - (a.shelter || 0) * 0.94), groundY = terrainHeight(this.level, a.x, a.z), y = (squirrel2 ? scurry.baseHeight : rabbit2 ? hop.baseHeight : flying ? flutter.baseHeight : 1) + groundY + (flying ? Math.sin(now * flutter.bobFrequency + a.phase) * flutter.bobAmplitude : hopHeight) + (a.alert ? 0.08 : 0);
      if (squirrel2 || rabbit2) {
        const crouch = rabbit2 && !airborne ? hop.crouch : 1, hopPitch = rabbit2 && airborne ? hop.pitch * Math.sin(gaitPhase / hop.airborneFraction * Math.PI) : 0;
        const bodyRoll = squirrel2 && a.moving ? Math.sin(gaitPhase * Math.PI * 2) * scurry.roll : 0;
        this.pose(
          this.batches[`${a.kind}Body`],
          a.slot,
          a.x,
          y,
          a.z,
          visibility,
          visibility * crouch,
          visibility,
          a.heading,
          bodyRoll,
          hopPitch
        );
        const paws = pawParts[a.kind];
        for (let j = 0; j < paws.length; j++) {
          const p = paws[j], gait = a.moving ? rabbit2 && airborne ? Math.sin(gaitPhase / hop.airborneFraction * Math.PI) * hop.pawLift : Math.sin(gaitPhase * Math.PI * 2 + walk$1.phase[j]) * walk$1.pawLift : 0, localX = p.at[0] * visibility, localZ = p.at[2] * visibility, x = a.x + Math.cos(a.heading) * localX + Math.sin(a.heading) * localZ, z = a.z - Math.sin(a.heading) * localX + Math.cos(a.heading) * localZ;
          this.pose(
            this.batches[`${a.kind}Paw`],
            a.slot * paws.length + j,
            x,
            y + p.at[1] * visibility + gait + terrainHeight(this.level, x, z) - groundY,
            z,
            p.scale[0] * visibility,
            p.scale[1] * visibility,
            p.scale[2] * visibility,
            a.heading
          );
        }
      } else {
        const model = this.butterflyModel;
        const body2 = model?.body.scale;
        const wing = model?.wing.scale;
        const hinge = model?.hinge.position;
        this.pose(
          this.batches[`${a.kind}Body`],
          a.slot,
          a.x,
          y,
          a.z,
          (body2?.x ?? butterfly.body.scale[0] * butterfly.scale) * visibility,
          (body2?.y ?? butterfly.body.scale[1] * butterfly.scale) * visibility,
          (body2?.z ?? butterfly.body.scale[2] * butterfly.scale) * visibility,
          a.heading
        );
        let flap;
        if (model) {
          const elapsed2 = now + a.phase * model.duration / (2 * Math.PI);
          const rotation = model.flap.evaluate((elapsed2 % model.duration + model.duration) % model.duration);
          flap = 2 * Math.atan2(rotation[2], rotation[3]);
        } else {
          flap = flutter.flapBias + Math.sin(now * flutter.flapFrequency + a.phase) * flutter.flapAmplitude;
        }
        const wingLength = (wing?.x ?? butterfly.wing.scale[0] * butterfly.scale) * visibility;
        const wingOffset = (model?.wing.position.x ?? butterfly.wing.scale[0] * butterfly.scale) * visibility;
        const hingeX = (hinge?.x ?? butterfly.wing.pivot[0] * butterfly.scale) * visibility;
        const hingeY = y + (hinge?.y ?? butterfly.wing.pivot[1] * butterfly.scale) * visibility;
        const hingeZ = (hinge?.z ?? butterfly.wing.pivot[2] * butterfly.scale) * visibility;
        const reach = hingeX + Math.cos(flap) * wingOffset;
        const yawX = Math.cos(a.heading);
        const yawZ = -Math.sin(a.heading);
        for (let side = 0; side < 2; side++) {
          const sign = side === 0 ? -1 : 1;
          this.pose(
            model && side === 0 ? this.batches.butterflyWingLeft : this.batches.butterflyWing,
            model ? a.slot : a.slot * 2 + side,
            a.x + sign * yawX * reach - yawZ * hingeZ,
            hingeY + Math.sin(flap) * wingOffset,
            a.z + sign * yawZ * reach + yawX * hingeZ,
            wingLength,
            (wing?.y ?? butterfly.wing.scale[1] * butterfly.scale) * visibility,
            (wing?.z ?? butterfly.wing.scale[2] * butterfly.scale) * visibility,
            a.heading,
            sign * flap
          );
        }
      }
    }
    for (const m of this.batchList) m.instanceMatrix.needsUpdate = true;
    this.rainView?.update(dt, { weather: this.weather, camera: camera2, paused });
  }
  dispose() {
    this.clear();
    this.scene.remove(this.root);
    this.level = null;
  }
}
const gate = { "materials": { "wood": { "color": "#a97640", "roughness": 0.9 }, "metal": { "color": "#4e594b", "roughness": 0.7 }, "closed": { "color": "#ff382b", "toneMapped": false }, "open": { "color": "#32f56a", "toneMapped": false }, "core": { "color": "#fff5cf", "toneMapped": false }, "bezel": { "color": "#d1d5bd", "metalness": 0.3, "roughness": 0.6 } }, "post": { "height": 1.7, "width": 0.22, "depth": 0.3, "y": 0.85 }, "panel": { "span": 1.2, "railY": [0.45, 1.2], "railHeight": 0.15, "railDepth": 0.22, "upright": { "y": 0.82, "size": [0.14, 1.05, 0.19] }, "latch": { "edgeInset": 0.35, "y": 0.85, "size": [0.24, 0.28, 0.3] } }, "switch": { "bezelGeometry": [0.21, 0.21, 0.09, 16], "domeGeometry": [0.25, 16, 10], "plateScale": [0.64, 0.78, 0.14], "bezelScale": [1.34, 1, 1.34], "bezelPosition": [0, 0.12, 0.1], "buttonScale": [1, 1, 0.8], "buttonPosition": [0, 0.12, 0.2], "coreScale": [0.3, 0.3, 0.3], "corePosition": [-0.055, 0.27, 0.31], "halo": { "size": 32, "falloff": 2, "opacity": 0.45, "scale": [0.95, 0.95, 1] } } };
const stoneWall = { "shape": { "bevel": 0.34, "halfExtent": 0.5, "wear": 0.13, "wearFrequency": [11, 7, 9, 2.7], "wedge": 0.16, "dent": 0.06, "dentFrequency": [8, 5, 7, 2.3] }, "material": { "color": "#ffffff", "roughness": 1, "vertexColors": true }, "palette": ["#aba595", "#c2b59d", "#8b9189", "#c5bfac", "#969d97", "#aaa99b", "#858c7d", "#b4a28d"], "tint": { "light": "#eee7d5", "moss": "#68785a", "neutral": "#ffffff" }, "rows": { "base": { "nominalWidth": 1.24, "height": 0.29, "heightVariation": 0.105, "depth": 0.59 }, "fill": { "nominalWidth": 0.98, "centerY": 0.175, "centerYStep": 0.325, "centerVariation": 0.04, "depthStep": 0.055 }, "coping": { "nominalWidth": 0.48, "height": 0.19, "heightVariation": 0.2, "centerY": 1.1, "centerVariation": 0.055, "depth": 0.43 } } };
const assets = {
  gate,
  stoneWall
};
const Visible = 0;
const Deleted = 1;
const _v1 = new Vector3();
const _line3 = new Line3();
const _plane = new Plane();
const _closestPoint = new Vector3();
const _triangle = new Triangle();
class ConvexHull {
  /**
   * Constructs a new convex hull.
   */
  constructor() {
    this.tolerance = -1;
    this.faces = [];
    this.newFaces = [];
    this.assigned = new VertexList();
    this.unassigned = new VertexList();
    this.vertices = [];
  }
  /**
   * Computes to convex hull for the given array of points.
   *
   * @param {Array<Vector3>} points - The array of points in 3D space.
   * @return {ConvexHull} A reference to this convex hull.
   */
  setFromPoints(points) {
    if (points.length >= 4) {
      this.makeEmpty();
      for (let i = 0, l = points.length; i < l; i++) {
        this.vertices.push(new VertexNode(points[i]));
      }
      this._compute();
    }
    return this;
  }
  /**
   * Computes the convex hull of the given 3D object (including its descendants),
   * accounting for the world transforms of both the 3D object and its descendants.
   *
   * @param {Object3D} object - The 3D object to compute the convex hull for.
   * @return {ConvexHull} A reference to this convex hull.
   */
  setFromObject(object) {
    const points = [];
    object.updateMatrixWorld(true);
    object.traverse(function(node) {
      const geometry2 = node.geometry;
      if (geometry2 !== void 0) {
        const attribute2 = geometry2.attributes.position;
        if (attribute2 !== void 0) {
          for (let i = 0, l = attribute2.count; i < l; i++) {
            const point = new Vector3();
            point.fromBufferAttribute(attribute2, i).applyMatrix4(node.matrixWorld);
            points.push(point);
          }
        }
      }
    });
    return this.setFromPoints(points);
  }
  /**
   * Returns `true` if the given point lies in the convex hull.
   *
   * @param {Vector3} point - The point to test.
   * @return {boolean} Whether the given point lies in the convex hull or not.
   */
  containsPoint(point) {
    const faces = this.faces;
    for (let i = 0, l = faces.length; i < l; i++) {
      const face = faces[i];
      if (face.distanceToPoint(point) > this.tolerance) return false;
    }
    return true;
  }
  /**
   * Computes the intersections point of the given ray and this convex hull.
   *
   * @param {Ray} ray - The ray to test.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {?Vector3} The intersection point. Returns `null` if not intersection was detected.
   */
  intersectRay(ray, target2) {
    const faces = this.faces;
    let tNear = -Infinity;
    let tFar = Infinity;
    for (let i = 0, l = faces.length; i < l; i++) {
      const face = faces[i];
      const vN = face.distanceToPoint(ray.origin);
      const vD = face.normal.dot(ray.direction);
      if (vN > 0 && vD >= 0) return null;
      const t = vD !== 0 ? -vN / vD : 0;
      if (t <= 0) continue;
      if (vD > 0) {
        tFar = Math.min(t, tFar);
      } else {
        tNear = Math.max(t, tNear);
      }
      if (tNear > tFar) {
        return null;
      }
    }
    if (tNear !== -Infinity) {
      ray.at(tNear, target2);
    } else {
      ray.at(tFar, target2);
    }
    return target2;
  }
  /**
   * Returns `true` if the given ray intersects with this convex hull.
   *
   * @param {Ray} ray - The ray to test.
   * @return {boolean} Whether the given ray intersects with this convex hull or not.
   */
  intersectsRay(ray) {
    return this.intersectRay(ray, _v1) !== null;
  }
  /**
   * Makes the convex hull empty.
   *
   * @return {ConvexHull} A reference to this convex hull.
   */
  makeEmpty() {
    this.faces = [];
    this.vertices = [];
    return this;
  }
  // private
  /**
   * Adds a vertex to the 'assigned' list of vertices and assigns it to the given face.
   *
   * @private
   * @param {VertexNode} vertex - The vertex to add.
   * @param {Face} face - The target face.
   * @return {ConvexHull} A reference to this convex hull.
   */
  _addVertexToFace(vertex, face) {
    vertex.face = face;
    if (face.outside === null) {
      this.assigned.append(vertex);
    } else {
      this.assigned.insertBefore(face.outside, vertex);
    }
    face.outside = vertex;
    return this;
  }
  /**
   * Removes a vertex from the 'assigned' list of vertices and from the given face.
   * It also makes sure that the link from 'face' to the first vertex it sees in 'assigned'
   * is linked correctly after the removal.
   *
   * @private
   * @param {VertexNode} vertex - The vertex to remove.
   * @param {Face} face - The target face.
   * @return {ConvexHull} A reference to this convex hull.
   */
  _removeVertexFromFace(vertex, face) {
    if (vertex === face.outside) {
      if (vertex.next !== null && vertex.next.face === face) {
        face.outside = vertex.next;
      } else {
        face.outside = null;
      }
    }
    this.assigned.remove(vertex);
    return this;
  }
  /**
   * Removes all the visible vertices that a given face is able to see which are stored in
   * the 'assigned' vertex list.
   *
   * @private
   * @param {Face} face - The target face.
   * @return {VertexNode|undefined} A reference to this convex hull.
   */
  _removeAllVerticesFromFace(face) {
    if (face.outside !== null) {
      const start = face.outside;
      let end = face.outside;
      while (end.next !== null && end.next.face === face) {
        end = end.next;
      }
      this.assigned.removeSubList(start, end);
      start.prev = end.next = null;
      face.outside = null;
      return start;
    }
  }
  /**
   * Removes all the visible vertices that `face` is able to see.
   *
   * - If `absorbingFace` doesn't exist, then all the removed vertices will be added to the 'unassigned' vertex list.
   * - If `absorbingFace` exists, then this method will assign all the vertices of 'face' that can see 'absorbingFace'.
   * - If a vertex cannot see `absorbingFace`, it's added to the 'unassigned' vertex list.
   *
   * @private
   * @param {Face} face - The given face.
   * @param {Face} [absorbingFace] - An optional face that tries to absorb the vertices of the first face.
   * @return {ConvexHull} A reference to this convex hull.
   */
  _deleteFaceVertices(face, absorbingFace) {
    const faceVertices = this._removeAllVerticesFromFace(face);
    if (faceVertices !== void 0) {
      if (absorbingFace === void 0) {
        this.unassigned.appendChain(faceVertices);
      } else {
        let vertex = faceVertices;
        do {
          const nextVertex = vertex.next;
          const distance2 = absorbingFace.distanceToPoint(vertex.point);
          if (distance2 > this.tolerance) {
            this._addVertexToFace(vertex, absorbingFace);
          } else {
            this.unassigned.append(vertex);
          }
          vertex = nextVertex;
        } while (vertex !== null);
      }
    }
    return this;
  }
  /**
   * Reassigns as many vertices as possible from the unassigned list to the new faces.
   *
   * @private
   * @param {Array<Face>} newFaces - The new faces.
   * @return {ConvexHull} A reference to this convex hull.
   */
  _resolveUnassignedPoints(newFaces) {
    if (this.unassigned.isEmpty() === false) {
      let vertex = this.unassigned.first();
      do {
        const nextVertex = vertex.next;
        let maxDistance = this.tolerance;
        let maxFace = null;
        for (let i = 0; i < newFaces.length; i++) {
          const face = newFaces[i];
          if (face.mark === Visible) {
            const distance2 = face.distanceToPoint(vertex.point);
            if (distance2 > maxDistance) {
              maxDistance = distance2;
              maxFace = face;
            }
            if (maxDistance > 1e3 * this.tolerance) break;
          }
        }
        if (maxFace !== null) {
          this._addVertexToFace(vertex, maxFace);
        }
        vertex = nextVertex;
      } while (vertex !== null);
    }
    return this;
  }
  /**
   * Computes the extremes values (min/max vectors) which will be used to
   * compute the initial hull.
   *
   * @private
   * @return {Object} The extremes.
   */
  _computeExtremes() {
    const min = new Vector3();
    const max = new Vector3();
    const minVertices = [];
    const maxVertices = [];
    for (let i = 0; i < 3; i++) {
      minVertices[i] = maxVertices[i] = this.vertices[0];
    }
    min.copy(this.vertices[0].point);
    max.copy(this.vertices[0].point);
    for (let i = 0, l = this.vertices.length; i < l; i++) {
      const vertex = this.vertices[i];
      const point = vertex.point;
      for (let j = 0; j < 3; j++) {
        if (point.getComponent(j) < min.getComponent(j)) {
          min.setComponent(j, point.getComponent(j));
          minVertices[j] = vertex;
        }
      }
      for (let j = 0; j < 3; j++) {
        if (point.getComponent(j) > max.getComponent(j)) {
          max.setComponent(j, point.getComponent(j));
          maxVertices[j] = vertex;
        }
      }
    }
    this.tolerance = 3 * Number.EPSILON * (Math.max(Math.abs(min.x), Math.abs(max.x)) + Math.max(Math.abs(min.y), Math.abs(max.y)) + Math.max(Math.abs(min.z), Math.abs(max.z)));
    return { min: minVertices, max: maxVertices };
  }
  /**
   * Computes the initial simplex assigning to its faces all the points that are
   * candidates to form part of the hull.
   *
   * @private
   * @return {ConvexHull} A reference to this convex hull.
   */
  _computeInitialHull() {
    const vertices = this.vertices;
    const extremes = this._computeExtremes();
    const min = extremes.min;
    const max = extremes.max;
    let maxDistance = 0;
    let index = 0;
    for (let i = 0; i < 3; i++) {
      const distance2 = max[i].point.getComponent(i) - min[i].point.getComponent(i);
      if (distance2 > maxDistance) {
        maxDistance = distance2;
        index = i;
      }
    }
    const v0 = min[index];
    const v1 = max[index];
    let v2;
    let v3;
    maxDistance = 0;
    _line3.set(v0.point, v1.point);
    for (let i = 0, l = this.vertices.length; i < l; i++) {
      const vertex = vertices[i];
      if (vertex !== v0 && vertex !== v1) {
        _line3.closestPointToPoint(vertex.point, true, _closestPoint);
        const distance2 = _closestPoint.distanceToSquared(vertex.point);
        if (distance2 > maxDistance) {
          maxDistance = distance2;
          v2 = vertex;
        }
      }
    }
    maxDistance = -1;
    _plane.setFromCoplanarPoints(v0.point, v1.point, v2.point);
    for (let i = 0, l = this.vertices.length; i < l; i++) {
      const vertex = vertices[i];
      if (vertex !== v0 && vertex !== v1 && vertex !== v2) {
        const distance2 = Math.abs(_plane.distanceToPoint(vertex.point));
        if (distance2 > maxDistance) {
          maxDistance = distance2;
          v3 = vertex;
        }
      }
    }
    const faces = [];
    if (_plane.distanceToPoint(v3.point) < 0) {
      faces.push(
        Face.create(v0, v1, v2),
        Face.create(v3, v1, v0),
        Face.create(v3, v2, v1),
        Face.create(v3, v0, v2)
      );
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        faces[i + 1].getEdge(2).setTwin(faces[0].getEdge(j));
        faces[i + 1].getEdge(1).setTwin(faces[j + 1].getEdge(0));
      }
    } else {
      faces.push(
        Face.create(v0, v2, v1),
        Face.create(v3, v0, v1),
        Face.create(v3, v1, v2),
        Face.create(v3, v2, v0)
      );
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        faces[i + 1].getEdge(2).setTwin(faces[0].getEdge((3 - i) % 3));
        faces[i + 1].getEdge(0).setTwin(faces[j + 1].getEdge(1));
      }
    }
    for (let i = 0; i < 4; i++) {
      this.faces.push(faces[i]);
    }
    for (let i = 0, l = vertices.length; i < l; i++) {
      const vertex = vertices[i];
      if (vertex !== v0 && vertex !== v1 && vertex !== v2 && vertex !== v3) {
        maxDistance = this.tolerance;
        let maxFace = null;
        for (let j = 0; j < 4; j++) {
          const distance2 = this.faces[j].distanceToPoint(vertex.point);
          if (distance2 > maxDistance) {
            maxDistance = distance2;
            maxFace = this.faces[j];
          }
        }
        if (maxFace !== null) {
          this._addVertexToFace(vertex, maxFace);
        }
      }
    }
    return this;
  }
  /**
   * Removes inactive (e.g. deleted) faces from the internal face list.
   *
   * @private
   * @return {ConvexHull} A reference to this convex hull.
   */
  _reindexFaces() {
    const activeFaces = [];
    for (let i = 0; i < this.faces.length; i++) {
      const face = this.faces[i];
      if (face.mark === Visible) {
        activeFaces.push(face);
      }
    }
    this.faces = activeFaces;
    return this;
  }
  /**
   * Finds the next vertex to create faces with the current hull.
   *
   * - Let the initial face be the first face existing in the 'assigned' vertex list.
   * - If a face doesn't exist then return since there're no vertices left.
   * - Otherwise for each vertex that face sees find the one furthest away from it.
   *
   * @private
   * @return {?VertexNode} The next vertex to add.
   */
  _nextVertexToAdd() {
    if (this.assigned.isEmpty() === false) {
      let eyeVertex, maxDistance = 0;
      const eyeFace = this.assigned.first().face;
      let vertex = eyeFace.outside;
      do {
        const distance2 = eyeFace.distanceToPoint(vertex.point);
        if (distance2 > maxDistance) {
          maxDistance = distance2;
          eyeVertex = vertex;
        }
        vertex = vertex.next;
      } while (vertex !== null && vertex.face === eyeFace);
      return eyeVertex;
    }
  }
  /**
   * Computes a chain of half edges in CCW order called the 'horizon'. For an edge
   * to be part of the horizon it must join a face that can see 'eyePoint' and a face
   * that cannot see 'eyePoint'.
   *
   * @private
   * @param {Vector3} eyePoint - The 3D-coordinates of a point.
   * @param {HalfEdge} crossEdge - The edge used to jump to the current face.
   * @param {Face} face - The current face being tested.
   * @param {Array<HalfEdge>} horizon - The edges that form part of the horizon in CCW order.
   * @return {ConvexHull} A reference to this convex hull.
   */
  _computeHorizon(eyePoint, crossEdge, face, horizon) {
    this._deleteFaceVertices(face);
    face.mark = Deleted;
    let edge;
    if (crossEdge === null) {
      edge = crossEdge = face.getEdge(0);
    } else {
      edge = crossEdge.next;
    }
    do {
      const twinEdge = edge.twin;
      const oppositeFace = twinEdge.face;
      if (oppositeFace.mark === Visible) {
        if (oppositeFace.distanceToPoint(eyePoint) > this.tolerance) {
          this._computeHorizon(eyePoint, twinEdge, oppositeFace, horizon);
        } else {
          horizon.push(edge);
        }
      }
      edge = edge.next;
    } while (edge !== crossEdge);
    return this;
  }
  /**
   * Creates a face with the vertices 'eyeVertex.point', 'horizonEdge.tail' and 'horizonEdge.head'
   * in CCW order. All the half edges are created in CCW order thus the face is always pointing
   * outside the hull.
   *
   * @private
   * @param {VertexNode} eyeVertex - The vertex that is added to the hull.
   * @param {HalfEdge} horizonEdge - A single edge of the horizon.
   * @return {HalfEdge} The half edge whose vertex is the eyeVertex.
   */
  _addAdjoiningFace(eyeVertex, horizonEdge) {
    const face = Face.create(eyeVertex, horizonEdge.tail(), horizonEdge.head());
    this.faces.push(face);
    face.getEdge(-1).setTwin(horizonEdge.twin);
    return face.getEdge(0);
  }
  /**
   * Adds 'horizon.length' faces to the hull, each face will be linked with the horizon
   * opposite face and the face on the left/right.
   *
   * @private
   * @param {VertexNode} eyeVertex - The vertex that is added to the hull.
   * @param {Array<HalfEdge>} horizon - The horizon.
   * @return {ConvexHull} A reference to this convex hull.
   */
  _addNewFaces(eyeVertex, horizon) {
    this.newFaces = [];
    let firstSideEdge = null;
    let previousSideEdge = null;
    for (let i = 0; i < horizon.length; i++) {
      const horizonEdge = horizon[i];
      const sideEdge = this._addAdjoiningFace(eyeVertex, horizonEdge);
      if (firstSideEdge === null) {
        firstSideEdge = sideEdge;
      } else {
        sideEdge.next.setTwin(previousSideEdge);
      }
      this.newFaces.push(sideEdge.face);
      previousSideEdge = sideEdge;
    }
    firstSideEdge.next.setTwin(previousSideEdge);
    return this;
  }
  /**
   * Adds a vertex to the hull with the following algorithm:
   *
   * - Compute the 'horizon' which is a chain of half edges. For an edge to belong to this group
   * it must be the edge connecting a face that can see 'eyeVertex' and a face which cannot see 'eyeVertex'.
   * - All the faces that can see 'eyeVertex' have its visible vertices removed from the assigned vertex list.
   * - A new set of faces is created with each edge of the 'horizon' and 'eyeVertex'. Each face is connected
   * with the opposite horizon face and the face on the left/right.
   * - The vertices removed from all the visible faces are assigned to the new faces if possible.
   *
   * @private
   * @param {VertexNode} eyeVertex - The vertex to add.
   * @return {ConvexHull} A reference to this convex hull.
   */
  _addVertexToHull(eyeVertex) {
    const horizon = [];
    this.unassigned.clear();
    this._removeVertexFromFace(eyeVertex, eyeVertex.face);
    this._computeHorizon(eyeVertex.point, null, eyeVertex.face, horizon);
    this._addNewFaces(eyeVertex, horizon);
    this._resolveUnassignedPoints(this.newFaces);
    return this;
  }
  /**
   * Cleans up internal properties after computing the convex hull.
   *
   * @private
   * @return {ConvexHull} A reference to this convex hull.
   */
  _cleanup() {
    this.assigned.clear();
    this.unassigned.clear();
    this.newFaces = [];
    return this;
  }
  /**
   * Starts the execution of the quick hull algorithm.
   *
   * @private
   * @return {ConvexHull} A reference to this convex hull.
   */
  _compute() {
    let vertex;
    this._computeInitialHull();
    while ((vertex = this._nextVertexToAdd()) !== void 0) {
      this._addVertexToHull(vertex);
    }
    this._reindexFaces();
    this._cleanup();
    return this;
  }
}
class Face {
  /**
   * Constructs a new face.
   */
  constructor() {
    this.normal = new Vector3();
    this.midpoint = new Vector3();
    this.area = 0;
    this.constant = 0;
    this.outside = null;
    this.mark = Visible;
    this.edge = null;
  }
  /**
   * Creates a face from the given vertex nodes.
   *
   * @private
   * @param {VertexNode} a - The first vertex node.
   * @param {VertexNode} b - The second vertex node.
   * @param {VertexNode} c - The third vertex node.
   * @return {Face} The created face.
   */
  static create(a, b, c) {
    const face = new Face();
    const e0 = new HalfEdge(a, face);
    const e1 = new HalfEdge(b, face);
    const e2 = new HalfEdge(c, face);
    e0.next = e2.prev = e1;
    e1.next = e0.prev = e2;
    e2.next = e1.prev = e0;
    face.edge = e0;
    return face.compute();
  }
  /**
   * Returns an edge by the given index.
   *
   * @private
   * @param {number} i - The edge index.
   * @return {HalfEdge} The edge.
   */
  getEdge(i) {
    let edge = this.edge;
    while (i > 0) {
      edge = edge.next;
      i--;
    }
    while (i < 0) {
      edge = edge.prev;
      i++;
    }
    return edge;
  }
  /**
   * Computes all properties of the face.
   *
   * @private
   * @return {Face} A reference to this face.
   */
  compute() {
    const a = this.edge.tail();
    const b = this.edge.head();
    const c = this.edge.next.head();
    _triangle.set(a.point, b.point, c.point);
    _triangle.getNormal(this.normal);
    _triangle.getMidpoint(this.midpoint);
    this.area = _triangle.getArea();
    this.constant = this.normal.dot(this.midpoint);
    return this;
  }
  /**
   * Returns the signed distance from a given point to the plane representation of this face.
   *
   * @private
   * @param {Vector3} point - The point to compute the distance to.
   * @return {number} The distance.
   */
  distanceToPoint(point) {
    return this.normal.dot(point) - this.constant;
  }
}
class HalfEdge {
  /**
   * Constructs a new half edge.
   *
   * @param {VertexNode} vertex - A reference to its destination vertex.
   * @param {Face} face - A reference to its face.
   */
  constructor(vertex, face) {
    this.vertex = vertex;
    this.prev = null;
    this.next = null;
    this.twin = null;
    this.face = face;
  }
  /**
   * Returns the destination vertex.
   *
   * @private
   * @return {VertexNode} The destination vertex.
   */
  head() {
    return this.vertex;
  }
  /**
   * Returns the origin vertex.
   *
   * @private
   * @return {?VertexNode} The destination vertex.
   */
  tail() {
    return this.prev ? this.prev.vertex : null;
  }
  /**
   * Returns the Euclidean length (straight-line length) of the edge.
   *
   * @private
   * @return {number} The edge's length.
   */
  length() {
    const head2 = this.head();
    const tail2 = this.tail();
    if (tail2 !== null) {
      return tail2.point.distanceTo(head2.point);
    }
    return -1;
  }
  /**
   * Returns the square of the Euclidean length (straight-line length) of the edge.
   *
   * @private
   * @return {number} The square of the edge's length.
   */
  lengthSquared() {
    const head2 = this.head();
    const tail2 = this.tail();
    if (tail2 !== null) {
      return tail2.point.distanceToSquared(head2.point);
    }
    return -1;
  }
  /**
   * Sets the twin edge of this half-edge. It also ensures that the twin reference
   * of the given half-edge is correctly set.
   *
   * @private
   * @param {HalfEdge} edge - The twin edge to set.
   * @return {HalfEdge} A reference to this edge.
   */
  setTwin(edge) {
    this.twin = edge;
    edge.twin = this;
    return this;
  }
}
class VertexNode {
  /**
   * Constructs a new vertex node.
   *
   * @param {Vector3} point - A point in 3D space.
   */
  constructor(point) {
    this.point = point;
    this.prev = null;
    this.next = null;
    this.face = null;
  }
}
class VertexList {
  /**
   * Constructs a new vertex list.
   */
  constructor() {
    this.head = null;
    this.tail = null;
  }
  /**
   * Returns the head reference.
   *
   * @private
   * @return {VertexNode} The head reference.
   */
  first() {
    return this.head;
  }
  /**
   * Returns the tail reference.
   *
   * @private
   * @return {VertexNode} The tail reference.
   */
  last() {
    return this.tail;
  }
  /**
   * Clears the linked list.
   *
   * @private
   * @return {VertexList} A reference to this vertex list.
   */
  clear() {
    this.head = this.tail = null;
    return this;
  }
  /**
   * Inserts a vertex before a target vertex.
   *
   * @private
   * @param {VertexNode} target - The target.
   * @param {VertexNode} vertex - The vertex to insert.
   * @return {VertexList} A reference to this vertex list.
   */
  insertBefore(target2, vertex) {
    vertex.prev = target2.prev;
    vertex.next = target2;
    if (vertex.prev === null) {
      this.head = vertex;
    } else {
      vertex.prev.next = vertex;
    }
    target2.prev = vertex;
    return this;
  }
  /**
   * Inserts a vertex after a target vertex.
   *
   * @private
   * @param {VertexNode} target - The target.
   * @param {VertexNode} vertex - The vertex to insert.
   * @return {VertexList} A reference to this vertex list.
   */
  insertAfter(target2, vertex) {
    vertex.prev = target2;
    vertex.next = target2.next;
    if (vertex.next === null) {
      this.tail = vertex;
    } else {
      vertex.next.prev = vertex;
    }
    target2.next = vertex;
    return this;
  }
  /**
   * Appends a vertex to this vertex list.
   *
   * @private
   * @param {VertexNode} vertex - The vertex to append.
   * @return {VertexList} A reference to this vertex list.
   */
  append(vertex) {
    if (this.head === null) {
      this.head = vertex;
    } else {
      this.tail.next = vertex;
    }
    vertex.prev = this.tail;
    vertex.next = null;
    this.tail = vertex;
    return this;
  }
  /**
   * Appends a chain of vertices where the given vertex is the head.
   *
   * @private
   * @param {VertexNode} vertex - The head vertex of a chain of vertices.
   * @return {VertexList} A reference to this vertex list.
   */
  appendChain(vertex) {
    if (this.head === null) {
      this.head = vertex;
    } else {
      this.tail.next = vertex;
    }
    vertex.prev = this.tail;
    while (vertex.next !== null) {
      vertex = vertex.next;
    }
    this.tail = vertex;
    return this;
  }
  /**
   * Removes a vertex from the linked list.
   *
   * @private
   * @param {VertexNode} vertex - The vertex to remove.
   * @return {VertexList} A reference to this vertex list.
   */
  remove(vertex) {
    if (vertex.prev === null) {
      this.head = vertex.next;
    } else {
      vertex.prev.next = vertex.next;
    }
    if (vertex.next === null) {
      this.tail = vertex.prev;
    } else {
      vertex.next.prev = vertex.prev;
    }
    return this;
  }
  /**
   * Removes a sublist of vertices from the linked list.
   *
   * @private
   * @param {VertexNode} a - The head of the sublist.
   * @param {VertexNode} b - The tail of the sublist.
   * @return {VertexList} A reference to this vertex list.
   */
  removeSubList(a, b) {
    if (a.prev === null) {
      this.head = b.next;
    } else {
      a.prev.next = b.next;
    }
    if (b.next === null) {
      this.tail = a.prev;
    } else {
      b.next.prev = a.prev;
    }
    return this;
  }
  /**
   * Returns `true` if the linked list is empty.
   *
   * @private
   * @return {boolean} Whether the linked list is empty or not.
   */
  isEmpty() {
    return this.head === null;
  }
}
class ConvexGeometry extends BufferGeometry {
  /**
   * Constructs a new convex geometry.
   *
   * @param {Array<Vector3>} points - An array of points in 3D space which should be enclosed by the convex hull.
   */
  constructor(points = []) {
    super();
    const vertices = [];
    const normals = [];
    const convexHull = new ConvexHull().setFromPoints(points);
    const faces = convexHull.faces;
    for (let i = 0; i < faces.length; i++) {
      const face = faces[i];
      let edge = face.edge;
      do {
        const point = edge.head().point;
        vertices.push(point.x, point.y, point.z);
        normals.push(face.normal.x, face.normal.y, face.normal.z);
        edge = edge.next;
      } while (edge !== face.edge);
    }
    this.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    this.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  }
}
function ownedGroup() {
  const group = new Group(), geometries = /* @__PURE__ */ new Set(), materials = /* @__PURE__ */ new Set(), textures2 = /* @__PURE__ */ new Set();
  group.ownGeometry = (value) => (geometries.add(value), value);
  group.ownMaterial = (value) => (materials.add(value), value);
  group.ownTexture = (value) => (textures2.add(value), value);
  group.dispose = () => {
    group.traverse((object) => {
      if (object.isInstancedMesh) object.dispose();
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures2.forEach((t) => t.dispose());
  };
  return group;
}
function createGateView(gates = [], groundHeight2 = () => 0) {
  const { materials, post, panel: panelAsset, switch: switchAsset } = assets.gate;
  const group = ownedGroup(), wood = group.ownMaterial(new MeshStandardMaterial(materials.wood)), metal = group.ownMaterial(new MeshStandardMaterial(materials.metal));
  const cube = group.ownGeometry(new BoxGeometry(1, 1, 1)), panels = [];
  const lightGeometry = group.ownGeometry(new CylinderGeometry(...switchAsset.bezelGeometry)), dome = group.ownGeometry(new SphereGeometry(...switchAsset.domeGeometry));
  const red = group.ownMaterial(new MeshBasicMaterial(materials.closed)), green = group.ownMaterial(new MeshBasicMaterial(materials.open));
  const hot = group.ownMaterial(new MeshBasicMaterial(materials.core));
  const { size, falloff, opacity } = switchAsset.halo;
  const radius = (size - 1) / 2;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4, r = Math.hypot((x - radius) / radius, (y - radius) / radius);
      pixels[i] = pixels[i + 1] = pixels[i + 2] = 255;
      pixels[i + 3] = Math.round(255 * Math.max(0, 1 - r) ** falloff);
    }
  const haloMap = group.ownTexture(new DataTexture(pixels, size, size));
  haloMap.magFilter = haloMap.minFilter = LinearFilter;
  haloMap.needsUpdate = true;
  const haloMaterial = (color) => group.ownMaterial(
    new SpriteMaterial({
      map: haloMap,
      color,
      transparent: true,
      opacity,
      blending: AdditiveBlending,
      depthTest: true,
      depthWrite: false,
      toneMapped: false
    })
  );
  const redHalo = haloMaterial(materials.closed.color), greenHalo = haloMaterial(materials.open.color);
  const bezel = group.ownMaterial(new MeshStandardMaterial(materials.bezel));
  const pending = /* @__PURE__ */ new Map();
  const box2 = (parent, x, y, w, h, d, material2) => {
    let byMaterial = pending.get(parent);
    if (!byMaterial) pending.set(parent, byMaterial = /* @__PURE__ */ new Map());
    let parts = byMaterial.get(material2);
    if (!parts) byMaterial.set(material2, parts = []);
    parts.push({ x, y, w, h, d });
  };
  for (const gate2 of gates.filter((g) => g.operable)) {
    const local = new Group();
    local.position.set(gate2.x, groundHeight2(gate2.x, gate2.z), gate2.z);
    local.rotation.y = gate2.heading;
    const groundAt = (x) => groundHeight2(gate2.x + Math.cos(gate2.heading) * x, gate2.z - Math.sin(gate2.heading) * x);
    local.userData.groundAt = groundAt;
    local.userData.baseHeight = local.position.y;
    group.add(local);
    for (const x of [-gate2.width / 2, gate2.width / 2])
      box2(local, x, post.y, post.width, post.height, post.depth, metal);
    const panel = new Group();
    panel.name = "gate-panel";
    panel.userData = { ...local.userData };
    local.add(panel);
    const railSpans = Math.ceil(gate2.width / panelAsset.span), railWidth = gate2.width / railSpans;
    for (const y of panelAsset.railY)
      for (let i = 0; i < railSpans; i++)
        box2(
          panel,
          -gate2.width / 2 + railWidth * (i + 0.5),
          y,
          railWidth,
          panelAsset.railHeight,
          panelAsset.railDepth,
          wood
        );
    for (let i = 0; i <= railSpans; i++)
      box2(
        panel,
        -gate2.width / 2 + gate2.width * i / railSpans,
        panelAsset.upright.y,
        ...panelAsset.upright.size,
        wood
      );
    box2(panel, gate2.width / 2 - panelAsset.latch.edgeInset, panelAsset.latch.y, ...panelAsset.latch.size, metal);
    const buttons = gateSwitchPanels(gate2).map((point) => {
      const housing = new Group();
      housing.name = "gate-switch-panel";
      housing.position.set(point.x, point.y + groundHeight2(point.x, point.z), point.z);
      housing.rotation.y = point.heading;
      group.add(housing);
      const plate = new Mesh(cube, metal);
      plate.scale.set(...switchAsset.plateScale);
      plate.castShadow = plate.receiveShadow = true;
      housing.add(plate);
      const ring = new Mesh(lightGeometry, bezel);
      ring.rotation.x = Math.PI / 2;
      ring.scale.set(...switchAsset.bezelScale);
      ring.position.set(...switchAsset.bezelPosition);
      housing.add(ring);
      const button = new Mesh(dome, red);
      button.name = "gate-button";
      button.userData.dynamicScenery = true;
      button.scale.set(...switchAsset.buttonScale);
      button.position.set(...switchAsset.buttonPosition);
      housing.add(button);
      const highlight = new Mesh(dome, hot);
      highlight.name = "gate-light-core";
      highlight.scale.set(...switchAsset.coreScale);
      highlight.position.set(...switchAsset.corePosition);
      housing.add(highlight);
      const halo2 = new Sprite(redHalo);
      halo2.name = "gate-light-halo";
      halo2.position.copy(button.position);
      halo2.scale.set(...switchAsset.halo.scale);
      housing.add(halo2);
      return { button, halo: halo2 };
    });
    panels.push({ gate: gate2, panel, buttons });
  }
  const matrix = new Matrix4(), scale = new Vector3(), batches = [];
  for (const [parent, byMaterial] of pending)
    for (const [material2, parts] of byMaterial) {
      const mesh2 = new InstancedMesh(cube, material2, parts.length);
      batches.push({ parent, parts, mesh: mesh2 });
      mesh2.castShadow = mesh2.receiveShadow = true;
      parent.add(mesh2);
    }
  const supportBatch = ({ parent, parts, mesh: mesh2 }) => {
    const slide = parent.name === "gate-panel" ? parent.position.x : 0;
    parts.forEach((part, i) => {
      const at = (x) => parent.userData.groundAt(x + slide), horizontal = part.w > part.h;
      const first = horizontal ? at(part.x - part.w / 2) : at(part.x), last2 = horizontal ? at(part.x + part.w / 2) : first;
      const rise = last2 - first, grade = horizontal ? Math.atan2(rise, part.w) : 0;
      matrix.makeRotationZ(grade);
      matrix.scale(scale.set(horizontal ? Math.hypot(part.w, rise) : part.w, part.h, part.d));
      matrix.setPosition(
        part.x,
        part.y + (first + last2) / 2 - parent.userData.baseHeight - (parent.name === "gate-panel" ? parent.position.y : 0),
        0
      );
      mesh2.setMatrixAt(i, matrix);
    });
    mesh2.instanceMatrix.needsUpdate = true;
    mesh2.computeBoundingBox();
    mesh2.computeBoundingSphere();
  };
  for (const batch of batches) supportBatch(batch);
  group.update = () => {
    for (const { gate: gate2, panel, buttons } of panels) {
      const slide = gate2.open ? -gate2.width : 0;
      if (panel.position.x !== slide) {
        panel.position.x = slide;
        panel.position.y = panel.userData.groundAt(slide) - panel.userData.baseHeight;
        for (const batch of batches) if (batch.parent === panel) supportBatch(batch);
      }
      for (const { button, halo: halo2 } of buttons) {
        button.material = gate2.open ? green : red;
        halo2.material = gate2.open ? greenHalo : redHalo;
      }
    }
  };
  group.update();
  return group;
}
function wallRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = Math.imul(state, 1664525) + 1013904223 >>> 0;
    return state / 4294967296;
  };
}
function clayStone(variant) {
  const { shape, tint } = assets.stoneWall;
  const points = [];
  for (let axis = 0; axis < 3; axis++)
    for (const side of [-1, 1])
      for (const u of [-0.34, shape.bevel])
        for (const v2 of [-0.34, shape.bevel]) {
          const point = new Vector3();
          point.setComponent(axis, side * shape.halfExtent);
          point.setComponent((axis + 1) % 3, u);
          point.setComponent((axis + 2) % 3, v2);
          const wear = 1 + shape.wear * Math.sin(
            point.x * shape.wearFrequency[0] + point.y * shape.wearFrequency[1] + point.z * shape.wearFrequency[2] + variant * shape.wearFrequency[3]
          );
          point.multiplyScalar(wear);
          point.x += point.y * (variant - 1) * shape.wedge;
          points.push(point);
        }
  const source2 = new ConvexGeometry(points), positions = source2.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    const dent = 1 + shape.dent * Math.sin(
      x * shape.dentFrequency[0] + y * shape.dentFrequency[1] + z * shape.dentFrequency[2] + variant * shape.dentFrequency[3]
    );
    positions.setXYZ(i, x * dent, y * dent, z * dent);
  }
  source2.deleteAttribute("normal");
  const geometry2 = mergeVertices(source2);
  source2.dispose();
  geometry2.computeBoundingBox();
  const size = new Vector3(), center2 = new Vector3();
  geometry2.boundingBox.getSize(size);
  geometry2.boundingBox.getCenter(center2);
  geometry2.translate(-center2.x, -center2.y, -center2.z);
  geometry2.scale(1 / size.x, 1 / size.y, 1 / size.z);
  geometry2.computeVertexNormals();
  geometry2.computeBoundingBox();
  const colors = [], p = geometry2.attributes.position, light = new Color(tint.light), moss = new Color(tint.moss), neutral = new Color(tint.neutral), shade = new Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const patch = Math.sin(x * 15 + z * 13 + variant * 3) * Math.sin(y * 11 - z * 9);
    shade.copy(neutral).multiplyScalar(0.91 + 0.09 * Math.sin(x * 8 + y * 12 + z * 6 + variant));
    if (patch > 0.24) shade.lerp(light, (patch - 0.24) * 0.42);
    if (y < -0.05 && patch < 0.3) shade.lerp(moss, Math.min(0.34, (-y + 0.05) * 0.55));
    colors.push(shade.r, shade.g, shade.b);
  }
  geometry2.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry2;
}
function createStoneWallView(segments = [], groundHeight2 = () => 0) {
  const { material: materialData, palette: palette2, rows } = assets.stoneWall;
  const group = ownedGroup(), material2 = group.ownMaterial(new MeshStandardMaterial(materialData));
  const batches = [[], [], []];
  for (const segment of segments.filter((s) => s.material === "stone")) {
    const { a, b } = segment, length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < 1e-3) continue;
    const random = wallRandom(Math.round(a.x * 997 + a.z * 7919 + b.x * 104729 + b.z * 1543)), yaw = -Math.atan2(b.z - a.z, b.x - a.x);
    for (let row = 0; row < 4; row++) {
      const coping = row === 3, profile2 = coping ? rows.coping : rows.base, nominal = row === 1 || row === 2 ? rows.fill.nominalWidth : profile2.nominalWidth;
      const count = Math.max(1, Math.ceil(length / nominal)), weights = Array.from({ length: count }, () => 0.45 + random() * 1.2), sum = weights.reduce((v2, w) => v2 + w, 0);
      let start = 0;
      for (const weight of weights) {
        const span = length * weight / sum, end = start + span, mid = (start + end) / 2;
        const width = Math.max(1e-4, span - Math.min(0.018, span * 0.08));
        const height = profile2.height + random() * profile2.heightVariation;
        const startHeight = groundHeight2(a.x + (b.x - a.x) * start / length, a.z + (b.z - a.z) * start / length);
        const endHeight = groundHeight2(a.x + (b.x - a.x) * end / length, a.z + (b.z - a.z) * end / length);
        const grade = Math.atan2(endHeight - startHeight, span);
        const tilt = grade + (random() - 0.5) * 2 * Math.min(0.065, width / (height * 2));
        const sine = Math.abs(Math.sin(tilt)), cosine = Math.cos(tilt);
        const fittedWidth = Math.max(1e-5, (width - height * sine) / cosine);
        const contour = Math.sin(mid * 0.79 + a.x * 0.13 + a.z * 0.17) * 0.035;
        const reverse = random() < 0.5;
        batches[Math.floor(random() * 3)].push({
          x: a.x + (b.x - a.x) * mid / length,
          z: a.z + (b.z - a.z) * mid / length,
          yaw: yaw + (reverse ? Math.PI : 0),
          tilt: reverse ? -tilt : tilt,
          y: groundHeight2(a.x + (b.x - a.x) * mid / length, a.z + (b.z - a.z) * mid / length) + (row === 0 ? height / 2 + 5e-3 : coping ? rows.coping.centerY + contour + (random() - 0.5) * rows.coping.centerVariation : rows.fill.centerY + row * rows.fill.centerYStep + contour + (random() - 0.5) * rows.fill.centerVariation),
          width: fittedWidth,
          height,
          depth: (coping ? rows.coping.depth : rows.base.depth - row * rows.fill.depthStep) * (0.94 + random() * 0.06),
          color: palette2[Math.floor(random() * palette2.length)]
        });
        start = end;
      }
    }
  }
  const matrix = new Matrix4(), q = new Quaternion(), roll2 = new Quaternion(), axis = new Vector3(0, 1, 0), rollAxis = new Vector3(0, 0, 1), scale = new Vector3(), position = new Vector3(), color = new Color();
  for (const [variant, blocks] of batches.entries()) {
    if (!blocks.length) continue;
    const mesh2 = new InstancedMesh(group.ownGeometry(clayStone(variant)), material2, blocks.length);
    mesh2.name = "clay-drystone";
    blocks.forEach((block, i) => {
      position.set(block.x, block.y, block.z);
      q.setFromAxisAngle(axis, block.yaw).multiply(roll2.setFromAxisAngle(rollAxis, block.tilt));
      scale.set(block.width, block.height, block.depth);
      matrix.compose(position, q, scale);
      mesh2.setMatrixAt(i, matrix);
      mesh2.setColorAt(i, color.set(block.color));
    });
    mesh2.castShadow = mesh2.receiveShadow = true;
    group.add(mesh2);
  }
  return group;
}
class StructureCutaway {
  constructor(target2, meshes, { halfExtent = target2.radius + 1.4, opacity = meadowAsset.destination.barn.cutawayOpacity } = {}) {
    this.target = target2;
    this.halfExtent = halfExtent;
    this.opacity = opacity;
    this.covered = /* @__PURE__ */ new Set();
    this.disposed = false;
    this.parts = meshes.map((mesh2) => {
      const original = mesh2.material, material2 = original.clone();
      mesh2.material = material2;
      mesh2.geometry.computeBoundingBox();
      return { mesh: mesh2, original, material: material2, shadow: mesh2.castShadow, alpha: 1 };
    });
    this.cameraLocal = new Vector3();
    this.cameraDirection = new Vector3();
    this.up = new Vector3(0, 1, 0);
  }
  update(camera2, actors, dt) {
    if (this.disposed || !Number.isFinite(dt) || dt <= 0) return;
    camera2.updateMatrixWorld(true);
    camera2.getWorldDirection(this.cameraDirection).negate();
    this.cameraLocal.copy(this.cameraDirection).applyAxisAngle(this.up, -(this.target.heading || 0));
    const sides2 = /* @__PURE__ */ new Set();
    if (Math.abs(this.cameraLocal.x) > 0.02) sides2.add(this.cameraLocal.x >= 0 ? "+x" : "-x");
    if (Math.abs(this.cameraLocal.z) > 0.02) sides2.add(this.cameraLocal.z >= 0 ? "+z" : "-z");
    const heading = this.target.heading || 0, c = Math.cos(heading), s = Math.sin(heading), inside = [];
    const present = new Set(actors);
    for (const actor of this.covered) if (!present.has(actor)) this.covered.delete(actor);
    for (const actor of actors) {
      const dx = actor.x - this.target.x, dz = actor.z - this.target.z;
      const x = dx * c - dz * s, z = dx * s + dz * c;
      const radius = actor.type === "cow" ? 0.65 * animalScale(actor) : 0.4;
      const extent = this.halfExtent + radius + (this.covered.has(actor) ? 0.18 : 0);
      if (Math.abs(x) <= extent && Math.abs(z) <= extent) {
        this.covered.add(actor);
        inside.push({ actor, radius });
      } else this.covered.delete(actor);
    }
    const blend = -Math.expm1(-12 * Math.min(dt, 0.25));
    for (const part of this.parts) {
      const { mesh: mesh2, material: material2 } = part;
      const occludes = inside.length > 0 && (mesh2.userData.coverKind === "roof" || sides2.has(mesh2.userData.coverSide));
      const target2 = occludes ? this.opacity : 1;
      part.alpha += (target2 - part.alpha) * blend;
      if (Math.abs(part.alpha - target2) < 1e-3) part.alpha = target2;
      material2.opacity = part.original.opacity * part.alpha;
      const faded = part.alpha < 1;
      if (material2.transparent !== (faded || part.original.transparent)) {
        material2.transparent = faded || part.original.transparent;
        material2.needsUpdate = true;
      }
      material2.depthWrite = faded ? false : part.original.depthWrite;
      mesh2.castShadow = faded || mesh2.userData.bakedStaticShadow ? false : part.shadow;
    }
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const { mesh: mesh2, original, material: material2, shadow: shadow2 } of this.parts) {
      mesh2.material = original;
      mesh2.castShadow = mesh2.userData.bakedStaticShadow ? false : shadow2;
      material2.dispose();
    }
    this.parts = [];
    this.covered.clear();
  }
}
class ViewShadows {
  constructor() {
    this.point = new Vector3();
    this.ray = new Vector3();
    this.lightPoint = new Vector3();
    this.bounds = new Box3();
    this.maxHeight = 12;
    this.minHeight = -1;
    this.reach = 0;
    this.sunX = 0;
    this.sunZ = 0;
  }
  fit(camera2, sun2) {
    camera2.updateMatrixWorld(true);
    sun2.target.updateMatrixWorld(true);
    this.lightPoint.copy(sun2.position).sub(sun2.target.position).normalize();
    sun2.position.copy(sun2.target.position).addScaledVector(
      this.lightPoint,
      Math.max(
        50,
        Math.hypot(camera2.right - camera2.left, camera2.top - camera2.bottom) * 2 / camera2.zoom + this.maxHeight * 2
      )
    );
    sun2.updateMatrixWorld(true);
    sun2.shadow.updateMatrices(sun2);
    const lightCamera = sun2.shadow.camera, view = lightCamera.matrixWorldInverse;
    this.ray.setFromMatrixColumn(camera2.matrixWorld, 2).negate();
    this.bounds.makeEmpty();
    for (const y of [this.minHeight, this.maxHeight])
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          this.point.set(x, z, 0).unproject(camera2);
          this.point.addScaledVector(this.ray, (y - this.point.y) / this.ray.y);
          this.lightPoint.copy(this.point).applyMatrix4(view);
          this.bounds.expandByPoint(this.lightPoint);
        }
    const direction = this.lightPoint.copy(sun2.position).sub(sun2.target.position), vertical = Math.max(0.01, direction.y);
    this.reach = Math.hypot(direction.x, direction.z) / vertical;
    this.sunX = direction.x / vertical;
    this.sunZ = direction.z / vertical;
    const upstream = (this.maxHeight - this.minHeight) * direction.length() / vertical;
    const b = this.bounds, pad = 1;
    Object.assign(lightCamera, {
      left: b.min.x - pad,
      right: b.max.x + pad,
      bottom: b.min.y - pad,
      top: b.max.y + pad,
      near: Math.max(0.1, -b.max.z - upstream - pad),
      far: Math.max(2, -b.min.z + pad)
    });
    lightCamera.updateProjectionMatrix();
  }
  margin(y, radius) {
    return Math.max(0, y + radius - this.minHeight) * this.reach;
  }
  intersects(planes, x, y, z, radius) {
    const height = Math.max(0, y - this.minHeight), sx = x - this.sunX * height, sz = z - this.sunZ * height, r = radius * Math.hypot(1, this.reach);
    return !planes.some((p) => {
      const n = p.normal;
      const original = n.x * x + n.y * y + n.z * z + p.constant + radius;
      const projectedRadius = y < this.minHeight ? r : radius * Math.hypot(n.x, n.x * this.sunX + n.z * this.sunZ, n.z);
      const projected = n.x * sx + n.y * (y - height) + n.z * sz + p.constant + projectedRadius;
      return Math.max(original, projected) < 0;
    });
  }
}
function treeDepthMaterial() {
  const material2 = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  material2.onBeforeCompile = (shader) => {
    shader.vertexShader = "attribute vec3 treeCenter;\nattribute float treeInstanceWidth;\n" + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      "vec3 transformed = treeCenter + treeInstanceWidth * (position - treeCenter);"
    );
  };
  material2.customProgramCacheKey = () => "tree-depth-width-v1";
  return material2;
}
const installedMaterials = /* @__PURE__ */ new WeakMap();
function movingEnvironmentPart(object, root) {
  for (let part = object; part && part !== root; part = part.parent) {
    if (part.name === "gate-panel" || part.userData.dynamicShadow) return true;
  }
  return false;
}
class StaticShadows {
  constructor({ mapSize = 4096, depthBias = 5e-3, normalBias = 0.03 } = {}) {
    if (!Number.isInteger(mapSize) || mapSize < 128 || mapSize > 4096 || (mapSize & mapSize - 1) !== 0) {
      throw new RangeError("static shadow map size must be a power of two from 128 to4096");
    }
    this.mapSize = mapSize;
    if (!Number.isFinite(depthBias) || depthBias < 0 || depthBias > 0.05)
      throw new RangeError("static shadow depth bias must be from0 to.05 world units");
    this.depthBias = depthBias;
    this.normalBias = normalBias;
    this.uniforms = hasShared("bakedShadowUniforms") ? getShared("bakedShadowUniforms") : {
      bakedShadowEnabled: { value: 0 },
      bakedShadowMap: { value: null },
      bakedShadowMatrix: { value: new Matrix4() },
      bakedShadowTexel: { value: new Vector2() },
      bakedShadowBias: { value: 0 },
      bakedShadowOffset: { value: new Vector3() }
    };
    this.uniforms.bakedShadowEnabled.value = 0;
    this.uniforms.bakedShadowMap.value = null;
    this.uniforms.bakedShadowMatrix.value.identity();
    this.uniforms.bakedShadowTexel.value.set(1 / mapSize, 1 / mapSize);
    this.uniforms.bakedShadowBias.value = 0;
    this.uniforms.bakedShadowOffset.value.set(0, 0, 0);
    registerShared("bakedShadowUniforms", this.uniforms);
    this.light = null;
    this.staticCasters = /* @__PURE__ */ new Set();
    this.bakes = 0;
  }
  install(material2) {
    if (!material2 || !(material2.isMeshStandardMaterial || material2.isMeshPhongMaterial || material2.isMeshLambertMaterial))
      return;
    const existing = installedMaterials.get(material2);
    if (existing) {
      existing.source = this.uniforms;
      return;
    }
    addMaterialPatch(material2, { name: "staticShadow", uniforms: "bakedShadowUniforms" });
    if (hasShared("bakedShadowContext")) material2.contextNode = getShared("bakedShadowContext");
    const state = { source: this.uniforms, uniforms: {} };
    for (const name of Object.keys(this.uniforms)) {
      state.uniforms[name] = Object.defineProperty({}, "value", {
        enumerable: true,
        get: () => state.source[name].value,
        set: (value) => {
          state.source[name].value = value;
        }
      });
    }
    installedMaterials.set(material2, state);
    const compile = material2.onBeforeCompile;
    const cacheKey = material2.customProgramCacheKey;
    material2.onBeforeCompile = function(shader, renderer2) {
      compile.call(this, shader, renderer2);
      Object.assign(shader.uniforms, state.uniforms);
      if (shader.vertexShader.includes("// FLOCK_STATIC_SHADOW_BAKE_V1")) return;
      shader.vertexShader = `// FLOCK_STATIC_SHADOW_BAKE_V1
        varying vec4 vBakedShadowCoord;
        uniform mat4 bakedShadowMatrix;
        uniform vec3 bakedShadowOffset;
        ` + shader.vertexShader.replace(
        "#include <project_vertex>",
        `
        #include <project_vertex>
        vec4 bakedWorldPosition = vec4(transformed, 1.0);
        #ifdef USE_BATCHING
          bakedWorldPosition = batchingMatrix * bakedWorldPosition;
        #endif
        #ifdef USE_INSTANCING
          bakedWorldPosition = instanceMatrix * bakedWorldPosition;
        #endif
        bakedWorldPosition = modelMatrix * bakedWorldPosition;
        bakedWorldPosition.xyz += bakedShadowOffset;
        vBakedShadowCoord = bakedShadowMatrix * bakedWorldPosition;
      `
      );
      shader.fragmentShader = `varying vec4 vBakedShadowCoord;
        uniform float bakedShadowEnabled;
        uniform sampler2DShadow bakedShadowMap;
        uniform vec2 bakedShadowTexel;
        uniform float bakedShadowBias;
        float bakedStaticVisibility() {
          if (bakedShadowEnabled < 0.5) return 1.0;
          vec3 p = vBakedShadowCoord.xyz / vBakedShadowCoord.w;
          if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z < 0.0 || p.z > 1.0) return 1.0;
          float visible = 0.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            // three r181+ renders shadow depth into a comparison depth texture (no packed colour depth).
            visible += texture(bakedShadowMap, vec3(p.xy + vec2(float(x), float(y)) * bakedShadowTexel, p.z + bakedShadowBias));
          }
          return visible / 9.0;
        }
        ` + shader.fragmentShader.replace(
        "#include <lights_fragment_end>",
        `
          #include <lights_fragment_end>
          float bakedVisibility = bakedStaticVisibility();
          reflectedLight.directDiffuse *= bakedVisibility;
          reflectedLight.directSpecular *= bakedVisibility;
        `
      );
    };
    material2.customProgramCacheKey = function() {
      return cacheKey.call(this) + ":static-shadow-bake-v2";
    };
    material2.needsUpdate = true;
  }
  prepare(scene, terrain2) {
    const capture = (object) => {
      if (!object.isMesh || !object.castShadow || movingEnvironmentPart(object, terrain2)) return;
      object.userData.bakedStaticShadow = true;
      this.staticCasters.add(object);
    };
    terrain2.traverse(capture);
    scene.traverse((object) => {
      if (object.userData.staticEnvironment) capture(object);
      if (!object.isMesh || !object.receiveShadow) return;
      for (const material2 of Array.isArray(object.material) ? object.material : [object.material])
        this.install(material2);
    });
  }
  bake(renderer2, scene, camera2, sun2, terrain2) {
    if (this.light) return;
    scene.updateMatrixWorld(true);
    this.prepare(scene, terrain2);
    const light = new DirectionalLight(16777215, 0);
    this.light = light;
    light.castShadow = true;
    const hardwareLimit = renderer2.capabilities?.maxTextureSize ?? this.mapSize;
    const mapSize = Math.min(this.mapSize, 2 ** Math.floor(Math.log2(hardwareLimit)));
    light.shadow.mapSize.set(mapSize, mapSize);
    this.uniforms.bakedShadowTexel.value.set(1 / mapSize, 1 / mapSize);
    light.shadow.normalBias = this.normalBias;
    const bounds = new Box3().setFromObject(terrain2);
    for (const object of this.staticCasters) bounds.expandByObject(object);
    const center2 = bounds.getCenter(new Vector3());
    const size = bounds.getSize(new Vector3());
    const radius = Math.max(1, size.length() / 2 + 2);
    const direction = sun2.position.clone().sub(sun2.target.position).normalize();
    light.target.position.copy(center2);
    light.position.copy(center2).addScaledVector(direction, radius * 2 + 2);
    light.shadow.camera.near = 0.1;
    light.shadow.camera.far = radius * 4 + 4;
    light.shadow.camera.left = light.shadow.camera.bottom = -radius;
    light.shadow.camera.right = light.shadow.camera.top = radius;
    light.shadow.camera.updateProjectionMatrix();
    light.shadow.autoUpdate = false;
    light.shadow.needsUpdate = true;
    const nodeBake = renderer2.flockDepthBake;
    if (nodeBake) {
      light.shadow.camera.coordinateSystem = renderer2.coordinateSystem;
      light.shadow.camera.updateProjectionMatrix();
      light.updateMatrixWorld(true);
      light.target.updateMatrixWorld(true);
    } else {
      scene.add(light, light.target);
      scene.updateMatrixWorld(true);
    }
    light.shadow.updateMatrices(light);
    const lightBounds = bounds.clone().applyMatrix4(light.shadow.camera.matrixWorldInverse);
    Object.assign(light.shadow.camera, {
      left: lightBounds.min.x - 1,
      right: lightBounds.max.x + 1,
      bottom: lightBounds.min.y - 1,
      top: lightBounds.max.y + 1,
      near: Math.max(0.1, -lightBounds.max.z - 1),
      far: -lightBounds.min.z + 1
    });
    light.shadow.camera.updateProjectionMatrix();
    this.uniforms.bakedShadowBias.value = -this.depthBias / (light.shadow.camera.far - light.shadow.camera.near);
    if (nodeBake) {
      this.bakeNode(nodeBake, { renderer: renderer2, scene, light, direction });
      return;
    }
    const originalSunCasting = sun2.castShadow;
    const flags = [];
    scene.traverse((object) => {
      if (!object.isMesh) return;
      flags.push([object, object.castShadow]);
      object.castShadow = this.staticCasters.has(object);
    });
    sun2.castShadow = false;
    let captured = false;
    try {
      renderer2.render(scene, camera2);
      this.bakes++;
      light.shadow.updateMatrices(light);
      this.uniforms.bakedShadowMatrix.value.copy(light.shadow.matrix);
      this.uniforms.bakedShadowOffset.value.copy(direction).multiplyScalar(this.normalBias);
      this.uniforms.bakedShadowMap.value = light.shadow.map?.depthTexture ?? null;
      this.uniforms.bakedShadowEnabled.value = light.shadow.map?.depthTexture ? 1 : 0;
      captured = true;
    } finally {
      sun2.castShadow = originalSunCasting;
      for (const [object, castShadow] of flags)
        object.castShadow = captured && this.staticCasters.has(object) ? false : castShadow;
      scene.remove(light, light.target);
      light.castShadow = false;
      light.shadow.needsUpdate = false;
      if (!captured) {
        light.shadow.map?.depthTexture?.dispose();
        light.shadow.dispose();
        this.light = null;
      }
    }
  }
  async bakeNode(nodeBake, { renderer: renderer2, scene, light, direction }) {
    let baked;
    try {
      baked = await nodeBake({ renderer: renderer2, scene, casters: this.staticCasters, camera: light.shadow.camera });
    } catch (error) {
      if (this.light === light) this.releaseStaticCasters();
      console.error("Static shadow bake failed; falling back to live shadows.", error);
      return;
    }
    if (this.light !== light) return baked.dispose();
    light.shadow.updateMatrices(light);
    this.bakes++;
    this.nodeBake = baked;
    this.uniforms.bakedShadowTexel.value.set(1 / baked.size, 1 / baked.size);
    this.uniforms.bakedShadowMatrix.value.copy(light.shadow.matrix);
    this.uniforms.bakedShadowOffset.value.copy(direction).multiplyScalar(this.normalBias);
    this.uniforms.bakedShadowMap.value = baked.texture;
    this.uniforms.bakedShadowEnabled.value = 1;
  }
  releaseStaticCasters() {
    for (const object of this.staticCasters) object.castShadow = true;
    this.staticCasters.clear();
    this.light = null;
  }
  enforceStaticCasters() {
    for (const object of this.staticCasters) object.castShadow = false;
  }
  dispose() {
    this.uniforms.bakedShadowEnabled.value = 0;
    this.uniforms.bakedShadowMap.value = null;
    this.nodeBake?.dispose();
    this.nodeBake = null;
    this.light?.shadow.map?.depthTexture?.dispose();
    this.light?.shadow.dispose();
    this.light = null;
    this.staticCasters.clear();
  }
}
function goalSurface(target2, y = meadowAsset.destination.surfaceOffset) {
  const geometry2 = new BufferGeometry(), corners = targetFootprint(target2).corners;
  geometry2.setAttribute(
    "position",
    new Float32BufferAttribute(
      corners.flatMap((p) => [p.x, y, p.z]),
      3
    )
  );
  geometry2.setAttribute("uv", new Float32BufferAttribute(meadowAsset.destination.surfaceUv, 2));
  geometry2.setIndex(meadowAsset.destination.surfaceIndices);
  geometry2.computeVertexNormals();
  return geometry2;
}
function goalOutline(target2, width = meadowAsset.destination.outlineWidth, y = meadowAsset.destination.outlineOffset) {
  const shape = targetFootprint(target2), u = Math.max(0, shape.halfLength - width), v2 = Math.max(0, shape.halfWidth - width);
  const inner = [
    [-u, -v2],
    [u, -v2],
    [u, v2],
    [-u, v2]
  ].map(([a, b]) => targetWorldPoint(target2, a, b));
  const geometry2 = new BufferGeometry(), indices = [];
  geometry2.setAttribute(
    "position",
    new Float32BufferAttribute(
      [...shape.corners, ...inner].flatMap((p) => [p.x, y, p.z]),
      3
    )
  );
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    indices.push(i, j, j + 4, i, j + 4, i + 4);
  }
  geometry2.setIndex(indices);
  geometry2.computeVertexNormals();
  return geometry2;
}
function drawGoalMap(ctx, target2, project) {
  const corners = targetFootprint(target2).corners;
  ctx.fillStyle = meadowAsset.destination.mapFill;
  ctx.strokeStyle = meadowAsset.destination.outlineColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  corners.forEach((p, i) => {
    const q = project(p);
    if (i) ctx.lineTo(q.x, q.y);
    else ctx.moveTo(q.x, q.y);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
const GOAL_POINTER_COLOR = "#be8652";
const markerGutter = 16;
function minimapLivestockStates(level2) {
  const groups = flockGroups(
    level2,
    level2.animals.filter((a) => !a.saved)
  );
  const firstId = (group) => Math.min(...group.map((a) => a.id));
  groups.sort((a, b) => b.length - a.length || firstId(a) - firstId(b));
  const main2 = new Set(groups[0] || []);
  return new Map(level2.animals.map((a) => [a, a.saved ? "delivered" : main2.has(a) ? "undelivered" : "separated"]));
}
function minimapProjection(bounds, dog2, width, height, viewDepth) {
  const radius = Math.min(width, height) / 2 - markerGutter, innerRadius = radius - 8;
  const span = Math.min(viewDepth, Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ));
  const center2 = (p, min, max) => max - min <= span ? (min + max) / 2 : Math.max(min + span / 2, Math.min(max - span / 2, p));
  let x = center2(dog2.x, bounds.minX, bounds.maxX), z = center2(dog2.z, bounds.minZ, bounds.maxZ);
  const scale = innerRadius * 2 / span, dx = dog2.x - x, dz = dog2.z - z, d = Math.hypot(dx, dz), safe = (innerRadius - 8) / scale;
  if (d > safe) {
    x += dx * (1 - safe / d);
    z += dz * (1 - safe / d);
  }
  const project = (p) => ({ x: width / 2 + (p.x - x) * scale, y: height / 2 + (p.z - z) * scale });
  return { radius, innerRadius, scale, project, center: { x: width / 2, y: height / 2 } };
}
function clipMinimap(ctx, width, height) {
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, Math.min(width, height) / 2 - markerGutter, 0, Math.PI * 2);
  ctx.clip();
}
function drawLivestockMarker(ctx, point, animal, state) {
  const r = animal.type === "cow" ? 4 : 3.4;
  ctx.fillStyle = state === "delivered" ? "#8be0b4" : state === "separated" ? "#ff987f" : "#fff8e7";
  ctx.strokeStyle = "#183027";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (state === "delivered") ctx.rect(point.x - r, point.y - r, r * 2, r * 2);
  else if (state === "separated") {
    const d = r + 1.2;
    ctx.moveTo(point.x, point.y - d);
    ctx.lineTo(point.x + d, point.y);
    ctx.lineTo(point.x, point.y + d);
    ctx.lineTo(point.x - d, point.y);
    ctx.closePath();
  } else ctx.arc(point.x, point.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
function drawGoalDirection(ctx, target2, view) {
  const p = view.project(target2), dx = p.x - view.center.x, dy = p.y - view.center.y, d = Math.hypot(dx, dy);
  if (d <= view.innerRadius) return;
  const ux = dx / d, uy = dy / d, x = view.center.x + ux * (view.radius + 7), y = view.center.y + uy * (view.radius + 7);
  ctx.beginPath();
  ctx.moveTo(x + ux * 4, y + uy * 4);
  ctx.lineTo(x - ux * 4 - uy * 4, y - uy * 4 + ux * 4);
  ctx.lineTo(x - ux * 4 + uy * 4, y - uy * 4 - ux * 4);
  ctx.closePath();
  ctx.fillStyle = GOAL_POINTER_COLOR;
  ctx.strokeStyle = "#183027";
  ctx.lineWidth = 1.5;
  ctx.fill();
  ctx.stroke();
}
const { road: roadAsset, river: riverAsset, terrain: terrainAsset } = meadowAsset;
const EPS = 1e-9;
const cross = (a, b) => a.x * b.z - a.z * b.x;
const sub = (a, b) => ({ x: a.x - b.x, z: a.z - b.z });
function unionSurface(polygons, y = 0) {
  const edges = [], cuts = [], polygonEdges = [];
  for (const polygon of polygons) {
    const boundary = [];
    boundary.minX = Math.min(...polygon.map((p) => p.x));
    boundary.maxX = Math.max(...polygon.map((p) => p.x));
    polygonEdges.push(boundary);
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i], b = polygon[(i + 1) % polygon.length];
      cuts.push(a.x);
      if (Math.abs(a.x - b.x) > EPS) {
        const edge = { a, b, min: Math.min(a.x, b.x), max: Math.max(a.x, b.x), id: edges.length };
        edges.push(edge);
        boundary.push(edge);
      }
    }
  }
  const ordered = [...edges].sort((a, b) => a.min - b.min);
  for (let i = 0; i < ordered.length; i++)
    for (let j = i + 1; j < ordered.length && ordered[j].min < ordered[i].max; j++) {
      const a = ordered[i], b = ordered[j];
      if (b.max <= a.min) continue;
      const u = sub(a.b, a.a), v2 = sub(b.b, b.a), den = cross(u, v2);
      if (Math.abs(den) < EPS) continue;
      const delta = sub(b.a, a.a), t = cross(delta, v2) / den, s = cross(delta, u) / den;
      if (t > EPS && t < 1 - EPS && s > EPS && s < 1 - EPS) cuts.push(a.a.x + t * u.x);
    }
  cuts.sort((a, b) => a - b);
  const xs = cuts.filter((x, i) => !i || x - cuts[i - 1] > EPS), positions = [], uvs = [];
  const at = (edge, x) => edge.a.z + (x - edge.a.x) * (edge.b.z - edge.a.z) / (edge.b.x - edge.a.x);
  const triangle = (a, b, c) => {
    [a, b, c] = [a, b, c].map((p) => ({ x: Math.fround(p.x), z: Math.fround(p.z) }));
    const area = cross(sub(b, a), sub(c, a));
    if (Math.abs(area) < EPS) return;
    if (area > 0) [b, c] = [c, b];
    for (const p of [a, b, c]) {
      positions.push(p.x, y, p.z);
      uvs.push(p.x / terrainAsset.surfaceUvLength, p.z / terrainAsset.surfaceUvLength);
    }
  };
  let open = /* @__PURE__ */ new Map();
  const trapezoids = [];
  for (let i = 1; i < xs.length; i++) {
    const left = xs[i - 1], right = xs[i], mid = (left + right) / 2, intervals = [];
    for (const boundary of polygonEdges) {
      if (mid <= boundary.minX || mid >= boundary.maxX) continue;
      let low = null, high = null, lowZ = Infinity, highZ = -Infinity, hits = 0;
      for (const edge of boundary)
        if (mid > edge.min && mid < edge.max) {
          const z = at(edge, mid);
          hits++;
          if (z < lowZ) {
            low = edge;
            lowZ = z;
          }
          if (z > highZ) {
            high = edge;
            highZ = z;
          }
        }
      if (hits >= 2) intervals.push({ low, high });
    }
    intervals.sort((a, b) => at(a.low, mid) - at(b.low, mid));
    const merged = [];
    for (const interval2 of intervals) {
      const last2 = merged[merged.length - 1];
      if (last2 && at(interval2.low, mid) <= at(last2.high, mid) + EPS) {
        if (at(interval2.high, mid) > at(last2.high, mid)) last2.high = interval2.high;
      } else merged.push({ ...interval2 });
    }
    const next = /* @__PURE__ */ new Map();
    for (const { low, high } of merged) {
      const key = `${low.id}:${high.id}`, previous = open.get(key);
      if (previous) {
        previous.right = right;
        next.set(key, previous);
        open.delete(key);
      } else next.set(key, { low, high, left, right });
    }
    trapezoids.push(...open.values());
    open = next;
  }
  trapezoids.push(...open.values());
  for (const { low, high, left, right } of trapezoids) {
    const a = { x: left, z: at(low, left) }, b = { x: right, z: at(low, right) }, c = { x: right, z: at(high, right) }, d = { x: left, z: at(high, left) };
    triangle(a, b, c);
    triangle(a, c, d);
  }
  const geometry2 = new BufferGeometry();
  geometry2.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry2.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry2.computeVertexNormals();
  return geometry2;
}
function ribbon(points, width, { ragged = false, y = roadAsset.defaultOffset, seed = 1, roundCaps = false } = {}) {
  let state = seed, distance2 = 0;
  const offsets = points.map((p, i) => {
    if (i) distance2 += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z);
    state = state * 1664525 + 1013904223 >>> 0;
    return ragged ? Math.sin(distance2 * roadAsset.raggedFrequency) * roadAsset.raggedAmplitude + (state / 4294967296 - 0.5) * roadAsset.edgeJitter : 0;
  });
  const polygons = [], ends = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < EPS) continue;
    const nx = -(b.z - a.z) / length, nz = (b.x - a.x) / length;
    const edge = (p, offset, side) => ({
      x: p.x + nx * (width / 2 * side + offset),
      z: p.z + nz * (width / 2 * side + offset)
    });
    const start = [edge(a, offsets[i - 1], -1), edge(a, offsets[i - 1], 1)], end = [edge(b, offsets[i], -1), edge(b, offsets[i], 1)];
    polygons.push([start[0], end[0], end[1], start[1]]);
    if (ends[i - 1]) {
      polygons.push([a, ends[i - 1][0], start[0]], [a, ends[i - 1][1], start[1]]);
    }
    ends[i] = end;
  }
  if (roundCaps && polygons.length)
    for (const p of [points[0], points[points.length - 1]])
      polygons.push(
        Array.from({ length: riverAsset.ribbonSegments }, (_, i) => ({
          x: p.x + Math.cos(i * Math.PI / (riverAsset.ribbonSegments / 2)) * width / 2,
          z: p.z + Math.sin(i * Math.PI / (riverAsset.ribbonSegments / 2)) * width / 2
        }))
      );
  return unionSurface(polygons, y);
}
const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function roadSamples(points) {
  const keep = /* @__PURE__ */ new Set([0, points.length - 1]);
  const visit = (first, last2) => {
    if (last2 - first < 2) return;
    const a = points[first], b = points[last2], dx = b.x - a.x, dz = b.z - a.z, length2 = dx * dx + dz * dz;
    let maximum = 0, index = first + 1;
    for (let i = first + 1; i < last2; i++) {
      const p = points[i], t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (length2 || 1))), d = (p.x - a.x - t * dx) ** 2 + (p.z - a.z - t * dz) ** 2;
      if (d > maximum) {
        maximum = d;
        index = i;
      }
    }
    if (maximum > roadAsset.sampleError ** 2 || length2 > roadAsset.sampleSpan ** 2) {
      if (maximum <= roadAsset.sampleError ** 2) index = Math.floor((first + last2) / 2);
      keep.add(index);
      visit(first, index);
      visit(index, last2);
    }
  };
  if (points.length > 1) visit(0, points.length - 1);
  return [...keep].filter((i) => i >= 0 && i < points.length).sort((a, b) => a - b);
}
function roadStroke(points, width, { ragged = false, seed = 1 } = {}) {
  let state = seed, distance2 = 0;
  const offsets = points.map((p, i) => {
    if (i) distance2 += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z);
    state = state * 1664525 + 1013904223 >>> 0;
    return ragged ? Math.sin(distance2 * roadAsset.raggedFrequency) * roadAsset.raggedAmplitude + (state / 4294967296 - 0.5) * roadAsset.edgeJitter : 0;
  });
  const sampled = roadSamples(points), polygons = [], radius = width / 2;
  let previous = null;
  const disk = (p, offset, nx, nz) => Array.from({ length: roadAsset.capSegments }, (_, i) => ({
    x: p.x + nx * offset + Math.cos(i * Math.PI / (roadAsset.capSegments / 2)) * radius,
    z: p.z + nz * offset + Math.sin(i * Math.PI / (roadAsset.capSegments / 2)) * radius
  }));
  for (let j = 1; j < sampled.length; j++) {
    const ai = sampled[j - 1], bi = sampled[j], a = points[ai], b = points[bi], length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < EPS) continue;
    const dx = (b.x - a.x) / length, dz = (b.z - a.z) / length, nx = -dz, nz = dx;
    const edge = (p, offset, side) => ({
      x: p.x + nx * (radius * side + offset),
      z: p.z + nz * (radius * side + offset)
    });
    const start = [edge(a, offsets[ai], -1), edge(a, offsets[ai], 1)], end = [edge(b, offsets[bi], -1), edge(b, offsets[bi], 1)];
    polygons.push([start[0], end[0], end[1], start[1]]);
    if (previous) {
      polygons.push([a, previous.end[0], start[0]], [a, previous.end[1], start[1]]);
      const turn2 = Math.atan2(previous.dx * dz - previous.dz * dx, previous.dx * dx + previous.dz * dz);
      if (Math.abs(turn2) > roadAsset.roundReversalAngle) polygons.push(disk(a, 0, 0, 0));
      else if (Math.abs(turn2) > roadAsset.roundOuterAngle) {
        const side = turn2 > 0 ? -1 : 1, from = previous.end[side > 0 ? 1 : 0], to = start[side > 0 ? 1 : 0], angle = Math.atan2(from.z - a.z, from.x - a.x), sweep = turn2, steps = Math.ceil(Math.abs(sweep) / (Math.PI / (roadAsset.capSegments / 2)));
        const r0 = Math.hypot(from.x - a.x, from.z - a.z), r1 = Math.hypot(to.x - a.x, to.z - a.z);
        const arc = [a];
        for (let k = 0; k <= steps; k++) {
          const f = k / steps, r = r0 + (r1 - r0) * f;
          arc.push({ x: a.x + Math.cos(angle + sweep * f) * r, z: a.z + Math.sin(angle + sweep * f) * r });
        }
        for (let k = 1; k < arc.length - 1; k++) polygons.push([a, arc[k], arc[k + 1]]);
      }
    } else polygons.push(disk(a, offsets[ai], nx, nz));
    previous = { dx, dz, end, b, offset: offsets[bi], nx, nz };
  }
  if (previous) polygons.push(disk(previous.b, previous.offset, previous.nx, previous.nz));
  return polygons;
}
function roadNetwork(roads, { widthExtra = 0, ragged = false, y = roadAsset.defaultOffset, seed = 1, fadeLength = roadAsset.terminalFade } = {}) {
  const polygons = [], segments = [], terminals = [], endings = [];
  for (const [roadIndex, road2] of roads.entries()) {
    const { points } = road2, width = road2.width + widthExtra, radius = width / 2;
    let total = 0;
    const first = segments.length;
    polygons.push(...roadStroke(points, width, { ragged, seed }));
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length > EPS) {
        segments.push({ a, b, length, start: total, radius, dx: (b.x - a.x) / length, dz: (b.z - a.z) / length });
        total += length;
      }
    }
    if (first === segments.length) continue;
    const fade = Math.max(0.01, Math.min(fadeLength, total * 0.3));
    for (let i = first; i < segments.length; i++)
      Object.assign(segments[i], { total, fade, first: i === first, last: i === segments.length - 1 });
    for (const point of [segments[first].a, segments.at(-1).b]) {
      const reach = radius + fade + 0.25;
      if (!terminals.some((t) => t.x === point.x && t.z === point.z && t.reach === reach))
        terminals.push({ ...point, reach });
      let ending = endings.find((t) => Math.hypot(t.x - point.x, t.z - point.z) < 0.025);
      if (!ending) {
        ending = { ...point, radius, roads: /* @__PURE__ */ new Set() };
        endings.push(ending);
      }
      ending.radius = Math.max(ending.radius, radius);
      ending.roads.add(roadIndex);
    }
  }
  const source2 = unionSurface(polygons, y), input2 = source2.getAttribute("position");
  if (!segments.length) {
    source2.setAttribute("roadOpacity", new Float32BufferAttribute([], 1));
    return source2;
  }
  const junctions = endings.filter((t) => t.roads.size > 1), cellSize = Math.max(2, ...terminals.map((t) => t.reach)), grid = /* @__PURE__ */ new Map(), coverageCache = /* @__PURE__ */ new Map();
  segments.forEach((segment, i) => {
    const { a, b, radius } = segment, margin = radius + 0.25;
    for (let x = Math.floor((Math.min(a.x, b.x) - margin) / cellSize); x <= Math.floor((Math.max(a.x, b.x) + margin) / cellSize); x++)
      for (let z = Math.floor((Math.min(a.z, b.z) - margin) / cellSize); z <= Math.floor((Math.max(a.z, b.z) + margin) / cellSize); z++) {
        const key = x + "," + z;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(i);
      }
  });
  let pieces = [];
  for (let i = 0; i < input2.count; i += 3)
    pieces.push([0, 1, 2].map((j) => ({ x: input2.getX(i + j), z: input2.getZ(i + j) })));
  for (const end of terminals) {
    const { reach } = end;
    const bounds = [
      (p) => p.x - end.x - reach,
      (p) => p.x - end.x + reach,
      (p) => p.z - end.z - reach,
      (p) => p.z - end.z + reach
    ];
    for (const line of bounds) pieces = pieces.flatMap((p) => splitPolygon(p, line));
    const next = [];
    for (const polygon of pieces) {
      const center2 = polygon.reduce((a, p) => ({ x: a.x + p.x / polygon.length, z: a.z + p.z / polygon.length }), {
        x: 0,
        z: 0
      });
      if (Math.abs(center2.x - end.x) > reach + EPS || Math.abs(center2.z - end.z) > reach + EPS) {
        next.push(polygon);
        continue;
      }
      let cells = [polygon];
      for (let offset = -reach + 0.5; offset < reach; offset += 0.5)
        for (const axis of ["x", "z"])
          cells = cells.flatMap((p) => splitPolygon(p, (v2) => v2[axis] - end[axis] - offset));
      next.push(...cells);
    }
    pieces = next;
  }
  const opacity = (p) => {
    const cacheKey = p.x + "," + p.z;
    if (coverageCache.has(cacheKey)) return coverageCache.get(cacheKey);
    let coverage = 0;
    for (const j of junctions)
      coverage = Math.max(
        coverage,
        1 - smooth(Math.max(0, j.radius - 0.25), j.radius, Math.hypot(p.x - j.x, p.z - j.z))
      );
    for (const i of grid.get(Math.floor(p.x / cellSize) + "," + Math.floor(p.z / cellSize)) || []) {
      const { a, length, start, total, radius, fade, dx, dz, first, last: last2 } = segments[i];
      const along2 = (p.x - a.x) * dx + (p.z - a.z) * dz, clamped = Math.max(0, Math.min(length, along2));
      const distance2 = Math.hypot(p.x - a.x - dx * clamped, p.z - a.z - dz * clamped);
      if (distance2 > radius + 0.25) continue;
      const station = start + clamped, left = first ? along2 : station, right = last2 ? total - start - along2 : total - station;
      const terminal = Math.min(left, right), longitudinal = smooth(-radius, fade, terminal);
      const feather = 0.45 * (1 - smooth(0, fade, terminal));
      const edge = feather > EPS ? 1 - smooth(radius - feather, radius, distance2) : 1;
      coverage = Math.max(coverage, longitudinal * edge);
      if (coverage >= 1) break;
    }
    coverageCache.set(cacheKey, coverage);
    return coverage;
  };
  const positions = [], uvs = [], opacities = [];
  for (const polygon of pieces)
    for (let j = 1; j < polygon.length - 1; j++) {
      let [a, b, c] = [polygon[0], polygon[j], polygon[j + 1]].map((p) => ({
        x: Math.fround(p.x),
        z: Math.fround(p.z)
      }));
      const area = cross(sub(b, a), sub(c, a));
      if (Math.abs(area) < EPS) continue;
      if (area > 0) [b, c] = [c, b];
      for (const p of [a, b, c]) {
        positions.push(p.x, y, p.z);
        uvs.push(p.x / terrainAsset.surfaceUvLength, p.z / terrainAsset.surfaceUvLength);
        opacities.push(opacity(p));
      }
    }
  source2.dispose();
  const geometry2 = new BufferGeometry();
  geometry2.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry2.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry2.setAttribute("roadOpacity", new Float32BufferAttribute(opacities, 1));
  geometry2.computeVertexNormals();
  return geometry2;
}
function createRoadMaterial(source2) {
  const material2 = source2.clone(), compile = source2.onBeforeCompile, key = source2.customProgramCacheKey();
  material2.transparent = false;
  material2.alphaHash = true;
  material2.depthWrite = true;
  material2.onBeforeCompile = (shader, renderer2) => {
    compile.call(material2, shader, renderer2);
    shader.vertexShader = "attribute float roadOpacity;\nvarying float vRoadOpacity;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoadOpacity = roadOpacity;");
    shader.fragmentShader = "varying float vRoadOpacity;\n" + shader.fragmentShader.replace(
      "#include <alphahash_fragment>",
      "diffuseColor.a *= clamp(vRoadOpacity, 0.0, 1.0);\n#include <alphahash_fragment>"
    );
  };
  material2.customProgramCacheKey = () => key + "|road-terminal-fade-v1";
  addMaterialPatch(material2, { name: "roadFade" });
  return material2;
}
function splitPolygon(polygon, distance2) {
  const positive = [], negative = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length], da = distance2(a), db = distance2(b);
    if (da >= -EPS) positive.push(a);
    if (da <= EPS) negative.push(a);
    if (da * db < -EPS * EPS) {
      const t = da / (da - db), p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
      positive.push(p);
      negative.push(p);
    }
  }
  return [positive, negative].filter((p) => p.length >= 3);
}
function barkSurface(level2, origin2, scale = 1, geometry2 = new BufferGeometry()) {
  const mark = meadowAsset.barkMark;
  const bridges = (level2.rivers || []).flatMap((r) => r.bridges).filter((b) => Math.hypot(b.x - origin2.x, b.z - origin2.z) < b.length / 2 + b.width / 2 + mark.outerRadius * scale);
  const deckProfile = sceneryAsset.bridge.deck;
  const frames = bridges.map((b) => ({
    ...b,
    s: Math.sin(b.heading),
    c: Math.cos(b.heading),
    planks: Math.ceil(b.length / deckProfile.spacing)
  }));
  const local = (p, b) => ({ x: (p.x - b.x) * b.c - (p.z - b.z) * b.s, z: (p.x - b.x) * b.s + (p.z - b.z) * b.c });
  const positions = [];
  for (let i = 0; i < mark.segments; i++) {
    const point = (j, r) => ({
      x: origin2.x + Math.cos(j / mark.segments * Math.PI * 2) * r * scale,
      z: origin2.z + Math.sin(j / mark.segments * Math.PI * 2) * r * scale
    });
    let pieces = [
      [
        point(i, mark.innerRadius),
        point(i + 1, mark.innerRadius),
        point(i + 1, mark.outerRadius),
        point(i, mark.outerRadius)
      ]
    ];
    for (const b of frames) {
      const lines = [(p) => local(p, b).x - b.width / 2, (p) => local(p, b).x + b.width / 2];
      for (let j = 0; j <= b.planks; j++)
        lines.push((p) => local(p, b).z - (-b.length / 2 + j * b.length / b.planks));
      for (const line of lines) pieces = pieces.flatMap((p) => splitPolygon(p, line));
    }
    for (const polygon of pieces) {
      const center2 = polygon.reduce((p, v2) => ({ x: p.x + v2.x / polygon.length, z: p.z + v2.z / polygon.length }), {
        x: 0,
        z: 0
      });
      let height = mark.flatY;
      for (const b of frames) {
        const p = local(center2, b);
        if (Math.abs(p.x) <= b.width / 2 + EPS && Math.abs(p.z) < b.length / 2) {
          const plank = Math.min(b.planks - 1, Math.floor((p.z / b.length + 0.5) * b.planks));
          height = Math.max(
            height,
            deckProfile.thickness + deckProfile.rise * Math.sin((plank + 0.5) / b.planks * Math.PI) + mark.supportClearance
          );
        }
      }
      const deck = level2.terrain?.enabled && frames.find((bridge2) => {
        const point2 = local(center2, bridge2);
        return Math.abs(point2.x) <= bridge2.width / 2 + EPS && Math.abs(point2.z) < bridge2.length / 2;
      });
      for (let j = 1; j < polygon.length - 1; j++) {
        for (const point2 of [polygon[0], polygon[j], polygon[j + 1]]) {
          const support = deck ? bridgeSurfaceHeight(level2, deck, point2.x, point2.z) : groundHeight(level2, point2.x, point2.z);
          positions.push(point2.x, level2.terrain?.enabled ? support + mark.supportClearance : height, point2.z);
        }
      }
    }
  }
  let attribute2 = geometry2.getAttribute("position");
  if (!attribute2 || attribute2.array.length < positions.length) {
    if (attribute2) geometry2.dispose();
    attribute2 = new BufferAttribute(
      new Float32Array(3 * 2 ** Math.ceil(Math.log2(Math.max(positions.length / 3, 1)))),
      3
    );
    attribute2.setUsage(DynamicDrawUsage);
    geometry2.setAttribute("position", attribute2);
  }
  attribute2.array.set(positions);
  attribute2.needsUpdate = true;
  geometry2.setDrawRange(0, positions.length / 3);
  geometry2.boundingSphere = new Sphere(
    new Vector3(origin2.x, terrainHeight(level2, origin2.x, origin2.z) + mark.boundHeight, origin2.z),
    mark.outerRadius * scale + mark.boundPadding
  );
  return geometry2;
}
const profiles = { "clay": { "roughness": 0.9 }, "enamel": { "roughness": 0.55, "metalness": 0.18 }, "brass": { "color": "#ddb469", "roughness": 0.48, "metalness": 0.62 }, "cyan": { "color": "#b6fbff", "emissive": "#69dfe9", "emissiveIntensity": 0.8, "roughness": 0.32 } };
const clay = { "wood": "#ba9167", "paleWood": "#e1bb87", "bark": "#8b7758", "leaves": "#8cbd8b", "leavesLight": "#b8d28f", "leavesDark": "#619b84", "roof": "#bf755f", "barn": "#d9977e", "barnTrim": "#fae7c2", "flowerPink": "#f2a6a6", "flowerYellow": "#ffe28a", "flowerWhite": "#fff7e5", "flowerCenter": "#daa661", "stem": "#7fab72", "stone": "#abb7a4" };
const enamel = { "cream": "#f5ead3", "white": "#fff8e7", "dark": "#354b55", "orange": "#e6a04e", "dogCream": "#ffe5ac", "rust": "#c7704d", "mint": "#84cbb7", "black": "#20343e" };
const textures = { "clay": { "size": 128, "repeat": [2, 2], "brightness": 224, "grainRange": 27 }, "wood": { "size": 128, "brightness": 227, "grainDepth": 12, "knotDepth": 4, "knotPosition": [78, 45], "knotShape": 0.4, "knotFrequency": 0.38, "grainFrequency": 0.38, "grainDrift": 0.051, "grainBend": 1.7 }, "bark": { "size": 128, "repeat": [1.2, 1.7], "bumpScale": 0.055, "brightness": 132, "grooves": [[0.31, 0.045, 1.65, 8], [0.11, 0.021, 2.6, 5]], "scarPosition": [35, 74], "scarShape": 0.15, "scarFrequency": 0.46, "scarDepth": 4 }, "foliage": { "size": 128, "palette": [[188, 203, 148], [210, 207, 153], [164, 191, 137], [223, 207, 155], [154, 184, 133]], "grainRange": 13, "tile": [19, 23] } };
const materialAsset = {
  profiles,
  clay,
  enamel,
  textures
};
const cow = { "name": "Clay Holstein cow", "scale": 1.5, "materials": { "pink": "#d99f91", "nostril": "#704c49", "ivory": "#e4d1ae" }, "torso": [{ "primitive": "sphere", "material": "coat", "at": [0, 0.54, 0], "scale": [0.32, 0.34, 0.4875], "detail": 20, "sculpt": 0.025 }, { "primitive": "sphere", "material": "pink", "at": [0, 0.295, -0.23125], "scale": [0.105, 0.067, 0.12], "detail": 12 }, { "primitive": "sphere", "material": "pink", "at": [-0.052, 0.24, -0.2875], "scale": [0.019, 0.038, 0.02], "detail": 8 }, { "primitive": "sphere", "material": "pink", "at": [-0.052, 0.24, -0.1875], "scale": [0.019, 0.038, 0.02], "detail": 8 }, { "primitive": "sphere", "material": "pink", "at": [0.052, 0.24, -0.2875], "scale": [0.019, 0.038, 0.02], "detail": 8 }, { "primitive": "sphere", "material": "pink", "at": [0.052, 0.24, -0.1875], "scale": [0.019, 0.038, 0.02], "detail": 8 }, { "primitive": "sphere", "material": "cream", "at": [0.035, 0.48, -0.4835], "scale": [0.027, 0.18, 0.027], "detail": 10, "rotation": [0.2, 0, 0], "gesture": { "kind": "tail", "pivot": [0.035, 0.66, -0.4835], "side": 1 } }, { "primitive": "sphere", "material": "dark", "at": [0.035, 0.312, -0.5175], "scale": [0.048, 0.069, 0.043], "detail": 10, "gesture": { "kind": "tail", "pivot": [0.035, 0.66, -0.4835], "side": 1 } }], "head": { "pivot": [0, 0.73, 0.4175], "pieces": [{ "primitive": "sphere", "material": "cream", "at": [0, -0.015, 0.065], "scale": [0.215, 0.225, 0.215], "detail": 16, "sculpt": 0.018 }, { "primitive": "sphere", "material": "dark", "at": [0, 0.065, 0.055], "scale": [0.205, 0.205, 0.18], "detail": 16, "sculpt": 0.018 }, { "primitive": "sphere", "material": "cream", "at": [0, -0.055, 0.21], "scale": [0.095, 0.15, 0.065], "detail": 16 }, { "primitive": "sphere", "material": "pink", "at": [0, -0.115, 0.255], "scale": [0.224, 0.115, 0.125], "detail": 16 }, { "primitive": "sphere", "material": "nostril", "at": [0, -0.203, 0.245], "scale": [0.145, 0.012, 0.06], "detail": 12 }, { "primitive": "sphere", "material": "pink", "at": [0, -0.215, 0.237], "scale": [0.157, 0.026, 0.065], "detail": 12, "gesture": { "kind": "chew", "pivot": [0, -0.215, 0.237], "side": 1 } }, { "primitive": "sphere", "material": "eye", "at": [-0.087, 0.075, 0.207], "scale": [0.068, 0.07344, 0.0374], "detail": 10, "gesture": { "kind": "blink", "pivot": [-0.087, 0.075, 0.207], "side": 1 } }, { "primitive": "sphere", "material": "pupil", "at": [-0.087, 0.0716, 0.23759999999999998], "scale": [0.029240000000000002, 0.03944, 0.01564], "detail": 10, "gesture": { "kind": "blink", "pivot": [-0.087, 0.075, 0.207], "side": 1 } }, { "primitive": "sphere", "material": "white", "at": [-0.09652, 0.0886, 0.25256], "scale": [0.0102, 0.0102, 816e-5], "detail": 8, "gesture": { "kind": "blink", "pivot": [-0.087, 0.075, 0.207], "side": 1 } }, { "primitive": "sphere", "material": "dark", "at": [-0.086, 0.133, 0.2], "scale": [0.078, 0.026, 0.043], "detail": 12 }, { "primitive": "sphere", "material": "dark", "at": [-0.255, 0.09, 5e-3], "scale": [0.139, 0.065, 0.08], "detail": 14, "rotation": [0, 0, -0.28], "gesture": { "kind": "ear", "pivot": [-0.16, 0.09, 5e-3], "side": -1 } }, { "primitive": "sphere", "material": "nostril", "at": [-0.265, 0.096, 0.055], "scale": [0.09, 0.037, 0.023], "detail": 12, "rotation": [0, 0, -0.28], "gesture": { "kind": "ear", "pivot": [-0.16, 0.09, 5e-3], "side": -1 } }, { "primitive": "sphere", "material": "nostril", "at": [-0.115, -0.089, 0.359], "scale": [0.037, 0.045, 0.014], "detail": 12, "rotation": [0, 0, 0.22] }, { "primitive": "sphere", "material": "pink", "at": [-0.115, -0.074, 0.36], "scale": [0.028, 0.014, 0.015], "detail": 10 }, { "primitive": "bentHorn", "material": "ivory", "at": [-0.145, 0.25, 0.015], "radii": [8e-3, 0.045], "height": 0.16, "segments": [10, 4], "bend": [-0.055, 0.04, -0.025] }, { "primitive": "sphere", "material": "eye", "at": [0.087, 0.075, 0.207], "scale": [0.068, 0.07344, 0.0374], "detail": 10, "gesture": { "kind": "blink", "pivot": [0.087, 0.075, 0.207], "side": 1 } }, { "primitive": "sphere", "material": "pupil", "at": [0.087, 0.0716, 0.23759999999999998], "scale": [0.029240000000000002, 0.03944, 0.01564], "detail": 10, "gesture": { "kind": "blink", "pivot": [0.087, 0.075, 0.207], "side": 1 } }, { "primitive": "sphere", "material": "white", "at": [0.07748, 0.0886, 0.25256], "scale": [0.0102, 0.0102, 816e-5], "detail": 8, "gesture": { "kind": "blink", "pivot": [0.087, 0.075, 0.207], "side": 1 } }, { "primitive": "sphere", "material": "dark", "at": [0.086, 0.133, 0.2], "scale": [0.078, 0.026, 0.043], "detail": 12 }, { "primitive": "sphere", "material": "dark", "at": [0.255, 0.09, 5e-3], "scale": [0.139, 0.065, 0.08], "detail": 14, "rotation": [0, 0, 0.28], "gesture": { "kind": "ear", "pivot": [0.16, 0.09, 5e-3], "side": 1 } }, { "primitive": "sphere", "material": "nostril", "at": [0.265, 0.096, 0.055], "scale": [0.09, 0.037, 0.023], "detail": 12, "rotation": [0, 0, 0.28], "gesture": { "kind": "ear", "pivot": [0.16, 0.09, 5e-3], "side": 1 } }, { "primitive": "sphere", "material": "nostril", "at": [0.115, -0.089, 0.359], "scale": [0.037, 0.045, 0.014], "detail": 12, "rotation": [0, 0, -0.22] }, { "primitive": "sphere", "material": "pink", "at": [0.115, -0.074, 0.36], "scale": [0.028, 0.014, 0.015], "detail": 10 }, { "primitive": "bentHorn", "material": "ivory", "at": [0.145, 0.25, 0.015], "radii": [8e-3, 0.045], "height": 0.16, "segments": [10, 4], "bend": [0.055, -0.04, -0.025] }] }, "legs": { "pivots": [[-0.215, 0.36, 0.275], [0.215, 0.36, 0.275], [-0.215, 0.36, -0.29375], [0.215, 0.36, -0.29375]], "pieces": [{ "primitive": "sphere", "material": "cream", "at": [0, -0.105, 0], "scale": [0.073, 0.19, 0.075], "detail": 12 }, { "primitive": "sphere", "material": "dark", "at": [-0.035, -0.272, 0.029], "scale": [0.034, 0.063, 0.091], "detail": 10 }, { "primitive": "sphere", "material": "dark", "at": [0.035, -0.272, 0.029], "scale": [0.034, 0.063, 0.091], "detail": 10 }] } };
const sheep = { "name": "Robot sheep", "scale": 1, "torso": [{ "primitive": "sphere", "material": "cream", "at": [0, 0.54, 0], "scale": [0.32, 0.34, 0.39], "detail": 10, "sculpt": 0.025 }, { "primitive": "sphere", "material": "white", "at": [0, 0.625, -0.23], "scale": [0.335, 0.3, 0.145], "detail": 10, "sculpt": 0.025 }, { "primitive": "sphere", "material": "white", "at": [0, 0.625, -0.010000000000000009], "scale": [0.335, 0.3, 0.145], "detail": 10, "sculpt": 0.025 }, { "primitive": "sphere", "material": "white", "at": [0, 0.625, 0.21], "scale": [0.335, 0.3, 0.145], "detail": 10, "sculpt": 0.025 }, { "primitive": "sphere", "material": "brass", "at": [-0.312, 0.56, -0.21], "scale": [0.029, 0.033, 0.033], "detail": 8 }, { "primitive": "sphere", "material": "brass", "at": [-0.312, 0.56, 0], "scale": [0.029, 0.033, 0.033], "detail": 8 }, { "primitive": "sphere", "material": "brass", "at": [-0.312, 0.56, 0.21], "scale": [0.029, 0.033, 0.033], "detail": 8 }, { "primitive": "sphere", "material": "brass", "at": [0.312, 0.56, -0.21], "scale": [0.029, 0.033, 0.033], "detail": 8 }, { "primitive": "sphere", "material": "brass", "at": [0.312, 0.56, 0], "scale": [0.029, 0.033, 0.033], "detail": 8 }, { "primitive": "sphere", "material": "brass", "at": [0.312, 0.56, 0.21], "scale": [0.029, 0.033, 0.033], "detail": 8 }, { "primitive": "sphere", "material": "mint", "at": [0, 0.87, -0.11], "scale": [0.1, 0.024, 0.105], "detail": 10 }, { "primitive": "cylinder", "material": "dark", "at": [0, 0.64, 0.31], "radius": 0.13, "height": 0.11, "rotation": [1.5707963267948966, 0, 0] }, { "primitive": "sphere", "material": "dark", "at": [0, 0.6, -0.39], "scale": [0.061, 0.065, 0.07], "detail": 10, "gesture": { "kind": "tail", "pivot": [0, 0.65, -0.36], "side": 1 } }], "head": { "pivot": [0, 0.7, 0.34], "pieces": [{ "primitive": "sphere", "material": "dark", "at": [0, 0, 0.06], "scale": [0.22, 0.235, 0.205], "detail": 10 }, { "primitive": "sphere", "material": "black", "at": [0, -0.08, 0.225], "scale": [0.185, 0.12, 0.09], "detail": 10, "gesture": { "kind": "chew", "pivot": [0, -0.08, 0.225], "side": 1 } }, { "primitive": "sphere", "material": "eye", "at": [-0.096, 0.055, 0.221], "scale": [0.075, 0.081, 0.04125], "detail": 10, "gesture": { "kind": "blink", "pivot": [-0.096, 0.055, 0.221], "side": 1 } }, { "primitive": "sphere", "material": "pupil", "at": [-0.096, 0.051250000000000004, 0.25475000000000003], "scale": [0.03225, 0.0435, 0.01725], "detail": 10, "gesture": { "kind": "blink", "pivot": [-0.096, 0.055, 0.221], "side": 1 } }, { "primitive": "sphere", "material": "white", "at": [-0.1065, 0.07, 0.27125], "scale": [0.01125, 0.01125, 9e-3], "detail": 8, "gesture": { "kind": "blink", "pivot": [-0.096, 0.055, 0.221], "side": 1 } }, { "primitive": "sphere", "material": "eye", "at": [0.096, 0.055, 0.221], "scale": [0.075, 0.081, 0.04125], "detail": 10, "gesture": { "kind": "blink", "pivot": [0.096, 0.055, 0.221], "side": 1 } }, { "primitive": "sphere", "material": "pupil", "at": [0.096, 0.051250000000000004, 0.25475000000000003], "scale": [0.03225, 0.0435, 0.01725], "detail": 10, "gesture": { "kind": "blink", "pivot": [0.096, 0.055, 0.221], "side": 1 } }, { "primitive": "sphere", "material": "white", "at": [0.0855, 0.07, 0.27125], "scale": [0.01125, 0.01125, 9e-3], "detail": 8, "gesture": { "kind": "blink", "pivot": [0.096, 0.055, 0.221], "side": 1 } }, { "primitive": "sphere", "material": "cream", "at": [-0.235, 0.075, 0.025], "scale": [0.135, 0.048, 0.082], "detail": 10, "rotation": [0, 0, -0.25], "gesture": { "kind": "ear", "pivot": [-0.16, 0.075, 0.025], "side": -1 } }, { "primitive": "sphere", "material": "brass", "at": [-0.193, 0.075, 0.025], "scale": [0.045, 0.045, 0.045], "detail": 10, "gesture": { "kind": "ear", "pivot": [-0.16, 0.075, 0.025], "side": -1 } }, { "primitive": "sphere", "material": "cream", "at": [0.235, 0.075, 0.025], "scale": [0.135, 0.048, 0.082], "detail": 10, "rotation": [0, 0, 0.25], "gesture": { "kind": "ear", "pivot": [0.16, 0.075, 0.025], "side": 1 } }, { "primitive": "sphere", "material": "brass", "at": [0.193, 0.075, 0.025], "scale": [0.045, 0.045, 0.045], "detail": 10, "gesture": { "kind": "ear", "pivot": [0.16, 0.075, 0.025], "side": 1 } }, { "primitive": "sphere", "material": "cyan", "at": [0, 0.22, 8e-3], "scale": [0.033, 0.033, 0.033], "detail": 8 }] }, "legs": { "pivots": [[-0.22, 0.35, 0.22], [0.22, 0.35, 0.22], [-0.22, 0.35, -0.24], [0.22, 0.35, -0.24]], "pieces": [{ "primitive": "sphere", "material": "brass", "at": [0, 0, 0], "scale": [0.105, 0.105, 0.105], "detail": 10 }, { "primitive": "cylinder", "material": "dark", "at": [0, -0.1125, 0], "radius": 0.065, "height": 0.2125 }, { "primitive": "sphere", "material": "brass", "at": [0, -0.18, 0], "scale": [0.078, 0.078, 0.078], "detail": 10 }, { "primitive": "sphere", "material": "dark", "at": [0, -0.225, 0.055], "scale": [0.115, 0.1, 0.17], "detail": 10 }] } };
const drone = { "name": "Autonomous meadow drone", "body": [{ "primitive": "sphere", "material": "mint", "at": [0, 0, 0], "scale": [0.3, 0.14, 0.25], "detail": 10 }, { "primitive": "sphere", "material": "cream", "at": [0, 0.09, 0], "scale": [0.2, 0.085, 0.17], "detail": 10 }, { "primitive": "sphere", "material": "eye", "at": [-0.1, -5e-3, 0.238], "scale": [0.068, 0.07344, 0.0374], "detail": 10 }, { "primitive": "sphere", "material": "pupil", "at": [-0.1, -0.008400000000000001, 0.2686], "scale": [0.029240000000000002, 0.03944, 0.01564], "detail": 10 }, { "primitive": "sphere", "material": "white", "at": [-0.10952, 86e-4, 0.28356], "scale": [0.0102, 0.0102, 816e-5], "detail": 8 }, { "primitive": "sphere", "material": "eye", "at": [0.1, -5e-3, 0.238], "scale": [0.068, 0.07344, 0.0374], "detail": 10 }, { "primitive": "sphere", "material": "pupil", "at": [0.1, -0.008400000000000001, 0.2686], "scale": [0.029240000000000002, 0.03944, 0.01564], "detail": 10 }, { "primitive": "sphere", "material": "white", "at": [0.09048, 86e-4, 0.28356], "scale": [0.0102, 0.0102, 816e-5], "detail": 8 }], "arms": [{ "primitive": "cylinder", "material": "brass", "at": [-0.24, 0, -0.2], "radius": 0.035, "height": 0.32, "rotation": [0, 0.5, -1.5707963267948966] }, { "primitive": "cylinder", "material": "brass", "at": [-0.24, 0, 0.2], "radius": 0.035, "height": 0.32, "rotation": [0, -0.5, -1.5707963267948966] }, { "primitive": "cylinder", "material": "brass", "at": [0.24, 0, -0.2], "radius": 0.035, "height": 0.32, "rotation": [0, 0.5, 1.5707963267948966] }, { "primitive": "cylinder", "material": "brass", "at": [0.24, 0, 0.2], "radius": 0.035, "height": 0.32, "rotation": [0, -0.5, 1.5707963267948966] }], "propeller": { "pivots": [[-0.39, 0.09, -0.29], [-0.39, 0.09, 0.29], [0.39, 0.09, -0.29], [0.39, 0.09, 0.29]], "pieces": [{ "primitive": "sphere", "material": "dark", "at": [0, -0.045, 0], "scale": [0.071, 0.08, 0.071], "detail": 10 }, { "primitive": "sphere", "material": "cream", "at": [0, 0, 0], "scale": [0.23, 0.017, 0.04], "detail": 10 }, { "primitive": "sphere", "material": "cream", "at": [0, 0, 0], "scale": [0.04, 0.017, 0.23], "detail": 10 }, { "primitive": "sphere", "material": "cyan", "at": [0, 0.014, 0], "scale": [0.036, 0.027, 0.036], "detail": 10 }] } };
const cowCoat$1 = { "patches": [[[0.11, 0.47, 0.105, 0.25], [0.38, 0.42, 0.14, 0.31], [0.65, 0.52, 0.12, 0.28], [0.87, 0.43, 0.13, 0.3], [0.52, 0.88, 0.09, 0.14]], [[0.06, 0.36, 0.13, 0.22], [0.29, 0.6, 0.095, 0.33], [0.56, 0.36, 0.17, 0.27], [0.85, 0.65, 0.1, 0.25], [0.68, 0.87, 0.08, 0.12]], [[0.15, 0.65, 0.16, 0.25], [0.43, 0.34, 0.11, 0.24], [0.68, 0.62, 0.18, 0.32], [0.94, 0.3, 0.08, 0.18], [0.35, 0.86, 0.07, 0.12]], [[0.02, 0.58, 0.1, 0.31], [0.25, 0.34, 0.16, 0.23], [0.51, 0.65, 0.12, 0.28], [0.78, 0.38, 0.15, 0.32], [0.91, 0.84, 0.06, 0.11]]], "resolution": [256, 128], "dark": [49, 48, 46], "light": [238, 228, 204], "roughness": 0.94, "rim": [0.19, 0.1], "wave": [3, 30, 5, 12], "grain": [13, 7, 9, 4] };
const actorAssets = {
  cow,
  sheep,
  drone,
  cowCoat: cowCoat$1
};
const trunk$1 = { "sides": 10, "centerX": [0.07, 1.8], "centerZ": [0.055, 2.1], "baseProfile": [{ "y": -0.06, "r": 0.62 }, { "y": 0.16, "r": 0.57 }, { "y": 0.6, "r": 0.49 }, { "y": 1.08, "r": 0.4 }], "buttressHeight": 0.3, "buttressRadius": 0.14, "topProfile": [{ "y": 2.94, "r": 0.075 }, { "y": 3.12, "r": 0.025 }], "capHeight": 3.15 };
const branches$1 = { "count": 4, "firstHeight": 1.56, "stepHeight": 0.35, "firstParentRadius": 0.34, "branchRatio": 0.6, "trunkRatio": 0.8, "parentRatio": 0.89, "lipOffset": 0.12, "startReach": 0.54, "startLift": 0.08, "endReach": 1.08, "firstTipHeight": 2.48, "riseRatio": 0.48, "sectionCount": 4, "sideBend": 0.065, "drop": 0.09, "taper": 0.78, "capLength": 0.025 };
const grain$1 = { "brightness": 0.94, "contrast": 0.035, "frequency": [16, 2, 11] };
const asset = {
  trunk: trunk$1,
  branches: branches$1,
  grain: grain$1
};
const cache = /* @__PURE__ */ new Map();
const ROOT_SKIRT = 0.5;
const ROOT_SKIRT_FLARE = 0.03;
const { trunk, branches, grain } = asset;
const sides = trunk.sides;
const v = (a) => new Vector3(...a);
const centerAt = (y) => [
  trunk.centerX[0] * Math.sin(y * trunk.centerX[1]),
  y,
  trunk.centerZ[0] * Math.sin(y * trunk.centerZ[1])
];
function normalCoefficients(geometry2) {
  const p = geometry2.attributes.position, c = geometry2.attributes.treeCenter;
  const coefficients = [0, 1, 2].map(() => new Float32Array(p.count * 3));
  const a = new Vector3(), b = new Vector3(), da = new Vector3(), db = new Vector3();
  const at = (attribute2, i) => new Vector3().fromBufferAttribute(attribute2, i);
  const ids = geometry2.index.array;
  for (let i = 0; i < ids.length; i += 3) {
    const [u, w, t] = ids.slice(i, i + 3), origin2 = at(c, u), offset = at(p, u).sub(origin2);
    a.copy(at(c, w)).sub(origin2);
    b.copy(at(c, t)).sub(origin2);
    da.copy(at(p, w)).sub(at(c, w)).sub(offset);
    db.copy(at(p, t)).sub(at(c, t)).sub(offset);
    const terms = [a.clone().cross(b), a.clone().cross(db).add(da.clone().cross(b)), da.clone().cross(db)];
    for (let k = 0; k < 3; k++)
      for (const id of [u, w, t]) {
        coefficients[k][id * 3] += terms[k].x;
        coefficients[k][id * 3 + 1] += terms[k].y;
        coefficients[k][id * 3 + 2] += terms[k].z;
      }
  }
  coefficients.forEach((data, i) => geometry2.setAttribute(`treeNormal${i}`, new BufferAttribute(data, 3)));
}
function createTreeWood(variant = 0) {
  variant = Math.abs(Math.floor(variant)) % 3;
  if (cache.has(variant)) return cache.get(variant);
  const positions = [], centers = [], indices = [], rings = [], forks = [], tips2 = [];
  const add = (point, center2) => {
    const id = positions.length / 3;
    positions.push(...point);
    centers.push(...center2);
    return id;
  };
  const tri = (a, b, c) => indices.push(a, b, c);
  const baseY = trunk.baseProfile[0].y;
  const specifications = [
    { y: baseY - ROOT_SKIRT, r: trunk.baseProfile[0].r + ROOT_SKIRT_FLARE },
    ...trunk.baseProfile
  ];
  let parentRadius = branches.firstParentRadius;
  for (let i = 0; i < branches.count; i++) {
    const y = branches.firstHeight + branches.stepHeight * i, branchRadius = parentRadius * branches.branchRatio, continuingRadius = parentRadius * branches.trunkRatio;
    const lower = specifications.length;
    specifications.push(
      { y: y - branches.lipOffset, r: parentRadius },
      { y: y + branches.lipOffset, r: continuingRadius }
    );
    const sector = (i * 4 + variant) % sides;
    forks.push({ point: centerAt(y), parentRadius, childRadii: [continuingRadius, branchRadius], lower, sector });
    parentRadius = continuingRadius * branches.parentRatio;
  }
  specifications.push(...trunk.topProfile);
  for (const { y, r } of specifications) {
    const center2 = centerAt(y), ring = [];
    for (let j = 0; j < sides; j++) {
      const angle = j * 2 * Math.PI / sides;
      const radius = r + Math.min(1, Math.max(0, 1 - (y - baseY) / trunk.buttressHeight)) * trunk.buttressRadius * Math.pow(Math.cos(angle * 2 + variant * 0.2), 4);
      ring.push(add([center2[0] + radius * Math.cos(angle), y, center2[2] + radius * Math.sin(angle)], center2));
    }
    rings.push(ring);
  }
  for (let k = 0; k < rings.length - 1; k++)
    for (let j = 0; j < sides; j++) {
      const fork = forks.find((f) => f.lower === k);
      if (fork && (j - fork.sector + sides) % sides < 3) continue;
      const next = (j + 1) % sides, a = rings[k][j], b = rings[k][next], c = rings[k + 1][j], d = rings[k + 1][next];
      tri(a, c, b);
      tri(b, c, d);
    }
  const bottom = add(centerAt(specifications[0].y), centerAt(specifications[0].y));
  const top = add(centerAt(trunk.capHeight), centerAt(trunk.capHeight));
  for (let j = 0; j < sides; j++) {
    tri(rings[0][j], rings[0][(j + 1) % sides], bottom);
    tri(rings.at(-1)[(j + 1) % sides], rings.at(-1)[j], top);
  }
  for (const fork of forks) {
    const { lower, sector, point, childRadii } = fork;
    const ring = [];
    for (let j = 0; j <= 3; j++) ring.push(rings[lower][(sector + j) % sides]);
    for (let j = 3; j >= 0; j--) ring.push(rings[lower + 1][(sector + j) % sides]);
    const angle = (sector + 1.5) * 2 * Math.PI / sides;
    const outward = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    const side = new Vector3(-Math.sin(angle), 0, Math.cos(angle));
    const endY = branches.firstTipHeight + (point[1] - branches.firstHeight) * branches.riseRatio;
    const startCenter = v(point).addScaledVector(outward, branches.startReach);
    startCenter.y += branches.startLift;
    const endCenter = v(point).addScaledVector(outward, branches.endReach);
    endCenter.y = endY;
    let previous = ring;
    fork.branchRings = [];
    fork.parentRing = rings[lower];
    fork.continuingRing = rings[lower + 1];
    for (let k = 0; k < branches.sectionCount; k++) {
      const t = k / (branches.sectionCount - 1), center2 = startCenter.clone().lerp(endCenter, t).addScaledVector(side, branches.sideBend * Math.sin(t * Math.PI));
      center2.y -= branches.drop * Math.sin(t * Math.PI);
      const tangent2 = endCenter.clone().sub(startCenter).addScaledVector(side, branches.sideBend * Math.PI * Math.cos(t * Math.PI));
      tangent2.y -= branches.drop * Math.PI * Math.cos(t * Math.PI);
      tangent2.normalize();
      const across = side.clone(), vertical = across.clone().cross(tangent2).normalize();
      const radius = childRadii[1] * (1 - branches.taper * t), next = [];
      for (let j = 0; j < 8; j++) {
        const a = -Math.PI * 0.625 - j * Math.PI / 4;
        next.push(
          add(
            center2.clone().addScaledVector(across, Math.sin(a) * radius).addScaledVector(vertical, Math.cos(a) * radius).toArray(),
            center2.toArray()
          )
        );
      }
      for (let j = 0; j < 8; j++) {
        const n = (j + 1) % 8;
        tri(previous[n], previous[j], next[j]);
        tri(previous[n], next[j], next[n]);
      }
      fork.branchRings.push({ indices: next, center: center2.toArray(), radius });
      previous = next;
    }
    const end = add(
      endCenter.clone().addScaledVector(endCenter.clone().sub(startCenter).normalize(), branches.capLength).toArray(),
      endCenter.toArray()
    );
    for (let j = 0; j < 8; j++) tri(previous[(j + 1) % 8], previous[j], end);
    tips2.push(endCenter.toArray());
  }
  const geometry2 = new BufferGeometry();
  geometry2.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry2.setAttribute("treeCenter", new Float32BufferAttribute(centers, 3));
  const colors = positions.map((value, i) => {
    const x = positions[i - i % 3], y = positions[i - i % 3 + 1], z = positions[i - i % 3 + 2];
    return grain.brightness + grain.contrast * Math.sin(x * grain.frequency[0] + Math.sin(y * grain.frequency[1]) + z * grain.frequency[2]);
  });
  geometry2.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry2.setIndex(indices);
  geometry2.computeVertexNormals();
  normalCoefficients(geometry2);
  geometry2.computeBoundingBox();
  geometry2.computeBoundingSphere();
  geometry2.userData = { forks, tips: tips2, trunkRings: rings, trunkProfile: specifications };
  cache.set(variant, geometry2);
  return geometry2;
}
function configureTreeMaterial(material2) {
  const width = { value: 1 };
  material2.userData.treeWidth = width;
  material2.onBeforeCompile = (shader) => {
    shader.uniforms.treeWidth = width;
    shader.vertexShader = `attribute vec3 treeCenter;
attribute vec3 treeNormal0;
attribute vec3 treeNormal1;
attribute vec3 treeNormal2;
uniform float treeWidth;
#ifdef USE_INSTANCING
attribute float treeInstanceWidth;
#endif
${shader.vertexShader}`;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <beginnormal_vertex>",
      `float woodWidth = treeWidth;
#ifdef USE_INSTANCING
woodWidth = treeInstanceWidth;
#endif
vec3 objectNormal = normalize(treeNormal0 + woodWidth * treeNormal1 + woodWidth * woodWidth * treeNormal2);`
    );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      "vec3 transformed = treeCenter + woodWidth * (position - treeCenter);"
    );
  };
  material2.customProgramCacheKey = () => "continuous-tree-v1";
  addMaterialPatch(material2, { name: "treeWidth" });
}
const geometryCache = /* @__PURE__ */ new Map();
const geometryConstructors = {
  TorusGeometry,
  SphereGeometry,
  BoxGeometry,
  CylinderGeometry,
  ConeGeometry
};
const modelCache = /* @__PURE__ */ new Map();
let materialCache;
function treeTrunkFactor(scale) {
  const { minScale, maxScale, widthAtMin, widthGrowth } = sceneryAsset.tree.trunkWidth;
  return widthAtMin + widthGrowth * Math.max(0, Math.min(1, (scale - minScale) / (maxScale - minScale)));
}
function bakeModel(root) {
  root.updateMatrixWorld(true);
  const byMaterial = /* @__PURE__ */ new Map();
  root.traverse((object) => {
    if (!object.isMesh) return;
    if (!byMaterial.has(object.material)) byMaterial.set(object.material, []);
    const piece = object.geometry.clone().applyMatrix4(object.matrixWorld);
    if (root.userData.animalRig) {
      const count = piece.attributes.position.count, tag = object.userData.gestureKind || 0;
      const pivot = new Vector3(...object.userData.gesturePivot || [0, 0, 0]).applyMatrix4(root.matrixWorld);
      const tags = new Float32Array(count * 2), pivots = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        tags[i * 2] = tag;
        tags[i * 2 + 1] = object.userData.gestureSide || 1;
        pivots.set(pivot.toArray(), i * 3);
      }
      piece.setAttribute("animalGesturePart", new BufferAttribute(tags, 2));
      piece.setAttribute("animalGesturePivot", new BufferAttribute(pivots, 3));
    }
    byMaterial.get(object.material).push(piece);
  });
  const baked = new Group();
  baked.name = root.name;
  baked.userData.parts = {};
  for (const [material2, pieces] of byMaterial) {
    const combined = mergeGeometries(pieces, false);
    pieces.forEach((piece) => piece.dispose());
    if (root.userData.animalRig) combined.userData.animalRig = true;
    const object = new Mesh(combined, root.userData.animalRig ? animalGestureMaterial(material2) : material2);
    object.castShadow = object.receiveShadow = true;
    baked.add(object);
  }
  return baked;
}
function cachedModel(key, root) {
  const baked = bakeModel(root);
  modelCache.set(key, baked);
  return baked.clone();
}
function geometry(kind, args) {
  const key = `${kind}:${args.join(",")}`;
  if (!geometryCache.has(key)) geometryCache.set(key, new geometryConstructors[kind](...args));
  return geometryCache.get(key);
}
function clayTexture() {
  const profile2 = materialAsset.textures.clay;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = profile2.size;
  const context = canvas.getContext("2d");
  const data = context.createImageData(profile2.size, profile2.size);
  for (let p = 0; p < data.data.length; p += 4) {
    const n = profile2.brightness + (p * 13 + (p >>> 5) * 7) % profile2.grainRange;
    data.data[p] = data.data[p + 1] = data.data[p + 2] = n;
    data.data[p + 3] = 255;
  }
  context.putImageData(data, 0, 0);
  const texture2 = new CanvasTexture(canvas);
  texture2.wrapS = texture2.wrapT = RepeatWrapping;
  texture2.repeat.set(...profile2.repeat);
  texture2.colorSpace = SRGBColorSpace;
  return texture2;
}
function woodTexture() {
  const profile2 = materialAsset.textures.wood;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = profile2.size;
  const context = canvas.getContext("2d");
  const data = context.createImageData(profile2.size, profile2.size);
  for (let y = 0; y < profile2.size; y++) {
    for (let x = 0; x < profile2.size; x++) {
      const grain2 = Math.sin(x * profile2.grainFrequency + Math.sin(y * profile2.grainDrift) * profile2.grainBend);
      const knots = Math.sin(
        Math.hypot(x - profile2.knotPosition[0], (y - profile2.knotPosition[1]) * profile2.knotShape) * profile2.knotFrequency
      );
      const value = Math.round(
        profile2.brightness + grain2 * profile2.grainDepth + knots * profile2.knotDepth + (x * 7 + y * 11) % 7
      );
      const p = (y * profile2.size + x) * 4;
      data.data[p] = data.data[p + 1] = data.data[p + 2] = value;
      data.data[p + 3] = 255;
    }
  }
  context.putImageData(data, 0, 0);
  const texture2 = new CanvasTexture(canvas);
  texture2.wrapS = texture2.wrapT = RepeatWrapping;
  texture2.colorSpace = SRGBColorSpace;
  return texture2;
}
function barkTexture() {
  const profile2 = materialAsset.textures.bark;
  const [[frequencyA, driftA, bendA, strengthA], [frequencyB, driftB, bendB, strengthB]] = profile2.grooves;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = profile2.size;
  const context = canvas.getContext("2d");
  const data = context.createImageData(profile2.size, profile2.size);
  for (let y = 0; y < profile2.size; y++)
    for (let x = 0; x < profile2.size; x++) {
      const groove = Math.sin(x * frequencyA + Math.sin(y * driftA) * bendA) * strengthA + Math.sin(x * frequencyB + Math.sin(y * driftB) * bendB) * strengthB;
      const scar = Math.sin(
        Math.hypot(x - profile2.scarPosition[0], (y - profile2.scarPosition[1]) * profile2.scarShape) * profile2.scarFrequency
      ) * profile2.scarDepth;
      const grain2 = (x * 17 + y * 31 + x * y % 29) % 9 - 4;
      const value = Math.max(0, Math.min(255, Math.round(profile2.brightness + groove + scar + grain2)));
      const p = (y * profile2.size + x) * 4;
      data.data[p] = value;
      data.data[p + 1] = value;
      data.data[p + 2] = value;
      data.data[p + 3] = 255;
    }
  context.putImageData(data, 0, 0);
  const texture2 = new CanvasTexture(canvas);
  texture2.wrapS = texture2.wrapT = RepeatWrapping;
  texture2.repeat.set(...profile2.repeat);
  return texture2;
}
function foliageTexture() {
  const profile2 = materialAsset.textures.foliage;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = profile2.size;
  const context = canvas.getContext("2d");
  const image = context.createImageData(profile2.size, profile2.size);
  const { palette: palette2 } = profile2;
  for (let y = 0; y < profile2.size; y++)
    for (let x = 0; x < profile2.size; x++) {
      const wave = Math.sin(x * 0.17 + Math.sin(y * 0.11) * 1.4) + Math.cos(y * 0.19 - x * 0.07);
      const grain2 = (x * 17 + y * 31 + x * y % 29) % profile2.grainRange - Math.floor(profile2.grainRange / 2);
      const color = palette2[(Math.floor((wave + 2) * 1.25) + Math.floor(x / profile2.tile[0]) + Math.floor(y / profile2.tile[1])) % palette2.length];
      const p = (y * profile2.size + x) * 4;
      image.data[p] = Math.max(0, Math.min(255, color[0] + grain2));
      image.data[p + 1] = Math.max(0, Math.min(255, color[1] + grain2));
      image.data[p + 2] = Math.max(0, Math.min(255, color[2] + grain2));
      image.data[p + 3] = 255;
    }
  context.putImageData(image, 0, 0);
  const texture2 = new CanvasTexture(canvas);
  texture2.wrapS = texture2.wrapT = RepeatWrapping;
  texture2.colorSpace = SRGBColorSpace;
  return texture2;
}
function createMaterials() {
  if (materialCache) return materialCache;
  const tactile = clayTexture();
  const { profiles: profiles2 } = materialAsset;
  materialCache = {};
  for (const kind of ["clay", "enamel"])
    for (const [name, color] of Object.entries(materialAsset[kind]))
      materialCache[name] = new MeshStandardMaterial({ ...profiles2[kind], color, map: tactile });
  for (const kind of ["brass", "cyan"]) materialCache[kind] = new MeshStandardMaterial(profiles2[kind]);
  materialCache.eye = materialCache.white;
  materialCache.pupil = materialCache.black;
  const grain2 = woodTexture();
  for (const name of ["wood", "paleWood"]) materialCache[name].map = grain2;
  const bark2 = barkTexture();
  materialCache.bark.map = materialCache.bark.bumpMap = bark2;
  materialCache.bark.bumpScale = materialAsset.textures.bark.bumpScale;
  materialCache.treeWood = materialCache.bark.clone();
  materialCache.treeWood.map = materialCache.treeWood.bumpMap = null;
  materialCache.treeWood.vertexColors = true;
  configureTreeMaterial(materialCache.treeWood);
  const foliage = foliageTexture();
  for (const name of ["leaves", "leavesLight", "leavesDark"]) materialCache[name].map = foliage;
  materialCache.leaves.needsUpdate = materialCache.leavesLight.needsUpdate = materialCache.leavesDark.needsUpdate = true;
  return materialCache;
}
function mesh(parent, type, args, material2, pos = [0, 0, 0], scale = [1, 1, 1]) {
  const object = new Mesh(geometry(type, args), material2);
  object.position.set(...pos);
  object.scale.set(...scale);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}
function sphere(parent, material2, pos, scale, detail = 10) {
  return mesh(parent, "SphereGeometry", [1, detail, 6], material2, pos, scale);
}
function sculptedSphere(parent, material2, pos, scale, amount = 0.025, detail = 10) {
  const key = `sculpted-sphere:${amount}:${detail}`;
  if (!geometryCache.has(key)) {
    const sculpted = geometry("SphereGeometry", [1, detail, Math.max(3, Math.round(detail * 0.6))]).clone();
    const vertices = sculpted.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
      const factor = 1 + amount * Math.sin(x * 4.1 + z * 2.8) * Math.cos(y * 3.7 - z * 1.3);
      vertices.setXYZ(i, x * factor, y * factor, z * factor);
    }
    sculpted.computeVertexNormals();
    geometryCache.set(key, sculpted);
  }
  const object = new Mesh(geometryCache.get(key), material2);
  object.position.set(...pos);
  object.scale.set(...scale);
  object.castShadow = object.receiveShadow = true;
  parent.add(object);
  return object;
}
function box(parent, material2, pos, scale) {
  return mesh(parent, "BoxGeometry", [1, 1, 1], material2, pos, scale);
}
function cylinder(parent, material2, pos, radius, height, rotation) {
  const object = mesh(parent, "CylinderGeometry", [radius, radius, height, 10], material2, pos);
  if (rotation) object.rotation.set(...rotation);
  return object;
}
const cowCoat = actorAssets.cowCoat;
const cowCoatMaterials = [];
function cowCoatVariant(seed, index) {
  let identity = 0;
  for (const char of String(index)) identity = Math.imul(identity ^ char.charCodeAt(0), 16777619);
  let value = (seed ^ identity ^ 1129267540) >>> 0;
  value = Math.imul(value ^ value >>> 16, 2246822507);
  value = Math.imul(value ^ value >>> 13, 3266489909);
  return (value ^ value >>> 16) >>> 30;
}
function createCowCoatMaterial(variant = 0) {
  if (!Number.isInteger(variant) || variant < 0 || variant >= cowCoat.patches.length)
    throw new RangeError("Unknown cow coat variant");
  if (cowCoatMaterials[variant]) return cowCoatMaterials[variant];
  const canvas = document.createElement("canvas");
  const [width, height] = cowCoat.resolution;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d"), image = context.createImageData(width, height);
  const patches = cowCoat.patches[variant];
  const [rimSin, rimCos] = cowCoat.rim;
  const [waveSin, phaseSin, waveCos, phaseCos] = cowCoat.wave;
  const [grainX, grainY, grainPeriod, grainBias] = cowCoat.grain;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const u = x / width, v2 = y / height;
      const black = patches.some(([cx, cy, rx, ry]) => {
        const dx = Math.min(Math.abs(u - cx), 1 - Math.abs(u - cx)) / rx, dy = (v2 - cy) / ry;
        const angle = Math.atan2(dy, dx);
        return dx * dx + dy * dy < 1 + rimSin * Math.sin(angle * waveSin + cx * phaseSin) + rimCos * Math.cos(angle * waveCos + cy * phaseCos);
      });
      const color = black ? cowCoat.dark : cowCoat.light, grain2 = (x * grainX + y * grainY) % grainPeriod - grainBias;
      const i = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) image.data[i + c] = color[c] + grain2;
      image.data[i + 3] = 255;
    }
  context.putImageData(image, 0, 0);
  const coatTexture = new CanvasTexture(canvas);
  coatTexture.colorSpace = SRGBColorSpace;
  const coat = new MeshStandardMaterial({ color: "#ffffff", map: coatTexture, roughness: cowCoat.roughness });
  coat.userData.cowCoatVariant = variant;
  cowCoatMaterials[variant] = coat;
  return coat;
}
const gestureKind = { ear: 1, tail: 2, blink: 3, chew: 4 };
function bentHorn(parent, material2, piece) {
  const [top, bottom] = piece.radii;
  const [radial, vertical] = piece.segments;
  const [sweep, curve, tip] = piece.bend;
  const geometry2 = new CylinderGeometry(top, bottom, piece.height, radial, vertical);
  const positions = geometry2.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);
    const t = (y + piece.height / 2) / piece.height;
    positions.setXYZ(i, positions.getX(i) + (sweep * t + curve * t * t), y, positions.getZ(i) + tip * t * t);
  }
  geometry2.computeVertexNormals();
  geometry2.userData.temporaryCowHorn = true;
  const horn = new Mesh(geometry2, material2);
  horn.position.set(...piece.at);
  parent.add(horn);
  return horn;
}
function actorPieces(parent, materials, pieces) {
  for (const piece of pieces) {
    const material2 = materials[piece.material];
    let part;
    switch (piece.primitive) {
      case "bentHorn":
        part = bentHorn(parent, material2, piece);
        break;
      case "cylinder":
        part = cylinder(parent, material2, piece.at, piece.radius, piece.height, piece.rotation);
        break;
      case "sphere":
        part = piece.sculpt === void 0 ? sphere(parent, material2, piece.at, piece.scale, piece.detail) : sculptedSphere(parent, material2, piece.at, piece.scale, piece.sculpt, piece.detail);
        break;
    }
    if (piece.rotation) part.rotation.set(...piece.rotation);
    if (piece.gesture) {
      const { kind, pivot, side } = piece.gesture;
      Object.assign(part.userData, { gestureKind: gestureKind[kind], gesturePivot: pivot, gestureSide: side });
    }
  }
}
function actorGroup(parent, materials, pieces, pivot) {
  const group = new Group();
  group.position.set(...pivot);
  parent.add(group);
  actorPieces(group, materials, pieces);
  return group;
}
const animalGestureMaterials = /* @__PURE__ */ new WeakMap();
function animalGestureMaterial(source2) {
  if (animalGestureMaterials.has(source2)) return animalGestureMaterials.get(source2);
  const material2 = source2.clone(), previous = source2.onBeforeCompile;
  material2.onBeforeCompile = (shader) => {
    previous?.call(material2, shader);
    shader.vertexShader = "attribute vec2 animalGesturePart;\nattribute vec3 animalGesturePivot;\nattribute vec4 animalGesture;\n" + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      vec3 gestureOffset=transformed-animalGesturePivot;
      float gestureAngle=0.0;
      if(animalGesturePart.x>0.5&&animalGesturePart.x<1.5)gestureAngle=animalGesture.x*animalGesturePart.y;
      if(animalGesturePart.x>1.5&&animalGesturePart.x<2.5)gestureAngle=animalGesture.y;
      if(animalGesturePart.x>0.5&&animalGesturePart.x<2.5){
        float gc=cos(gestureAngle),gs=sin(gestureAngle);
        transformed=animalGesturePivot+vec3(gc*gestureOffset.x-gs*gestureOffset.y,gs*gestureOffset.x+gc*gestureOffset.y,gestureOffset.z);
      }
      if(animalGesturePart.x>2.5&&animalGesturePart.x<3.5)transformed.y=animalGesturePivot.y+gestureOffset.y*(1.0-animalGesture.z);
      if(animalGesturePart.x>3.5)transformed.y+=animalGesture.w;
    `
    );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <beginnormal_vertex>",
      `#include <beginnormal_vertex>
      float normalAngle=animalGesturePart.x>0.5&&animalGesturePart.x<1.5?animalGesture.x*animalGesturePart.y:animalGesturePart.x>1.5&&animalGesturePart.x<2.5?animalGesture.y:0.0;
      float nc=cos(normalAngle),ns=sin(normalAngle);
      objectNormal.xy=mat2(nc,ns,-ns,nc)*objectNormal.xy;
    `
    );
  };
  material2.customProgramCacheKey = () => source2.customProgramCacheKey() + "|animal-gestures-v1";
  addMaterialPatch(material2, { name: "animalGesture" });
  material2.defaultAttributeValues = { animalGesture: [0, 0, 0, 0] };
  animalGestureMaterials.set(source2, material2);
  return material2;
}
function createAnimalGestureDepthMaterial() {
  const source2 = new MeshDepthMaterial({ depthPacking: RGBADepthPacking }), material2 = animalGestureMaterial(source2);
  source2.dispose();
  return material2;
}
function createAnimalGestureGeometry(source2, count) {
  const geometry2 = new BufferGeometry();
  geometry2.index = source2.index;
  for (const [name, attribute2] of Object.entries(source2.attributes)) geometry2.setAttribute(name, attribute2);
  geometry2.boundingBox = source2.boundingBox;
  geometry2.boundingSphere = source2.boundingSphere;
  geometry2.setAttribute(
    "animalGesture",
    new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage)
  );
  geometry2.userData.animalGestureWrapper = true;
  return geometry2;
}
function bakeArticulatedAnimal(animal, legs, head2, size) {
  animal.userData.animalRig = true;
  head2.userData.animalRig = true;
  for (const limb of legs) limb.userData.animalRig = true;
  animal.scale.setScalar(size);
  for (const limb of legs) animal.remove(limb);
  animal.remove(head2);
  const articulated = bakeModel(animal);
  const headPivot = head2.position.clone().multiplyScalar(size);
  head2.position.set(0, 0, 0);
  head2.scale.setScalar(size);
  for (const part of [...bakeModel(head2).children]) {
    part.name = "head";
    part.position.copy(headPivot);
    part.userData = {
      headPart: true,
      pivot: headPivot.toArray(),
      grazeDrop: actorMotion.livestock.clips.graze.drop * size
    };
    articulated.add(part);
  }
  for (let limbIndex = 0; limbIndex < legs.length; limbIndex++) {
    const limb = legs[limbIndex], pivot = limb.position.clone().multiplyScalar(size);
    limb.position.set(0, 0, 0);
    limb.scale.setScalar(size);
    for (const part of [...bakeModel(limb).children]) {
      part.name = `leg-${limbIndex}`;
      part.position.copy(pivot);
      part.userData = { limbIndex, pivot: pivot.toArray() };
      articulated.add(part);
    }
  }
  articulated.userData.articulated = true;
  return articulated;
}
function createAnimal(type = "sheep") {
  const key = `animal:${type}`;
  if (modelCache.has(key)) return modelCache.get(key).clone();
  const materials = { ...createMaterials() };
  const recipe = type === "cow" ? actorAssets.cow : actorAssets.sheep;
  const animal = new Group();
  animal.name = recipe.name;
  if (type === "cow") {
    materials.coat = createCowCoatMaterial();
    for (const [key2, color] of Object.entries(recipe.materials)) {
      materials[key2] = new MeshStandardMaterial({
        color,
        roughness: cowCoat.roughness,
        map: materials.cream.map
      });
    }
  }
  actorPieces(animal, materials, recipe.torso);
  const head2 = actorGroup(animal, materials, recipe.head.pieces, recipe.head.pivot);
  const legs = recipe.legs.pivots.map((pivot) => actorGroup(animal, materials, recipe.legs.pieces, pivot));
  const articulated = bakeArticulatedAnimal(animal, legs, head2, recipe.scale);
  head2.traverse((part) => {
    if (part.geometry?.userData.temporaryCowHorn) part.geometry.dispose();
  });
  modelCache.set(key, articulated);
  return articulated.clone();
}
function createDrone() {
  const materials = createMaterials();
  const recipe = actorAssets.drone;
  const drone2 = new Group();
  drone2.name = recipe.name;
  actorPieces(drone2, materials, recipe.body);
  const propellers = recipe.propeller.pivots.map((pivot, index) => {
    actorPieces(drone2, materials, [recipe.arms[index]]);
    return actorGroup(drone2, materials, recipe.propeller.pieces, pivot);
  });
  drone2.userData.parts = { propellers };
  return drone2;
}
function createTree(variant = 0, maturity = 0) {
  const asset2 = sceneryAsset.tree;
  variant = Math.abs(Math.floor(variant)) % asset2.materialVariants.length;
  const tier = Math.max(0, Math.min(2, Math.round(maturity)));
  const key = `tree:${variant}:${tier}`;
  if (modelCache.has(key)) return cloneTree(modelCache.get(key));
  const m = createMaterials(), tree2 = new Group();
  tree2.name = "clay tree";
  const wood = new Mesh(createTreeWood(variant), m.treeWood);
  wood.name = "tree-wood";
  wood.userData.treeWidth = 1;
  wood.castShadow = wood.receiveShadow = true;
  tree2.add(wood);
  tree2.userData.forks = wood.geometry.userData.forks;
  const tips2 = wood.geometry.userData.tips, up = new Vector3(0, 1, 0);
  const leaf = m[asset2.materialVariants[variant]];
  const positions = [...asset2.centralCrowns, ...tips2, ...asset2.extraCrowns];
  const canopy = positions.slice(0, asset2.crownCount[tier]).map((position, i) => {
    const radial = Math.hypot(position[0], position[2]);
    const jitter = 1 + asset2.jitter * Math.sin(i * 4.71 + variant * 1.93);
    const size = (asset2.radius - asset2.radialTaper * Math.min(1, radial / asset2.maxTaperRadius)) * jitter;
    const [y, yVariation, z, zVariation] = asset2.stretch;
    return [
      position,
      [size, size * (y + yVariation * Math.sin(i + variant)), size * (z + zVariation * Math.cos(i * 2))]
    ];
  });
  const foliage = new Group();
  for (const [position, scale] of canopy) sculptedSphere(foliage, leaf, position, scale, asset2.sculpt, asset2.detail);
  for (let i = 0; i < canopy.length * asset2.marksPerCrown; i++) {
    const [center2, scale] = canopy[i % canopy.length], a = i * 2.399963 + variant * 0.27;
    const ny = i % 2 ? 0.3 : -0.25, ring = Math.sqrt(1 - ny * ny);
    const nx = Math.cos(a) * ring, nz = Math.sin(a) * ring;
    const sculpt = 1 + asset2.sculpt * Math.sin(nx * 4.1 + nz * 2.8) * Math.cos(ny * 3.7 - nz * 1.3);
    const normal2 = new Vector3(nx / scale[0], ny / scale[1], nz / scale[2]).normalize();
    const mark = mesh(
      foliage,
      "SphereGeometry",
      asset2.markGeometry,
      leaf,
      [
        center2[0] + nx * scale[0] * sculpt * 0.92,
        center2[1] + ny * scale[1] * sculpt * 0.92,
        center2[2] + nz * scale[2] * sculpt * 0.92
      ],
      asset2.markSize
    );
    mark.quaternion.setFromUnitVectors(up, normal2);
  }
  const bakedFoliage = bakeModel(foliage).children[0];
  bakedFoliage.name = "tree-foliage";
  bakedFoliage.userData.crownProfile = canopy.map(([position, scale]) => ({
    position,
    radial: Math.hypot(position[0], position[2]),
    size: scale[0]
  }));
  tree2.add(bakedFoliage);
  modelCache.set(key, tree2);
  return cloneTree(tree2);
}
function cloneTree(template) {
  const tree2 = template.clone(), wood = tree2.getObjectByName("tree-wood");
  wood.material = wood.material.clone();
  configureTreeMaterial(wood.material);
  wood.userData.ownedMaterial = true;
  return tree2;
}
function createBridge(width = 2.2, length = 4.5, supportHeight = null) {
  const m = createMaterials();
  const { deck, bolt, post, rail: rails, materials } = sceneryAsset.bridge;
  const bridge2 = new Group();
  const planks = Math.ceil(length / deck.spacing), ownedPlanks = [];
  for (let i = 0; i < planks; i++) {
    const z = -length / 2 + (i + 0.5) * length / planks;
    const y = supportHeight ? supportHeight(0, z) - deck.thickness : Math.sin((i + 0.5) / planks * Math.PI) * deck.rise;
    const plank = box(
      bridge2,
      m[materials.deck[i % materials.deck.length]],
      [0, y + deck.thickness / 2, z],
      [width, deck.thickness, length / planks - deck.gap]
    );
    if (supportHeight) {
      const geometry2 = new BoxGeometry(
        width,
        deck.thickness,
        length / planks - deck.gap,
        Math.ceil(width / deck.drapeSpacing),
        1,
        1
      );
      const position = geometry2.attributes.position, normal2 = geometry2.attributes.normal, step = 0.025;
      for (let vertex = 0; vertex < position.count; vertex++) {
        const x = position.getX(vertex), along2 = z + position.getZ(vertex), side = normal2.getY(vertex);
        position.setY(vertex, supportHeight(x, along2) + position.getY(vertex) - deck.thickness / 2);
        if (side) {
          const dx = (supportHeight(x + step, along2) - supportHeight(x - step, along2)) / (step * 2);
          const dz = (supportHeight(x, along2 + step) - supportHeight(x, along2 - step)) / (step * 2);
          const size = Math.hypot(dx, 1, dz);
          normal2.setXYZ(vertex, -side * dx / size, side / size, -side * dz / size);
        }
      }
      ownedPlanks.push(geometry2);
      plank.geometry = geometry2;
      plank.position.set(0, 0, z);
      plank.scale.setScalar(1);
    }
    [-1, 1].forEach(
      (s) => sphere(
        bridge2,
        m[materials.bolt],
        [
          s * (width / 2 - bolt.inset),
          supportHeight ? supportHeight(s * (width / 2 - bolt.inset), z) + bolt.clearance : y + (deck.thickness + bolt.clearance),
          z
        ],
        bolt.size,
        bolt.detail
      )
    );
  }
  [-1, 1].forEach((side) => {
    for (let i = 0; i < post.count; i++) {
      const x2 = side * width / 2, z = -length / 2 + i * length / (post.count - 1);
      cylinder(
        bridge2,
        m[materials.post],
        [x2, supportHeight ? supportHeight(x2, z) + post.supportedY : post.flatY, z],
        post.radius,
        post.height
      );
    }
    if (!supportHeight) {
      box(
        bridge2,
        m[materials.upperRail],
        [side * width / 2, rails.upper.flatY, 0],
        [...rails.upper.size, length + rails.flatOverhang]
      );
      box(
        bridge2,
        m[materials.lowerRail],
        [side * width / 2, rails.lower.flatY, 0],
        [...rails.lower.size, length + rails.flatOverhang]
      );
      return;
    }
    const sections = Math.ceil(length / rails.drapeSpacing), x = side * width / 2;
    for (let i = 0; i < sections; i++)
      for (const upper of [true, false]) {
        const start = -length / 2 + i * length / sections;
        const end = -length / 2 + (i + 1) * length / sections;
        const profile2 = upper ? rails.upper : rails.lower;
        const height = profile2.supportedY;
        const firstY = supportHeight(x, start) + height, lastY = supportHeight(x, end) + height;
        const delta = new Vector3(0, lastY - firstY, end - start);
        const rail = box(
          bridge2,
          m[upper ? materials.upperRail : materials.lowerRail],
          [x, (firstY + lastY) / 2, (start + end) / 2],
          [...profile2.size, delta.length() + rails.jointOverlap]
        );
        rail.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), delta.normalize());
      }
  });
  const baked = bakeModel(bridge2);
  ownedPlanks.forEach((geometry2) => geometry2.dispose());
  return baked;
}
function createFlowerPatch(seed = 0, count = 5) {
  const asset2 = sceneryAsset.flowers;
  seed = Number.isFinite(seed) ? Math.abs(Math.floor(seed)) % asset2.typeCount : 0;
  count = Number.isFinite(count) ? Math.max(1, Math.min(12, Math.floor(count))) : 5;
  const key = `flowers:${seed}:${count}`;
  if (modelCache.has(key)) return modelCache.get(key).clone();
  const m = createMaterials();
  const patch = new Group();
  for (let i = 0; i < count; i++) {
    const angle = i * 2.39996 + seed;
    const radius = Math.sqrt(i / count) * asset2.radius;
    const flower = new Group();
    flower.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    patch.add(flower);
    const h = asset2.stem.height + (i * 7 + seed) % asset2.stem.radiiCount * asset2.stem.heightStep;
    cylinder(flower, m[asset2.stemMaterial], [0, h / 2, 0], asset2.stem.radius, h);
    const petalMat = m[asset2.petal.materials[(i + seed) % asset2.petal.materials.length]];
    for (let p = 0; p < asset2.petal.count; p++) {
      const a = p * Math.PI * 2 / asset2.petal.count;
      sphere(
        flower,
        petalMat,
        [Math.cos(a) * asset2.petal.radius, h, Math.sin(a) * asset2.petal.radius],
        asset2.petal.size,
        asset2.petal.detail
      );
    }
    sphere(flower, m[asset2.center.material], [0, h + asset2.center.offset, 0], asset2.center.size, asset2.center.detail);
  }
  return cachedModel(key, patch);
}
function createBush(variant = 0) {
  const asset2 = sceneryAsset.bush;
  variant = Math.abs(Math.floor(variant)) % asset2.materialVariants.length;
  const model = getModelAsset("meadow-bush");
  const key = `${model ? "gltf-bush" : "bush"}:${variant}`;
  if (modelCache.has(key)) return modelCache.get(key).clone();
  const m = createMaterials();
  const bush2 = new Group();
  const leaf = m[asset2.materialVariants[variant]];
  if (model) {
    model.scene.updateMatrixWorld(true);
    const materialParts = [
      ["BushBark", m[asset2.stem.material]],
      [`BushLeaves${variant}`, leaf]
    ];
    for (const [name, material2] of materialParts) {
      const source2 = getModelNode(model, name);
      const piece = new Mesh(source2.geometry, material2);
      piece.applyMatrix4(source2.matrixWorld);
      bush2.add(piece);
    }
    return cachedModel(key, bush2);
  }
  const { stem, leaves } = asset2;
  cylinder(bush2, m[stem.material], stem.position, stem.radius, stem.height);
  for (const mound of asset2.mounds) sculptedSphere(bush2, leaf, mound.position, mound.size, asset2.moundSculpt);
  for (let i = 0; i < leaves.count; i++) {
    const angle = i * Math.PI / 2 + variant * leaves.phase;
    const leafForm = sculptedSphere(
      bush2,
      leaf,
      [
        Math.cos(angle) * leaves.reach[0],
        leaves.height + i % 2 * leaves.alternateRise,
        Math.sin(angle) * leaves.reach[1]
      ],
      leaves.size,
      leaves.sculpt
    );
    leafForm.rotation.y = angle;
  }
  return cachedModel(key, bush2);
}
const PRESENTATION$1 = resolveConfig(presentationSettings, "presentation", CONFIG_CONTRACTS.presentation);
if (PRESENTATION$1.camera.near >= PRESENTATION$1.camera.far)
  throw new RangeError("presentation.camera: near must be below far");
if (PRESENTATION$1.renderer.fogNear >= PRESENTATION$1.renderer.fogFar)
  throw new RangeError("presentation.renderer: fogNear must be below fogFar");
const {
  sampleRate,
  clips: { walk }
} = actorMotion.livestock;
const { hover, rotor } = actorMotion.drone.clips;
const DOG_MODEL_SCALE = 1.35 * 0.75;
const DOG_BODY_LENGTH = 1.8;
const DOG_BODY_CENTER_HEIGHT = 0.65;
const TREE_FOOTPRINT = 0.75;
const BUSH_FOOTPRINT = 0.6;
const BUSH_SINK = 0.3;
const cameraDepth = PRESENTATION$1.camera.positionOffsetZ - PRESENTATION$1.camera.lookOffsetZ;
const screenUpY = cameraDepth / Math.hypot(PRESENTATION$1.camera.positionY, cameraDepth);
function assignedDogMesh(actor, fallbackModel) {
  const mesh2 = createDogModel({ ...actor, model: actor?.model ?? fallbackModel });
  mesh2.scale.setScalar(DOG_MODEL_SCALE * mesh2.userData.suggestedScale);
  if (actor?.name) mesh2.name = actor.name;
  return mesh2;
}
const helperKey = (helper) => helper.id == null ? helper.type : `dog:${helper.id}`;
function rng(seed) {
  let s = seed;
  return () => {
    s = s * 1664525 + 1013904223 >>> 0;
    return s / 4294967296;
  };
}
function texture(kind, bump = false) {
  const tile = meadowAsset.surfaceTile;
  const profile2 = tile[kind], colors = bump ? tile.bump : profile2, size = tile.size;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d"), random = rng(profile2.seed);
  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < tile.broadCount; i++) {
    const x = random() * size, y = random() * size, radius = tile.broadRadius[0] + random() * tile.broadRadius[1];
    ctx.fillStyle = colors.broad[i % colors.broad.length];
    ctx.globalAlpha = tile.broadAlpha;
    for (const ox of [-size, 0, size])
      for (const oy of [-size, 0, size]) {
        ctx.beginPath();
        ctx.ellipse(x + ox, y + oy, radius, radius * tile.broadOval, 0, 0, Math.PI * 2);
        ctx.fill();
      }
  }
  for (let i = 0; i < tile.detailCount; i++) {
    const x = random() * size, y = random() * size;
    ctx.fillStyle = colors.detail[i % colors.detail.length];
    ctx.globalAlpha = tile.detailAlpha[0] + random() * tile.detailAlpha[1];
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      tile.detailWidth[0] + random() * tile.detailWidth[1],
      profile2.detailHeight[0] + random() * profile2.detailHeight[1],
      random() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const t = new CanvasTexture(canvas);
  if (!bump) t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}
function segmentDistanceSquared(x, z, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))), px = x - a.x - t * dx, pz = z - a.z - t * dz;
  return px * px + pz * pz;
}
function segmentDistance(x, z, a, b) {
  return Math.sqrt(segmentDistanceSquared(x, z, a, b));
}
function lineDistance(x, z, points) {
  let d = Infinity;
  for (let i = 1; i < points.length; i++) d = Math.min(d, segmentDistanceSquared(x, z, points[i - 1], points[i]));
  return Math.sqrt(d);
}
function boostEnvironmentVibrancy(terrain2, actors, saturation = PRESENTATION$1.renderer.environmentSaturation) {
  const shaderGain = Number.isInteger(saturation) ? saturation.toFixed(1) : String(saturation);
  const actorMaterials = /* @__PURE__ */ new Set();
  actors.traverse((object) => {
    for (const material2 of Array.isArray(object.material) ? object.material : [object.material]) {
      if (material2) actorMaterials.add(material2);
    }
  });
  const environmentClones = /* @__PURE__ */ new Map();
  terrain2.traverse((object) => {
    const sourceMaterials = Array.isArray(object.material) ? object.material : [object.material];
    const materials = sourceMaterials.map((source2) => {
      if (!source2 || !actorMaterials.has(source2)) return source2;
      if (!environmentClones.has(source2)) {
        const clone2 = source2.clone();
        clone2.onBeforeCompile = source2.onBeforeCompile;
        const sourceKey = source2.customProgramCacheKey();
        clone2.customProgramCacheKey = () => sourceKey;
        environmentClones.set(source2, clone2);
      }
      object.userData.ownedMaterial = true;
      return environmentClones.get(source2);
    });
    if (object.material) object.material = Array.isArray(object.material) ? materials : materials[0];
    for (const material2 of materials) {
      if (!material2 || material2.userData.environmentVibrancy !== void 0) continue;
      const originalCompile = material2.onBeforeCompile;
      const originalKey = material2.customProgramCacheKey();
      material2.onBeforeCompile = function(shader, renderer2) {
        originalCompile.call(this, shader, renderer2);
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <tonemapping_fragment>",
          "float environmentLuma = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));\ngl_FragColor.rgb = max(vec3(0.0), mix(vec3(environmentLuma), gl_FragColor.rgb, " + shaderGain + "));\n#include <tonemapping_fragment>"
        );
      };
      material2.customProgramCacheKey = () => originalKey + ":environment-vibrancy-" + saturation;
      addMaterialPatch(material2, { name: "environmentVibrancy", gain: saturation });
      material2.userData.environmentVibrancy = saturation;
      material2.needsUpdate = true;
    }
  });
}
function label(text, color = "#45684d") {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = "#faf6e9";
  x.beginPath();
  x.roundRect(8, 12, 496, 98, 35);
  x.fill();
  x.fillStyle = color;
  x.font = "bold 34px sans-serif";
  x.textAlign = "center";
  x.fillText(text, 256, 76);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  const s = new Sprite(new SpriteMaterial({ map: t, depthTest: false }));
  s.scale.set(6, 1.5, 1);
  return s;
}
class MeadowRenderer {
  // `renderer` and `backend` let the development-only renderer switch supply a WebGPURenderer (ADR 0003).
  constructor(canvas, { renderer: renderer2, backend = "WebGL 2" } = {}) {
    this.frameProbe = null;
    this.backend = backend;
    this.renderer = renderer2 ?? new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(devicePixelRatio * PRESENTATION$1.renderer.renderScale);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = PRESENTATION$1.renderer.exposure;
    this.scene = new Scene();
    this.scene.background = new Color(PRESENTATION$1.lighting.skyDay);
    this.scene.fog = null;
    this.hemisphere = new HemisphereLight(
      PRESENTATION$1.lighting.hemisphereSky,
      PRESENTATION$1.lighting.hemisphereGround,
      PRESENTATION$1.lighting.hemisphereIntensity
    );
    this.scene.add(this.hemisphere);
    this.skyDay = new Color(PRESENTATION$1.lighting.skyDay);
    this.skyStorm = new Color(PRESENTATION$1.lighting.skyStorm);
    this.sun = new DirectionalLight(PRESENTATION$1.lighting.sunColor, PRESENTATION$1.lighting.sunIntensity);
    this.sun.position.set(...PRESENTATION$1.lighting.sunOffset);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(PRESENTATION$1.renderer.shadowMapSize, PRESENTATION$1.renderer.shadowMapSize);
    this.viewShadows = new ViewShadows();
    this.sun.shadow.bias = PRESENTATION$1.lighting.shadowBias;
    this.sun.shadow.normalBias = PRESENTATION$1.lighting.shadowNormalBias;
    this.scene.add(this.sun, this.sun.target);
    this.camera = new OrthographicCamera(-30, 30, 20, -20, PRESENTATION$1.camera.near, PRESENTATION$1.camera.far);
    this.center = new Vector3(-7, 0, 0);
    this.targetCenter = this.center.clone();
    this.terrain = new Group();
    this.actors = new Group();
    this.scene.add(this.terrain, this.actors);
    this.materials = createMaterials();
    const groundMaterials2 = meadowAsset.groundMaterials;
    this.grass = new MeshStandardMaterial({
      ...groundMaterials2.grass,
      map: texture("grass"),
      bumpMap: texture("grass", true)
    });
    this.path = new MeshStandardMaterial({
      ...groundMaterials2.path,
      map: texture("path"),
      bumpMap: texture("path", true),
      side: DoubleSide
    });
    this.pathShoulder = new MeshStandardMaterial({
      ...groundMaterials2.shoulder,
      side: DoubleSide
    });
    installSlopeSoil(this.grass, this.path.map, this.path.bumpMap);
    this.terrainReliefEnabled = { value: 0 };
    for (const material2 of [this.grass, this.path, this.pathShoulder])
      installTerrainRelief(material2, this.terrainReliefEnabled);
    this.water = new MeshStandardMaterial({
      ...groundMaterials2.water,
      side: DoubleSide
    });
    this.targetMat = new MeshBasicMaterial({
      ...meadowAsset.destination.surfaceMaterial,
      side: DoubleSide
    });
    const { post, rail, materials } = sceneryAsset.fence;
    this.fenceParts = [
      new Mesh(
        new CylinderGeometry(post.radius, post.radius, post.height, post.segments),
        this.materials[materials.post]
      ),
      new Mesh(new SphereGeometry(...post.capGeometry), this.materials[materials.post]),
      new Mesh(new BoxGeometry(1, rail.height, rail.depth), this.materials[materials.rails])
    ];
    this.sceneryBatches = [];
    this.sceneryFrustum = new Frustum();
    this.viewMatrix = new Matrix4();
    this.goalPointerTurn = new Quaternion();
    this.goalPointerAxis = new Vector3(0, 1, 0);
    this.animalMeshes = [];
    this.animalBatches = [];
    this.helperMeshes = /* @__PURE__ */ new Map();
    this.resize();
    this.preview = true;
    this.particles = [];
    this.nature = new MeadowNature(this.scene);
    this.waterEffects = new WaterEffects(this.scene);
  }
  resize() {
    this.width = innerWidth;
    this.height = innerHeight;
    this.renderer.setSize(this.width, this.height, false);
    this.aspect = this.width / this.height;
  }
  placeBush(bush2, x, z, scale) {
    this.place(bush2, x, z, scale, false, BUSH_FOOTPRINT);
    bush2.position.y -= BUSH_SINK * scale;
    return bush2;
  }
  place(group, x, z, scale = 1, owned = false, footprint = 0) {
    const groundAt = (px, pz) => groundHeight(this.level, px, pz);
    group.position.set(x, footprint ? footprintGround(groundAt, x, z, footprint * scale) : groundAt(x, z), z);
    group.scale.multiplyScalar(scale);
    group.traverse((o) => {
      if (o.userData.treeWidth !== void 0) {
        o.userData.treeWidth = treeTrunkFactor(scale);
        o.material.userData.treeWidth.value = o.userData.treeWidth;
      }
    });
    if (owned)
      group.traverse((o) => {
        if (o.isMesh) o.userData.ownedGeometry = true;
      });
    this.terrain.add(group);
    return group;
  }
  flat(geometry2, material2, x, z, y = 0.02) {
    const mesh2 = new Mesh(geometry2, material2);
    mesh2.rotation.x = -Math.PI / 2;
    mesh2.position.set(x, y, z);
    mesh2.receiveShadow = true;
    this.terrain.add(mesh2);
    return mesh2;
  }
  setLevel(level2) {
    this.staticShadows?.dispose();
    this.staticShadows = new StaticShadows({
      mapSize: PRESENTATION$1.renderer.staticShadowMapSize,
      depthBias: PRESENTATION$1.renderer.staticShadowDepthBias,
      normalBias: PRESENTATION$1.lighting.shadowNormalBias
    });
    this.level = level2;
    this.barkEffects = [];
    this.terrainReliefEnabled.value = level2.terrain?.enabled ? 1 : 0;
    this.waterEffects.restoreMaterials();
    this.cutaway?.dispose();
    this.cutaway = null;
    this.gateView?.dispose();
    this.gateView?.removeFromParent();
    this.stoneView?.dispose();
    this.stoneView?.removeFromParent();
    this.gateView = this.stoneView = null;
    const geometries = /* @__PURE__ */ new Set(), materials = /* @__PURE__ */ new Set();
    for (const parent of [this.terrain, this.actors])
      parent.traverse((o) => {
        if (o.userData.ownedGeometry) geometries.add(o.geometry);
        if (o.userData.ownedMaterial)
          for (const material2 of Array.isArray(o.material) ? o.material : [o.material]) materials.add(material2);
        if (o.userData.ownedDepthMaterial) materials.add(o.customDepthMaterial);
        if (o.userData.ownedLabel) {
          o.material.map.dispose();
          materials.add(o.material);
        }
        if (o.isInstancedMesh) o.dispose();
        if (o.isSkinnedMesh) o.skeleton.dispose();
      });
    geometries.forEach((g) => g?.dispose());
    materials.forEach((m) => m?.dispose());
    this.terrain.clear();
    this.actors.clear();
    this.sceneryBatches = [];
    this.helperMeshes.clear();
    this.animalMeshes = [];
    this.animalBatches = [];
    this.particles = [];
    const b = level2.bounds, w = b.maxX - b.minX, d = b.maxZ - b.minZ, r = rng(level2.seed), treeRotation = rng(level2.seed ^ 7628133), cx = (b.maxX + b.minX) / 2, cz = (b.maxZ + b.minZ) / 2;
    const { terrain: terrain2, road: road2, river: riverAsset2, destination: destination2, grass: grassAsset, bankReed: bankReed2 } = meadowAsset;
    const { barn: barnAsset } = destination2;
    const ground = new Mesh(
      meadowGeometry(level2, w + terrain2.apronSize, d + terrain2.apronSize, cx, cz),
      this.grass
    );
    ground.name = "Meadow ground";
    ground.receiveShadow = true;
    ground.userData.ownedGeometry = true;
    this.terrain.add(ground);
    this.grass.map.repeat.set(
      (w + terrain2.apronSize) / terrain2.textureRepeatMetres,
      (d + terrain2.apronSize) / terrain2.textureRepeatMetres
    );
    this.grass.bumpMap.repeat.copy(this.grass.map.repeat);
    if (level2.boundary?.length > 4 && !level2.terrain?.enabled) {
      const outline = new Shape();
      level2.boundary.forEach((p, i) => i ? outline.lineTo(p.x, -p.z) : outline.moveTo(p.x, -p.z));
      outline.closePath();
      const geometry2 = new ShapeGeometry(outline);
      geometry2.rotateX(-Math.PI / 2);
      const positions = geometry2.attributes.position, uv = geometry2.attributes.uv;
      geometry2.setAttribute(
        "color",
        new Float32BufferAttribute(new Float32Array(positions.count * 3).fill(1), 3)
      );
      for (let i = 0; i < positions.count; i++)
        uv.setXY(
          i,
          (positions.getX(i) - cx) / (w + terrain2.apronSize) + 0.5,
          0.5 - (positions.getZ(i) - cz) / (d + terrain2.apronSize)
        );
      const meadow = new Mesh(geometry2, this.grass);
      meadow.name = "playable-meadow";
      meadow.position.y = terrain2.boundaryOffset;
      meadow.receiveShadow = true;
      meadow.userData.ownedGeometry = true;
      this.terrain.add(meadow);
    }
    for (const spec of level2.sceneryHills || []) {
      const hill = new Mesh(
        new SphereGeometry(...terrain2.hill.geometry),
        new MeshStandardMaterial({
          color: terrain2.hill.palette[Math.floor(r() * terrain2.hill.palette.length)],
          roughness: 1
        })
      );
      hill.position.set(spec.x, groundHeight(level2, spec.x, spec.z) - terrain2.hill.groundInset, spec.z);
      hill.scale.set(spec.radius, spec.height, spec.radius);
      hill.castShadow = hill.receiveShadow = true;
      hill.userData.ownedGeometry = hill.userData.ownedMaterial = true;
      this.terrain.add(hill);
    }
    const groundAt = (x, z) => groundHeight(level2, x, z);
    const surface = (g, m, height = groundAt, spacing) => {
      if (level2.terrain?.enabled) g = conformSurface(g, height, { spacing });
      const mesh2 = new Mesh(g, m);
      mesh2.receiveShadow = true;
      mesh2.userData.ownedGeometry = true;
      this.terrain.add(mesh2);
      return mesh2;
    };
    const roadCore = level2.roads.length ? createRoadMaterial(this.path) : null, roadShoulder = level2.roads.length ? createRoadMaterial(this.pathShoulder) : null;
    if (level2.roads.length) {
      surface(
        roadNetwork(level2.roads, {
          widthExtra: road2.shoulderWidthExtra,
          ragged: true,
          y: road2.shoulderOffset,
          seed: level2.seed + road2.shoulderSeedOffset
        }),
        roadShoulder
      ).userData.ownedMaterial = true;
      surface(
        roadNetwork(level2.roads, { ragged: true, y: road2.coreOffset, seed: level2.seed }),
        roadCore
      ).userData.ownedMaterial = true;
    }
    const riverViews = [];
    for (const river2 of level2.rivers) {
      const bankMat = new MeshStandardMaterial({ ...meadowAsset.groundMaterials.bank, side: DoubleSide });
      const bank = surface(
        ribbon(river2.points, river2.width + riverAsset2.bankWidthExtra, { y: riverAsset2.bankOffset }),
        bankMat
      );
      bank.userData.ownedMaterial = true;
      const waterHeight = (x, z) => riverSurfaceHeight(level2, river2, x, z);
      const waterGeometry = ribbon(river2.points, river2.width, {
        y: level2.terrain?.enabled ? 0 : riverAsset2.flatSurfaceOffset
      });
      const mesh2 = surface(waterGeometry, this.water, waterHeight, Infinity);
      const a = river2.points[0], b2 = river2.points.at(-1);
      riverViews.push({
        mesh: mesh2,
        heightAt: waterHeight,
        points: river2.points,
        width: river2.width,
        bridges: river2.bridges,
        heading: Math.atan2(b2.x - a.x, b2.z - a.z)
      });
      for (const bridge2 of river2.bridges) {
        const support = level2.terrain?.enabled ? (x, z) => {
          const sine = Math.sin(bridge2.heading), cosine = Math.cos(bridge2.heading);
          return bridgeSurfaceHeight(
            level2,
            bridge2,
            bridge2.x + cosine * x + sine * z,
            bridge2.z - sine * x + cosine * z
          );
        } : null;
        const g = createBridge(bridge2.width, bridge2.length, support);
        g.name = "Bridge";
        g.userData.bridge = bridge2;
        g.rotation.y = bridge2.heading;
        this.place(g, bridge2.x, bridge2.z, 1, true);
        if (level2.terrain?.enabled) g.position.y = 0;
      }
    }
    const t = level2.target, shape = targetFootprint(t), s = shape.halfLength, structure = [];
    this.goal = surface(goalSurface(t), this.targetMat);
    this.goalOutline = surface(
      goalOutline(t),
      new MeshBasicMaterial({ color: destination2.outlineColor, side: DoubleSide })
    );
    this.goalOutline.userData.ownedMaterial = true;
    this.goalFloor = null;
    const beam = (a, b2, height, thickness, mat, coverSide) => {
      const length = Math.hypot(b2.x - a.x, b2.z - a.z), mesh2 = new Mesh(new BoxGeometry(length, height, thickness), mat);
      mesh2.position.set((a.x + b2.x) / 2, height / 2 + groundAt((a.x + b2.x) / 2, (a.z + b2.z) / 2), (a.z + b2.z) / 2);
      mesh2.rotation.y = -Math.atan2(b2.z - a.z, b2.x - a.x);
      if (level2.terrain?.enabled) {
        const p = mesh2.geometry.attributes.position, cosine = Math.cos(mesh2.rotation.y), sine = Math.sin(mesh2.rotation.y);
        const centerHeight = groundAt(mesh2.position.x, mesh2.position.z);
        for (let i = 0; i < p.count; i++) {
          const x = mesh2.position.x + cosine * p.getX(i) + sine * p.getZ(i);
          const z = mesh2.position.z - sine * p.getX(i) + cosine * p.getZ(i);
          p.setY(i, p.getY(i) + groundAt(x, z) - centerHeight);
        }
        mesh2.geometry.computeVertexNormals();
      }
      mesh2.castShadow = mesh2.receiveShadow = true;
      mesh2.userData.ownedGeometry = true;
      mesh2.userData.coverSide = coverSide;
      this.terrain.add(mesh2);
      return mesh2;
    };
    for (const segment of level2.fenceSegments || []) {
      if (segment.material === "stone") continue;
      const { a, b: b2, kind } = segment, len = Math.hypot(b2.x - a.x, b2.z - a.z);
      if (kind === "target" && t.type === "barn") {
        const count = Math.ceil(len / barnAsset.wallSpan);
        for (let i = 0; i < count; i++) {
          const start = { x: a.x + (b2.x - a.x) * i / count, z: a.z + (b2.z - a.z) * i / count }, end = { x: a.x + (b2.x - a.x) * (i + 1) / count, z: a.z + (b2.z - a.z) * (i + 1) / count };
          const dx = (start.x + end.x) / 2 - t.x, dz = (start.z + end.z) / 2 - t.z, c = Math.cos(t.heading || 0), sn = Math.sin(t.heading || 0), lx = dx * c - dz * sn, lz = dx * sn + dz * c;
          const coverSide = Math.abs(Math.abs(lx) - s) < Math.abs(Math.abs(lz) - s) ? lx >= 0 ? "+x" : "-x" : lz >= 0 ? "+z" : "-z";
          structure.push(
            beam(
              start,
              end,
              barnAsset.wallHeight,
              barnAsset.wallThickness,
              this.materials[barnAsset.materials.wall],
              coverSide
            )
          );
          const trim = beam(
            start,
            end,
            barnAsset.wallTrimHeight,
            barnAsset.wallTrimThickness,
            this.materials[barnAsset.materials.trim],
            coverSide
          );
          trim.position.y = barnAsset.wallTrimY + groundAt((start.x + end.x) / 2, (start.z + end.z) / 2);
          structure.push(trim);
        }
      } else if (kind === "target" && t.type === "field") {
        this.placeFence(a, b2);
        const steps = Math.ceil(len / destination2.field.hedgeSpacing);
        for (let i = 0; i < steps; i++)
          this.place(
            createBush(i),
            a.x + (b2.x - a.x) * (i + 0.5) / steps,
            a.z + (b2.z - a.z) * (i + 0.5) / steps,
            destination2.field.hedgeScale
          );
      } else this.placeFence(a, b2);
    }
    this.gateView = createGateView(level2.gates, groundAt);
    this.stoneView = createStoneWallView(level2.fenceSegments, groundAt);
    this.terrain.add(this.gateView, this.stoneView);
    if (t.type === "barn") {
      this.goalFloor = surface(goalSurface(t, barnAsset.floorOffset), this.path);
      const extent = s + barnAsset.roofOverhang, rows = Math.ceil(s * 2 / barnAsset.roofRowWidth), depth = extent * 2 / rows;
      const zs = [-extent];
      for (let i = 1; i < rows; i++) {
        const z = -extent + i * depth;
        zs.push(z - barnAsset.roofGrooveWidth, z, z + barnAsset.roofGrooveWidth);
      }
      zs.push(extent);
      const positions = [], uvs = [], indices = [], ridge = barnAsset.roofRidgeBase + s * 0.5 * Math.tan(barnAsset.roofPitch);
      for (let j = 0; j < zs.length; j++)
        for (const x of [-extent, 0, extent]) {
          const groove = j > 0 && j < zs.length - 1 && (j - 2) % 3 === 0 ? barnAsset.roofGrooveDepth : 0;
          positions.push(x, ridge - Math.abs(x) * Math.tan(barnAsset.roofPitch) - groove, zs[j]);
          uvs.push((x + extent) / barnAsset.roofRowWidth, (zs[j] + extent) / barnAsset.roofRowWidth);
        }
      for (let j = 0; j < zs.length - 1; j++)
        for (let i = 0; i < 2; i++) {
          const a = j * 3 + i, b2 = a + 3;
          indices.push(a, b2, a + 1, a + 1, b2, b2 + 1);
        }
      const roofGeometry = new BufferGeometry();
      roofGeometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
      roofGeometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
      roofGeometry.setIndex(indices);
      roofGeometry.computeVertexNormals();
      const roof = new Mesh(roofGeometry, this.materials[barnAsset.materials.roof]);
      roof.name = "barn-roof";
      roof.castShadow = true;
      roof.userData.ownedGeometry = true;
      roof.userData.coverKind = "roof";
      if (level2.terrain?.enabled) {
        const p = roofGeometry.attributes.position, sine = Math.sin(t.heading || 0), cosine = Math.cos(t.heading || 0);
        for (let i = 0; i < p.count; i++)
          p.setY(
            i,
            p.getY(i) + groundAt(t.x + cosine * p.getX(i) + sine * p.getZ(i), t.z - sine * p.getX(i) + cosine * p.getZ(i))
          );
        roofGeometry.computeVertexNormals();
      }
      roof.position.set(t.x, 0, t.z);
      roof.rotation.y = t.heading || 0;
      this.terrain.add(roof);
      structure.push(roof);
      this.cutaway = new StructureCutaway(t, structure, { halfExtent: s + barnAsset.roofOverhang });
    }
    const sign = label(t.type === "pen" ? "SUNNY PEN" : t.type === "barn" ? "HOME BARN" : "CLOVER FIELD");
    sign.scale.set(...destination2.sign.scale);
    sign.position.set(
      t.x - Math.sin(t.heading || 0) * (s + destination2.sign.frontOffset),
      destination2.sign.height,
      t.z - Math.cos(t.heading || 0) * (s + destination2.sign.frontOffset)
    );
    sign.position.y += groundAt(sign.position.x, sign.position.z);
    sign.name = "Destination introduction";
    sign.userData.ownedLabel = true;
    this.destinationSign = sign;
    this.terrain.add(sign);
    this.addPastureRocks(groundAt);
    for (const obstacle of level2.obstacles) {
      if (obstacle.kind === "rock") continue;
      const treeScale = obstacle.radius * 1.45;
      const tree2 = createTree(Math.floor(r() * 3), treeScale < 1.7 ? 0 : treeScale < 2.4 ? 1 : 2);
      tree2.rotation.y = treeRotation() * Math.PI * 2;
      this.place(tree2, obstacle.x, obstacle.z, treeScale, false, TREE_FOOTPRINT);
      for (let i = 0; i < (hasRootHedge(level2, obstacle) ? 4 : 0); i++) {
        const angle = i * Math.PI / 2;
        this.placeBush(
          createBush(i),
          obstacle.x + Math.cos(angle) * obstacle.radius * 0.48,
          obstacle.z + Math.sin(angle) * obstacle.radius * 0.48,
          obstacle.radius * 0.7
        );
      }
    }
    const meadowClear = (x, z, padding = 0) => x > b.minX + padding && x < b.maxX - padding && z > b.minZ + padding && z < b.maxZ - padding && (!(level2.boundary?.length > 4) || canOccupy(level2, x, z, padding)) && !level2.rivers.some((v2) => lineDistance(x, z, v2.points) < v2.width / 2 + padding + 0.5) && !level2.roads.some((v2) => lineDistance(x, z, v2.points) < v2.width / 2 + padding + 0.35) && Math.hypot(x - t.x, z - t.z) > t.radius + padding + 2 && !level2.obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < o.radius + padding) && !(level2.fenceSegments || []).some((v2) => segmentDistance(x, z, v2.a, v2.b) < padding + 0.7);
    const routeSegments = [];
    let routeLength = 0;
    for (const road3 of level2.roads)
      for (let i = 1; i < road3.points.length; i++) {
        const a = road3.points[i - 1], b2 = road3.points[i], length = Math.hypot(b2.x - a.x, b2.z - a.z);
        if (length) {
          routeLength += length;
          routeSegments.push({ a, b: b2, length, end: routeLength, width: road3.width });
        }
      }
    const candidate = (i, count) => {
      if (i < count * 0.7 && routeLength) {
        const distance2 = (i / (count * 0.7) + r() / (count * 0.7)) * routeLength;
        const segment = routeSegments.find((v2) => v2.end >= distance2) || routeSegments[routeSegments.length - 1];
        const t2 = (distance2 - segment.end + segment.length) / segment.length, dx = (segment.b.x - segment.a.x) / segment.length, dz = (segment.b.z - segment.a.z) / segment.length;
        const offset = (segment.width / 2 + 1.1 + r() * 2.8) * (i % 2 ? 1 : -1);
        return {
          x: segment.a.x + dx * t2 * segment.length - dz * offset,
          z: segment.a.z + dz * t2 * segment.length + dx * offset
        };
      }
      return { x: b.minX + 2 + r() * (w - 4), z: b.minZ + 2 + r() * (d - 4) };
    };
    this.meadowDetails = [];
    this.roughPasture = roughPastureEnabled(level2);
    this.addPastureGrass(meadowClear, groundAt);
    const patches = Math.min(190, Math.ceil(w * d / 130));
    for (let i = 0; i < patches; i++) {
      const { x, z } = candidate(i, patches);
      if (meadowClear(x, z, 1)) {
        const patch = this.place(createFlowerPatch(i, 3), x, z, 0.85 + r() * 0.6);
        if (level2.terrain?.enabled) alignGroundProp(patch, groundAt, x, z);
        this.meadowDetails.push({ x, z, kind: "flower" });
      }
    }
    const tufts = [], tuftBudget = Math.min(650, Math.ceil(w * d / 35));
    for (let i = 0; i < tuftBudget; i++) {
      const { x, z } = candidate(i, tuftBudget);
      if (meadowClear(x, z, 0.4)) {
        tufts.push({ x, z });
        this.meadowDetails.push({ x, z, kind: "tuft" });
      }
    }
    const grassSites = tufts.map((site) => ({
      ...site,
      scaleX: 0.7 + r() * 0.6,
      scaleY: 0.55 + r() * 0.8,
      scaleZ: 0.7 + r() * 0.6,
      heading: r() * Math.PI
    }));
    for (const [blades, sites] of this.plantSiteGroups(grassSites, 1735549299)) {
      const geometry2 = plantClumpGeometry(...grassAsset.geometry, blades);
      const material2 = new MeshStandardMaterial(grassAsset.material);
      const grass2 = new InstancedMesh(geometry2, material2, sites.length);
      const pose = new Object3D();
      sites.forEach((site, i) => {
        pose.position.set(site.x, groundAt(site.x, site.z), site.z);
        pose.scale.set(site.scaleX, site.scaleY, site.scaleZ);
        pose.rotation.y = site.heading;
        pose.updateMatrix();
        grass2.setMatrixAt(i, pose.matrix);
        grass2.setColorAt(i, new Color(grassAsset.color));
      });
      grass2.castShadow = grass2.receiveShadow = false;
      grass2.userData.decorativeGrass = true;
      grass2.userData.ownedGeometry = grass2.userData.ownedMaterial = true;
      this.terrain.add(grass2);
      this.trackScenery(grass2);
    }
    const reeds = level2.rivers.flatMap((river2) => bankClumpSites(river2, r, b)).map((site) => ({ ...site, lean: (r() - 0.5) * bankReed2.lean }));
    for (const [blades, sites] of this.plantSiteGroups(reeds, 1919247716)) {
      const geometry2 = plantClumpGeometry(...bankReed2.geometry, blades);
      const material2 = new MeshStandardMaterial(bankReed2.material);
      const batch = new InstancedMesh(geometry2, material2, sites.length);
      const pose = new Object3D();
      sites.forEach((site, i) => {
        pose.position.set(site.x, groundAt(site.x, site.z), site.z);
        pose.rotation.z = site.lean;
        pose.updateMatrix();
        batch.setMatrixAt(i, pose.matrix);
      });
      batch.castShadow = batch.receiveShadow = false;
      batch.userData.bankReeds = true;
      batch.userData.ownedGeometry = batch.userData.ownedMaterial = true;
      this.terrain.add(batch);
      this.trackScenery(batch);
    }
    const sceneryCount = Math.min(62, 28 + Math.floor(level2.index / 3));
    for (let i = 0; i < sceneryCount; i++) {
      let x, z;
      const side = i % 4;
      if (side < 2) {
        x = b.minX - 12 + r() * (w + 24);
        z = side === 0 ? b.minZ - 4 - r() * 17 : b.maxZ + 4 + r() * 17;
      } else {
        x = side === 2 ? b.minX - 5 - r() * 18 : b.maxX + 5 + r() * 18;
        z = b.minZ + r() * d;
      }
      if (level2.rivers.some((v2) => lineDistance(x, z, v2.points) < v2.width / 2 + 3)) continue;
      const treeScale = 1.3 + r() * 1.8;
      const tree2 = createTree(i % 3, treeScale < 1.7 ? 0 : treeScale < 2.4 ? 1 : 2);
      tree2.rotation.y = treeRotation() * Math.PI * 2;
      this.place(tree2, x, z, treeScale, false, TREE_FOOTPRINT);
    }
    this.bushPlacements = generateBushClusters(level2);
    for (const b2 of this.bushPlacements) this.placeBush(createBush(b2.variant), b2.x, b2.z, b2.scale);
    this.nature.setLevel(level2);
    this.waterEffects.setLevel(level2, {
      grassMaterials: [this.grass],
      pathMaterials: [this.path, roadCore],
      waterMaterial: this.water,
      terrain: this.terrain,
      rivers: riverViews,
      weather: this.nature.weather
    });
    this.terrain.updateMatrixWorld(true);
    this.viewShadows.maxHeight = Math.max(12, new Box3().setFromObject(this.terrain).max.y + 1);
    this.batchScenery();
    this.dog = assignedDogMesh(level2.dog, "pip");
    this.dogGuides = new Group();
    this.dogGuides.scale.setScalar(DOG_MODEL_SCALE);
    this.actors.add(this.dog, this.dogGuides);
    const halo2 = new Mesh(
      new RingGeometry(...feedback.halo.ring),
      new MeshBasicMaterial({
        color: feedback.halo.color,
        transparent: true,
        opacity: feedback.halo.opacity,
        side: DoubleSide,
        depthWrite: false
      })
    );
    halo2.scale.setScalar(1 / 0.75);
    halo2.rotation.x = -Math.PI / 2;
    halo2.position.y = feedback.halo.elevation / 0.75;
    halo2.userData.ownedGeometry = halo2.userData.ownedMaterial = true;
    this.dogGuides.add(halo2);
    this.dogHalo = halo2;
    const arrowShape = new Shape();
    const [tip, ...edges] = feedback.goalPointer.points;
    arrowShape.moveTo(...tip);
    for (const edge of edges) arrowShape.lineTo(...edge);
    arrowShape.closePath();
    this.goalPointer = new Mesh(
      new ShapeGeometry(arrowShape),
      new MeshBasicMaterial({ color: GOAL_POINTER_COLOR, side: DoubleSide, depthWrite: false })
    );
    this.goalPointer.scale.setScalar(1 / 0.75);
    this.goalPointer.rotation.x = Math.PI / 2;
    this.goalPointer.userData.ownedGeometry = this.goalPointer.userData.ownedMaterial = true;
    this.dogGuides.add(this.goalPointer);
    for (const a of level2.animals) {
      const pose = new Object3D();
      pose.position.set(a.x, 0, a.z);
      pose.rotation.y = a.heading ?? Math.PI / 2;
      pose.scale.setScalar(animalScale(a));
      this.animalMeshes.push(pose);
    }
    for (const type of ["sheep", "cow"]) {
      const indices = level2.animals.flatMap((a, i) => a.type === type ? [i] : []);
      if (!indices.length) continue;
      const prototype = createAnimal(type), meshes = [];
      let radius = 0;
      const coats2 = [];
      for (const child of prototype.children) {
        if (!child.geometry.boundingSphere) child.geometry.computeBoundingSphere();
        const sphere2 = child.geometry.boundingSphere, pivot = child.userData.pivot;
        radius = Math.max(radius, sphere2.center.length() + sphere2.radius + (pivot ? Math.hypot(...pivot) : 0));
        if (child.material.userData.cowCoatVariant !== void 0) {
          for (let variant = 0; variant < 4; variant++) {
            const coatIndices = indices.filter(
              (index) => cowCoatVariant(level2.seed, level2.animals[index].id ?? index) === variant
            );
            if (!coatIndices.length) continue;
            const instanced2 = new InstancedMesh(
              child.geometry,
              createCowCoatMaterial(variant),
              coatIndices.length
            );
            instanced2.instanceMatrix.setUsage(DynamicDrawUsage);
            instanced2.castShadow = instanced2.receiveShadow = true;
            instanced2.frustumCulled = false;
            this.actors.add(instanced2);
            coats2.push({ indices: coatIndices, meshes: [instanced2], visibleIndices: [], coatVariant: variant });
          }
          continue;
        }
        const rigGeometry = child.geometry.userData.animalRig ? createAnimalGestureGeometry(child.geometry, indices.length) : child.geometry;
        const instanced = new InstancedMesh(rigGeometry, child.material, indices.length);
        instanced.instanceMatrix.setUsage(DynamicDrawUsage);
        instanced.castShadow = instanced.receiveShadow = true;
        instanced.frustumCulled = false;
        instanced.userData = { ...child.userData, ownedGeometry: Boolean(rigGeometry.userData.animalGestureWrapper) };
        this.actors.add(instanced);
        meshes.push(instanced);
      }
      this.animalBatches.push(
        { indices, meshes, radius, visibleIndices: [] },
        ...coats2.map((batch) => ({ ...batch, radius }))
      );
    }
    let animalDepth = null;
    for (const batch of this.animalBatches)
      for (const mesh2 of batch.meshes)
        if (mesh2.geometry.attributes.animalGesture) {
          mesh2.customDepthMaterial = animalDepth ||= createAnimalGestureDepthMaterial();
          mesh2.userData.ownedDepthMaterial = true;
        }
    boostEnvironmentVibrancy(this.terrain, this.actors);
    this.staticShadows.bake(this.renderer, this.scene, this.camera, this.sun, this.terrain);
    this.center.set(
      level2.spawn.x + (this.aspect <= 1 ? PRESENTATION$1.camera.previewPortraitOffsetX : PRESENTATION$1.camera.previewLandscapeOffsetX),
      0,
      level2.spawn.z + PRESENTATION$1.camera.previewOffsetZ
    );
    this.time = 0;
    this.update(level2, level2.dog, 0, true);
  }
  placeFence(a, b) {
    const { post, rail: railAsset, span } = sceneryAsset.fence;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const sections = Math.max(1, Math.ceil(length / span));
    const group = new Group();
    const at = (i) => ({ x: a.x + (b.x - a.x) * i / sections, z: a.z + (b.z - a.z) * i / sections });
    const add = (part, x, y, z, sx = 1, sy = 1, sz = 1) => {
      const mesh2 = this.fenceParts[part].clone();
      mesh2.position.set(x, y, z);
      mesh2.scale.set(sx, sy, sz);
      mesh2.userData.fencePart = true;
      group.add(mesh2);
      return mesh2;
    };
    for (let i = 0; i <= sections; i++) {
      const p = at(i), y = groundHeight(this.level, p.x, p.z);
      add(0, p.x, y + post.centerY, p.z);
      add(1, p.x, y + post.capPosition, p.z, ...post.capSize);
    }
    for (let i = 0; i < sections; i++) {
      const start = at(i), end = at(i + 1);
      const first = groundHeight(this.level, start.x, start.z);
      const last2 = groundHeight(this.level, end.x, end.z);
      const delta = new Vector3(end.x - start.x, last2 - first, end.z - start.z);
      for (const y of railAsset.heights) {
        const rail = add(
          2,
          (start.x + end.x) / 2,
          (first + last2) / 2 + y,
          (start.z + end.z) / 2,
          delta.length() + railAsset.overhang
        );
        rail.quaternion.setFromUnitVectors(new Vector3(1, 0, 0), delta.normalize());
        delta.set(end.x - start.x, last2 - first, end.z - start.z);
      }
    }
    this.terrain.add(group);
  }
  /** A seeded shared shape bounds submissions; larger clumps use fewer sites.
   * Keep total stems near the previous density so eleven-blade variants do not
   * exceed the mobile triangle budget. Each category varies across level seeds.
   */
  plantSiteGroups(sites, salt, previousBlades = 5) {
    if (!sites.length) return /* @__PURE__ */ new Map();
    const random = rng(this.level.seed ^ salt);
    const blades = 3 + 2 * Math.floor(random() * 5);
    const count = Math.ceil(sites.length * Math.min(1, previousBlades / blades));
    const clumps = Array.from({ length: count }, (_, i) => sites[Math.floor(i * sites.length / count)]);
    return /* @__PURE__ */ new Map([[blades, clumps]]);
  }
  addPastureGrass(clear, groundAt) {
    const sites = pastureGrassSites(this.level, clear);
    for (const [blades, clumps] of this.plantSiteGroups(sites, 1885434740, 8)) {
      const geometry2 = pastureClumpGeometry(blades);
      const material2 = new MeshStandardMaterial({
        color: "#ffffff",
        vertexColors: true,
        roughness: 1,
        side: DoubleSide
      });
      const grass2 = new InstancedMesh(geometry2, material2, clumps.length);
      const pose = new Object3D();
      clumps.forEach((site, i) => {
        pose.position.set(site.x, groundAt(site.x, site.z) - 0.018, site.z);
        pose.scale.setScalar(site.scale);
        pose.rotation.y = site.heading;
        pose.updateMatrix();
        grass2.setMatrixAt(i, pose.matrix);
        this.meadowDetails.push({ ...site, kind: "overgrowth", padding: 0.65 * site.scale });
      });
      grass2.name = "Overgrown pasture grass";
      grass2.castShadow = grass2.receiveShadow = false;
      grass2.userData.decorativeGrass = grass2.userData.pastureGrass = true;
      grass2.userData.ownedGeometry = grass2.userData.ownedMaterial = true;
      this.terrain.add(grass2);
      this.trackScenery(grass2);
    }
  }
  addPastureRocks(groundAt) {
    const rocks = this.level.obstacles.filter((obstacle) => obstacle.kind === "rock");
    if (!rocks.length) return;
    const geometry2 = pastureRockGeometry(), material2 = new MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 1 });
    const batch = new InstancedMesh(geometry2, material2, rocks.length), pose = new Object3D();
    rocks.forEach((rock2, i) => {
      let base = groundAt(rock2.x, rock2.z);
      for (let j = 0; j < 12; j++) {
        const angle = j * Math.PI / 6;
        base = Math.min(base, groundAt(rock2.x + Math.cos(angle) * rock2.radius, rock2.z + Math.sin(angle) * rock2.radius));
      }
      pose.position.set(rock2.x, base - 0.035, rock2.z);
      pose.scale.set(rock2.radius, rock2.height, rock2.radius * (0.8 + rock2.variant * 0.1));
      pose.rotation.y = rock2.heading;
      pose.updateMatrix();
      batch.setMatrixAt(i, pose.matrix);
    });
    batch.name = "Pasture boulders";
    batch.castShadow = batch.receiveShadow = true;
    batch.userData.pastureRocks = batch.userData.ownedGeometry = batch.userData.ownedMaterial = true;
    this.terrain.add(batch);
    this.trackScenery(batch);
  }
  trackScenery(batch) {
    const matrices = batch.instanceMatrix.array.slice(), bounds = new Float32Array(batch.count * 4), matrix = new Matrix4(), sphere2 = new Sphere();
    if (!batch.geometry.boundingSphere) batch.geometry.computeBoundingSphere();
    for (let i = 0; i < batch.count; i++) {
      matrix.fromArray(matrices, i * 16);
      sphere2.copy(batch.geometry.boundingSphere).applyMatrix4(matrix);
      bounds.set([sphere2.center.x, sphere2.center.y, sphere2.center.z, sphere2.radius], i * 4);
    }
    batch.instanceMatrix.setUsage(DynamicDrawUsage);
    batch.frustumCulled = false;
    const widths = batch.geometry.attributes.treeInstanceWidth?.array.slice();
    this.sceneryBatches.push({ batch, matrices, bounds, widths });
  }
  batchScenery() {
    this.terrain.updateMatrixWorld(true);
    const groups = /* @__PURE__ */ new Map();
    this.terrain.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.userData.dynamicScenery || o.userData.ownedGeometry || o.material.transparent)
        return;
      const key = `${o.geometry.id}:${o.userData.treeWidth !== void 0 ? "treeWood" : o.material.id}:${!!(o.castShadow || o.userData.fencePart)}:${o.receiveShadow}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(o);
    });
    for (const pieces of groups.values()) {
      if (pieces.length < 2 && pieces[0].userData.treeWidth === void 0) continue;
      const first = pieces[0], wood = first.userData.treeWidth !== void 0;
      const geometry2 = wood ? first.geometry.clone() : first.geometry;
      if (wood)
        geometry2.setAttribute(
          "treeInstanceWidth",
          new InstancedBufferAttribute(
            new Float32Array(pieces.map((piece) => piece.userData.treeWidth)),
            1
          ).setUsage(DynamicDrawUsage)
        );
      const batch = new InstancedMesh(
        geometry2,
        wood ? createMaterials().treeWood : first.material,
        pieces.length
      );
      if (wood) {
        batch.userData.ownedGeometry = true;
        batch.userData.treeWood = true;
        batch.customDepthMaterial = treeDepthMaterial();
        batch.userData.ownedDepthMaterial = true;
      }
      pieces.forEach((piece, i) => {
        batch.setMatrixAt(i, piece.matrixWorld);
        if (wood && piece.userData.ownedMaterial) piece.material.dispose();
        piece.parent.remove(piece);
      });
      batch.castShadow = !!(first.castShadow || first.userData.fencePart);
      batch.receiveShadow = first.receiveShadow || !!first.userData.fencePart;
      this.terrain.add(batch);
      this.trackScenery(batch);
    }
    const empty = [];
    this.terrain.traverse((o) => {
      if (o.isGroup && !o.children.length) empty.push(o);
    });
    empty.forEach((o) => o.parent.remove(o));
  }
  cullScenery() {
    this.camera.updateMatrixWorld(true);
    this.viewMatrix.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.sceneryFrustum.setFromProjectionMatrix(this.viewMatrix);
    const planes = this.sceneryFrustum.planes;
    for (const { batch, matrices, bounds, widths } of this.sceneryBatches) {
      let count = 0;
      for (let i = 0; i < bounds.length; i += 4) {
        const radius = bounds[i + 3] + PRESENTATION$1.culling.sceneryMargin;
        if (batch.castShadow ? !this.viewShadows.intersects(planes, bounds[i], bounds[i + 1], bounds[i + 2], radius) : planes.some(
          (p) => p.normal.x * bounds[i] + p.normal.y * bounds[i + 1] + p.normal.z * bounds[i + 2] + p.constant < -radius
        ))
          continue;
        batch.instanceMatrix.array.set(matrices.subarray(i * 4, i * 4 + 16), count * 16);
        if (widths) batch.geometry.attributes.treeInstanceWidth.array[count] = widths[i / 4];
        count++;
      }
      batch.count = count;
      batch.visible = count > 0;
      batch.instanceMatrix.needsUpdate = true;
      batch.instanceMatrix.clearUpdateRanges();
      if (count) batch.instanceMatrix.addUpdateRange(0, count * 16);
      if (widths) {
        const attribute2 = batch.geometry.attributes.treeInstanceWidth;
        attribute2.needsUpdate = true;
        attribute2.clearUpdateRanges();
        if (count) attribute2.addUpdateRange(0, count);
      }
    }
  }
  updateAnimalBatches(level2, poseTime) {
    const planes = this.sceneryFrustum.planes, limbTransform = new Matrix4(), limbRotation = new Matrix4(), worldTransform = new Matrix4();
    for (const batch of this.animalBatches) {
      const visible2 = batch.visibleIndices;
      visible2.length = 0;
      for (const index of batch.indices) {
        const pose = this.animalMeshes[index], position = pose.position, bodyRadius = batch.radius * Math.max(Math.abs(pose.scale.x), Math.abs(pose.scale.y), Math.abs(pose.scale.z)), radius = bodyRadius + Math.max(PRESENTATION$1.culling.animalMargin, this.viewShadows.margin(position.y, bodyRadius));
        if (!planes.some(
          (p) => p.normal.x * position.x + p.normal.y * position.y + p.normal.z * position.z + p.constant < -radius
        ))
          visible2.push(index);
      }
      visible2.forEach(
        (index, i) => batch.meshes.forEach((m) => {
          const gesture = m.geometry.attributes.animalGesture, poseState = this.animalMeshes[index].userData, herdPose = poseState.herdPose || {};
          if (gesture)
            gesture.setXYZW(i, herdPose.ear || 0, herdPose.tail || 0, herdPose.blink || 0, herdPose.chew || 0);
          if (m.userData.headPart) {
            const state = this.animalMeshes[index].userData, pivot = m.userData.pivot;
            limbTransform.makeTranslation(
              pivot[0],
              pivot[1] - (state.graze || 0) * m.userData.grazeDrop + (herdPose.headLift || 0),
              pivot[2]
            );
            limbRotation.makeRotationY(herdPose.headYaw || 0);
            limbTransform.multiply(limbRotation);
            limbRotation.makeRotationX(grazingAngle(state, index));
            limbTransform.multiply(limbRotation);
            worldTransform.multiplyMatrices(this.animalMeshes[index].matrix, limbTransform);
            m.setMatrixAt(i, worldTransform);
            return;
          }
          if (m.userData.limbIndex === void 0) {
            m.setMatrixAt(i, this.animalMeshes[index].matrix);
            return;
          }
          const a = level2.animals[index], limb = m.userData.limbIndex, phase = walk.limbPhase[limb], gait = Math.sin(poseTime * walk.frequency + index * walk.phasePerAnimal + phase) * Math.min(walk.maxPitch, animalGaitSpeed(a, this.animalMeshes[index].userData.turnSpeed) * walk.amplitude);
          limbTransform.makeTranslation(...m.userData.pivot);
          limbRotation.makeRotationX(gait);
          limbTransform.multiply(limbRotation);
          worldTransform.multiplyMatrices(this.animalMeshes[index].matrix, limbTransform);
          m.setMatrixAt(i, worldTransform);
        })
      );
      for (const mesh2 of batch.meshes) {
        if (mesh2.geometry.attributes.animalGesture) {
          mesh2.geometry.attributes.animalGesture.needsUpdate = true;
          mesh2.geometry.attributes.animalGesture.clearUpdateRanges();
          if (visible2.length) mesh2.geometry.attributes.animalGesture.addUpdateRange(0, visible2.length * 4);
        }
        mesh2.count = visible2.length;
        mesh2.visible = visible2.length > 0;
        mesh2.instanceMatrix.needsUpdate = true;
        mesh2.instanceMatrix.clearUpdateRanges();
        if (visible2.length) mesh2.instanceMatrix.addUpdateRange(0, visible2.length * 16);
      }
    }
  }
  setFrameProbe(probe2) {
    this.frameProbe = probe2;
  }
  update(level2, dog2, dt, preview2 = false) {
    this.time += dt;
    const enteringPlay = this.preview && !preview2;
    this.preview = preview2;
    this.destinationSign.material.opacity = preview2 ? 1 : Math.max(
      0,
      Math.min(
        1,
        1 - ((level2.time || 0) - PRESENTATION$1.introduction.signHoldSeconds) / PRESENTATION$1.introduction.signFadeSeconds
      )
    );
    this.destinationSign.visible = this.destinationSign.material.opacity > 0;
    const showcase = preview2 && level2.showcase;
    const referenceHeight = preview2 ? PRESENTATION$1.camera.previewPortraitHeight : PRESENTATION$1.camera.playPortraitHeight;
    const half = referenceHeight / (2 * Math.max(1, this.aspect));
    const halfWidth = half * this.aspect;
    let desiredX = preview2 ? level2.spawn.x + (this.aspect <= 1 ? PRESENTATION$1.camera.previewPortraitOffsetX : PRESENTATION$1.camera.previewLandscapeOffsetX) : dog2.x;
    let desiredZ = preview2 ? level2.spawn.z + PRESENTATION$1.camera.previewOffsetZ : dog2.z + PRESENTATION$1.camera.followOffsetZ;
    if (showcase) {
      if (this.showcaseCamera?.level !== level2) {
        this.showcaseCamera = { level: level2, index: 0, rest: 3 };
        this.center.x = dog2.x;
        this.center.z = dog2.z - PRESENTATION$1.camera.lookOffsetZ;
      }
      const scan = this.showcaseCamera;
      const occupied = [dog2, ...level2.helpers || [], ...level2.animals];
      const target2 = scan.point ||= { ...occupied[scan.index % occupied.length] };
      const targetZ = target2.z - PRESENTATION$1.camera.lookOffsetZ;
      const dx = target2.x - this.center.x, dz = targetZ - this.center.z;
      const distance2 = Math.hypot(dx, dz);
      if (dt > 0) {
        if (scan.rest > 0) scan.rest = Math.max(0, scan.rest - dt);
        else if (distance2 < 0.5) {
          scan.index = (scan.index + 1) % occupied.length;
          scan.point = null;
          scan.rest = 3;
        } else {
          const step = Math.min(distance2, dt * 0.65);
          this.center.x += dx / distance2 * step;
          this.center.z += dz / distance2 * step;
        }
      }
      desiredX = this.center.x;
      desiredZ = this.center.z;
    }
    const dogScale = this.dog.scale.x;
    if (dt > 0 || enteringPlay) {
      const follow2 = preview2 ? Math.min(1, dt * PRESENTATION$1.camera.previewFollowRate) : enteringPlay ? 1 : -Math.expm1(-dt * PRESENTATION$1.camera.playFollowRate);
      let offsetX = (this.center.x - desiredX) * (1 - follow2);
      let offsetZ = (this.center.z - desiredZ) * (1 - follow2);
      if (!preview2) {
        const vx = dog2.vx || 0, vz = dog2.vz || 0;
        const forward = offsetX * vx + offsetZ * vz;
        if (forward > 0) {
          const lead = forward / (vx * vx + vz * vz);
          offsetX -= vx * lead;
          offsetZ -= vz * lead;
        }
        const distance2 = Math.hypot(offsetX, offsetZ);
        const maxLag = DOG_BODY_LENGTH * dogScale * PRESENTATION$1.camera.playLagDogLengths;
        if (distance2 > maxLag) {
          offsetX *= maxLag / distance2;
          offsetZ *= maxLag / distance2;
        }
      }
      this.center.x = desiredX + offsetX;
      this.center.z = desiredZ + offsetZ;
    }
    const verticalOffset = preview2 ? 0 : (terrainHeight(level2, dog2.x, dog2.z) + DOG_BODY_CENTER_HEIGHT * dogScale) * screenUpY;
    this.camera.left = -halfWidth;
    this.camera.right = halfWidth;
    this.camera.top = half + verticalOffset;
    this.camera.bottom = -half + verticalOffset;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(
      this.center.x,
      this.center.y + PRESENTATION$1.camera.positionY,
      this.center.z + PRESENTATION$1.camera.positionOffsetZ
    );
    this.camera.lookAt(this.center.x, this.center.y, this.center.z + PRESENTATION$1.camera.lookOffsetZ);
    this.sun.position.set(
      this.center.x + PRESENTATION$1.lighting.sunOffset[0],
      this.center.y + PRESENTATION$1.lighting.sunOffset[1],
      this.center.z + PRESENTATION$1.lighting.sunOffset[2]
    );
    this.sun.target.position.set(this.center.x, this.center.y, this.center.z);
    this.sun.target.updateMatrixWorld();
    this.viewShadows.fit(this.camera, this.sun);
    this.updateBarks(dt);
    this.updateDog(this.dog, dog2, dt, false);
    this.dogGuides.position.copy(this.dog.position);
    this.goalPointer.rotation.set(Math.PI / 2, 0, 0);
    this.goalPointer.quaternion.premultiply(
      this.goalPointerTurn.setFromAxisAngle(
        this.goalPointerAxis,
        Math.atan2(level2.target.x - dog2.x, level2.target.z - dog2.z)
      )
    );
    this.goalPointer.position.y = 0.04 / 0.75;
    this.goalPointer.visible = !preview2;
    drapeGroundGuide(this.dogHalo, level2, this.dog.position.y);
    drapeGroundGuide(this.goalPointer, level2, this.dog.position.y);
    const poseTime = Math.floor(this.time * sampleRate) / sampleRate;
    level2.animals.forEach((a, i) => {
      const m = this.animalMeshes[i];
      m.scale.setScalar(animalScale(a));
      const walkBob = level2.terrain?.enabled ? 0 : Math.sin(poseTime * walk.bobFrequency + i) * Math.min(walk.bobCap, Math.hypot(a.vx, a.vz) * walk.bobAmplitude);
      m.position.set(a.x, terrainHeight(level2, a.x, a.z) + walkBob, a.z);
      if (showcase && !m.userData.showcaseGrazing) {
        m.rotation.y = a.heading || 0;
        m.userData.grazeAnchor = { x: a.x, z: a.z };
        m.userData.grazeWait = 20;
        m.userData.graze = 1;
        m.userData.showcaseGrazing = true;
        updateGrazing(m, a, level2, Math.max(dt, 1e-3));
      }
      updateAnimalTurn(m, a, dt);
      updateGrazing(m, a, level2, dt);
      m.rotation.z = Math.sin(poseTime * walk.rollFrequency + i) * Math.min(walk.rollCap, Math.hypot(a.vx, a.vz) * walk.rollAmplitude);
      m.rotation.x = m.userData.herdPose?.weightShift || 0;
      alignAnimalToTerrain(m, a, level2);
      m.updateMatrix();
    });
    for (const m of this.helperMeshes.values()) m.visible = false;
    for (const h of level2.helpers || []) {
      const key = helperKey(h);
      let m = this.helperMeshes.get(key);
      if (!m) {
        m = h.type === "drone" ? createDrone() : assignedDogMesh(h, "buddy");
        this.helperMeshes.set(key, m);
        this.actors.add(m);
        m.traverse((object) => {
          if (object.isMesh && object.receiveShadow)
            for (const material2 of Array.isArray(object.material) ? object.material : [object.material])
              this.staticShadows.install(material2);
        });
      }
      m.visible = true;
      if (h.type === "drone") {
        m.position.set(
          h.x,
          terrainHeight(level2, h.x, h.z) + hover.height + Math.sin(this.time * hover.frequency) * hover.amplitude,
          h.z
        );
        m.userData.parts.propellers.forEach((p) => p.rotation.y = this.time * rotor.speed);
      } else this.updateDog(m, h, dt, true);
    }
    this.gateView?.update();
    const goalPulse2 = feedback.goalPulse;
    this.goal.material.opacity = goalPulse2.opacity + Math.sin(this.time * goalPulse2.frequency) * goalPulse2.amplitude;
    this.cutaway?.update(
      this.camera,
      [dog2, ...level2.animals, ...(level2.helpers || []).filter((h) => h.type !== "drone")],
      dt
    );
    this.staticShadows.enforceStaticCasters();
    this.nature.update(dt, { dog: dog2, animals: level2.animals, camera: this.camera, time: this.time, paused: dt <= 0 });
    const weather2 = this.nature.weather;
    this.waterEffects.update(dt, {
      weather: weather2,
      movers: [
        { ...dog2, id: "pip" },
        ...level2.animals.map((a) => ({ ...a, id: `flock-${a.id}` })),
        ...(level2.helpers || []).filter((h) => h.type !== "drone").map((h) => ({ ...h, id: `helper-${helperKey(h)}` }))
      ],
      paused: dt <= 0
    });
    this.sun.intensity = PRESENTATION$1.lighting.sunIntensity * weather2.daylight + weather2.lightningFlash;
    this.hemisphere.intensity = PRESENTATION$1.lighting.hemisphereIntensity * weather2.daylight + weather2.lightningFlash * PRESENTATION$1.lighting.hemisphereFlashScale;
    this.scene.background.copy(this.skyDay).lerp(this.skyStorm, weather2.cloudCoverage * PRESENTATION$1.lighting.stormSkyBlend);
    this.scene.fog?.color.copy(this.scene.background);
    for (const p of this.particles) {
      p.life -= dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.velocity.y -= dt * PRESENTATION$1.effects.particleGravity;
      p.mesh.rotation.x += dt * feedback.confetti.spinSpeed;
      p.mesh.scale.setScalar(Math.max(0, p.life));
      if (p.life <= 0) {
        this.actors.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
      }
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    this.cullScenery();
    this.updateAnimalBatches(level2, poseTime);
    const probe2 = this.frameProbe;
    if (probe2) {
      probe2.beforeRender?.();
      this.renderer.render(this.scene, this.camera);
      probe2.afterRender?.(this.renderer.info);
    } else this.renderer.render(this.scene, this.camera);
  }
  celebrate(x, z) {
    const confetti2 = feedback.confetti;
    for (let i = 0; i < PRESENTATION$1.effects.celebrationParticles; i++) {
      const mesh2 = new Mesh(
        new BoxGeometry(...confetti2.box),
        new MeshBasicMaterial({ color: confetti2.colors[i % confetti2.colors.length] })
      );
      mesh2.userData.ownedGeometry = mesh2.userData.ownedMaterial = true;
      mesh2.position.set(x, confetti2.spawnHeight, z);
      this.actors.add(mesh2);
      this.particles.push({
        mesh: mesh2,
        velocity: new Vector3(
          Math.sin(i * confetti2.phaseStep) * confetti2.spread,
          confetti2.upwardSpeed + i % confetti2.upwardVariants,
          Math.cos(i * confetti2.phaseStep) * confetti2.spread
        ),
        life: PRESENTATION$1.effects.celebrationLifeSeconds
      });
    }
  }
  updateDog(mesh2, actor, dt, buddy) {
    const level2 = this.level;
    const height = terrainHeight(level2, actor.x, actor.z);
    const heading = actor.heading ?? (buddy ? mesh2.userData.motion?.previous?.heading ?? mesh2.rotation.y : Math.PI / 2);
    mesh2.position.set(actor.x, height, actor.z);
    const barkKey = buddy ? helperKey(actor) : "player";
    const barking = this.barkEffects.some((effect) => effect.actorKey === barkKey);
    let nearbyAnimals, bowHeading;
    if (dt > 0 && !barking && Math.hypot(actor.vx || 0, actor.vz || 0) < 0.12) {
      let nearest = DOG_SOCIAL_RADIUS ** 2;
      for (const [index, animal] of (level2.animals || []).entries()) {
        const dx = animal.x - actor.x, dz = animal.z - actor.z;
        const gap = dx * dx + dz * dz;
        if (gap < 1e-4 || gap >= DOG_SOCIAL_RADIUS ** 2 || !hasClearGroundPath(level2, actor, animal, 0.15)) continue;
        (nearbyAnimals ??= []).push(animal.id ?? index);
        if (gap < nearest) {
          nearest = gap;
          bowHeading = Math.atan2(dx, dz);
        }
      }
    }
    const sample = { ...actor, heading, barking, nearbyAnimals, bowHeading };
    if (level2.completed) sample.vx = sample.vz = 0;
    updatePipPose(mesh2, sample, dt);
    const visualHeading = heading + (mesh2.userData.motion?.bowYaw || 0);
    mesh2.rotation.set(0, visualHeading, 0, "YXZ");
    if (level2.terrain?.enabled || height !== 0) {
      const span = 0.3 * mesh2.scale.x;
      const grade = (dx, dz) => {
        const ahead = terrainHeight(level2, actor.x + dx, actor.z + dz) - height;
        const behind = height - terrainHeight(level2, actor.x - dx, actor.z - dz);
        return (Math.abs(ahead) <= Math.abs(behind) ? ahead : behind) / span;
      };
      const x = Math.sin(visualHeading) * span;
      const z = Math.cos(visualHeading) * span;
      mesh2.rotation.x = -Math.atan(grade(x, z));
      mesh2.rotation.z = Math.atan(grade(z, -x) * Math.cos(mesh2.rotation.x));
    }
  }
  bark(source2) {
    const origin2 = source2 ? { x: source2.x, z: source2.z } : { x: this.dog.position.x, z: this.dog.position.z };
    const mesh2 = new Mesh(
      barkSurface(this.level, origin2),
      new MeshBasicMaterial({
        color: feedback.bark.color,
        side: DoubleSide,
        transparent: true,
        opacity: PRESENTATION$1.effects.barkOpacity,
        depthTest: true,
        depthWrite: false
      })
    );
    mesh2.renderOrder = 1;
    mesh2.userData.ownedGeometry = mesh2.userData.ownedMaterial = true;
    this.actors.add(mesh2);
    this.barkEffects ??= [];
    const actorKey = source2 ? helperKey({ type: "helper", id: source2.dogId ?? source2.id }) : "player";
    this.barkEffects.push({ mesh: mesh2, origin: origin2, age: 0, actorKey });
    while (this.barkEffects.length > PRESENTATION$1.effects.maxBarkRings) {
      const old = this.barkEffects.shift();
      this.actors.remove(old.mesh);
      old.mesh.geometry.dispose();
      old.mesh.material.dispose();
    }
  }
  updateBarks(dt) {
    for (const effect of this.barkEffects || []) {
      if (dt <= 0) continue;
      effect.age += dt;
      if (effect.age >= PRESENTATION$1.effects.barkSeconds) {
        this.actors.remove(effect.mesh);
        effect.mesh.geometry.dispose();
        effect.mesh.material.dispose();
        continue;
      }
      barkSurface(
        this.level,
        effect.origin,
        1 + effect.age / PRESENTATION$1.effects.barkSeconds * PRESENTATION$1.effects.barkExpansion,
        effect.mesh.geometry
      );
      effect.mesh.material.opacity = PRESENTATION$1.effects.barkOpacity * (1 - effect.age / PRESENTATION$1.effects.barkSeconds);
    }
    this.barkEffects = (this.barkEffects || []).filter((effect) => effect.age < PRESENTATION$1.effects.barkSeconds);
  }
  drawMap(canvas, level2, dog2) {
    const ctx = canvas.getContext("2d"), w = canvas.width, h = canvas.height, world = level2.bounds;
    const view = minimapProjection(world, dog2, w, h, PRESENTATION$1.minimap.viewDepth), { scale, project } = view;
    const px = (x) => project({ x, z: 0 }).x, pz = (z) => project({ x: 0, z }).y;
    clipMinimap(ctx, w, h);
    const shaped = level2.boundary?.length > 4;
    ctx.fillStyle = shaped ? "#172e25" : "#29483a";
    ctx.fillRect(0, 0, w, h);
    if (shaped) {
      ctx.save();
      ctx.beginPath();
      level2.boundary.forEach((p, i) => i ? ctx.lineTo(px(p.x), pz(p.z)) : ctx.moveTo(px(p.x), pz(p.z)));
      ctx.closePath();
      ctx.fillStyle = "#29483a";
      ctx.fill();
      ctx.clip();
    }
    const line = (points, width, color) => {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      points.forEach((p, i) => i ? ctx.lineTo(px(p.x), pz(p.z)) : ctx.moveTo(px(p.x), pz(p.z)));
      ctx.stroke();
    };
    for (const river2 of level2.rivers) {
      line(river2.points, river2.width * scale, "#35b9ed");
      for (const bridge2 of river2.bridges) {
        const vx = Math.sin(bridge2.heading) * bridge2.length / 2, vz = Math.cos(bridge2.heading) * bridge2.length / 2;
        line(
          [
            { x: bridge2.x - vx, z: bridge2.z - vz },
            { x: bridge2.x + vx, z: bridge2.z + vz }
          ],
          Math.max(3, bridge2.width * scale),
          "#dfbd8c"
        );
      }
    }
    for (const road2 of level2.roads) line(road2.points, Math.max(1.5, road2.width * scale), "#f0c777");
    drawGoalMap(ctx, level2.target, (p) => ({ x: px(p.x), y: pz(p.z) }));
    for (const fence2 of level2.fenceSegments || [])
      line(
        [fence2.a, fence2.b],
        fence2.material === "stone" ? 2 : fence2.kind === "boundary" ? 1 : 1.5,
        fence2.material === "stone" ? "#d5d9c9" : "#c0a67b"
      );
    for (const gate2 of level2.gates || [])
      if (gate2.operable && !gate2.open) {
        const segment = gateSegment(gate2);
        line([segment.a, segment.b], 2.5, "#ffad45");
      }
    const dot = (x, z, r, c, outline = "#183027") => {
      ctx.fillStyle = c;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px(x), pz(z), r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };
    const states = minimapLivestockStates(level2);
    for (const a of level2.animals) drawLivestockMarker(ctx, project(a), a, states.get(a));
    dot(dog2.x, dog2.z, 4.8, "#ffd166");
    ctx.strokeStyle = "#ffe6a3";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px(dog2.x), pz(dog2.z), 7, 0, Math.PI * 2);
    ctx.stroke();
    for (const helper of level2.helpers || []) dot(helper.x, helper.z, 3, "#45d9ef", "#102c39");
    if (shaped) ctx.restore();
    ctx.restore();
    drawGoalDirection(ctx, level2.target, view);
  }
}
const mix = { "masterGain": { "value": 0.975, "_comment": "Unmuted master gain; scales all audio buses.", "min": 0, "max": 1 }, "musicGain": { "value": 0.63, "_comment": "Normal music bus gain, including recovery after thunder.", "min": 0, "max": 1 }, "effectsGain": { "value": 0.6, "_comment": "Recorded animals and event sound bus gain.", "min": 0, "max": 1 }, "ambienceGain": { "value": 0.38, "_comment": "Weather and bird bus gain.", "min": 0, "max": 1 }, "smoothingSeconds": { "value": 0.025, "_comment": "Gain target time constant for activation, mute and pause.", "min": 1e-3, "max": 2 } };
const scheduler = { "startLeadSeconds": { "value": 0.06, "_comment": "Initial look-ahead before the first music step.", "min": 0, "max": 1 }, "intervalMs": { "value": 100, "_comment": "Music scheduling timer interval in milliseconds.", "min": 10, "max": 1e3 }, "lookAheadSeconds": { "value": 0.25, "_comment": "How far ahead each music scheduling callback queues notes.", "min": 0.01, "max": 2 }, "maxStepsPerTick": { "value": 8, "_comment": "Hard work budget per scheduler callback; missed beats are skipped.", "min": 1, "max": 64 } };
const birds = { "clearDelaySeconds": { "value": 4, "_comment": "Minimum delay between clear-weather bird calls.", "min": 0.1, "max": 120 }, "clearJitterSeconds": { "value": 6, "_comment": "Additional random clear-weather bird delay.", "min": 0, "max": 120 }, "rainDelaySeconds": { "value": 10, "_comment": "Minimum delay between rainy-weather bird calls.", "min": 0.1, "max": 120 }, "rainJitterSeconds": { "value": 10, "_comment": "Additional random rainy-weather bird delay.", "min": 0, "max": 120 }, "frameCapSeconds": { "value": 0.25, "_comment": "Maximum elapsed bird clock step; avoids return-from-background bursts.", "min": 1e-3, "max": 1 }, "rainSuppressionIntensity": { "value": 0.7, "_comment": "Rain intensity at which bird calls stop; storms always suppress calls.", "min": 0, "max": 1 }, "clearGain": { "value": 0.03, "_comment": "Per-call bird gain in clear or windy weather.", "min": 0, "max": 1 }, "rainGain": { "value": 0.018, "_comment": "Per-call bird gain in light rain.", "min": 0, "max": 1 } };
const livestock = { "frameCapSeconds": { "value": 0.1, "_comment": "Maximum livestock clock step on one update.", "min": 1e-3, "max": 1 }, "alertThreshold": { "value": 0.03, "_comment": "Alert above this level uses the herded call cadence.", "min": 0, "max": 1 }, "initialDelaySeconds": { "value": 8, "_comment": "Minimum initial call delay before species scaling.", "min": 0, "max": 300 }, "initialJitterSeconds": { "value": 32, "_comment": "Seeded initial delay spread before species scaling.", "min": 0, "max": 300 }, "calmDelaySeconds": { "value": 26, "_comment": "Minimum calm or wandering call interval before species scaling.", "min": 0.1, "max": 600 }, "calmJitterSeconds": { "value": 24, "_comment": "Seeded spread of calm call intervals.", "min": 0, "max": 600 }, "herdedDelaySeconds": { "value": 60, "_comment": "Minimum herded call interval; a new bolt still calls immediately.", "min": 0.1, "max": 600 }, "herdedJitterSeconds": { "value": 60, "_comment": "Seeded spread of herded call intervals.", "min": 0, "max": 600 }, "sheepIntervalScale": { "value": 2, "_comment": "Multiplier applied only to sheep call intervals.", "min": 0.1, "max": 10 }, "maxStartsPerFrame": { "value": 2, "_comment": "Ordinary call starts allowed per simulation update.", "min": 1, "max": 32 }, "maxVoices": { "value": 6, "_comment": "Maximum overlapping livestock calls; a new bolt replaces the oldest.", "min": 1, "max": 32 }, "maxDistance": { "value": 38, "_comment": "Listener distance beyond which calls are skipped, in world units.", "min": 0, "max": 500 }, "attenuationDistance": { "value": 12, "_comment": "World distance at which call gain halves.", "min": 0.1, "max": 500 }, "gain": { "value": 0.0462, "_comment": "Baseline per-call livestock gain before state and distance scaling.", "min": 0, "max": 1 }, "herdedGainScale": { "value": 1.25, "_comment": "Gain multiplier while herded or bolting.", "min": 0, "max": 4 }, "cowPitchBase": { "value": 1.1, "_comment": "Lowest identity playback rate for cows before per-call variation.", "min": 0.1, "max": 4 }, "cowPitchSpread": { "value": 0.04, "_comment": "Seeded identity playback-rate spread for cows.", "min": 0, "max": 1 }, "cowPitchVariation": { "value": 8e-3, "_comment": "Peak-to-peak cow playback-rate variation between calls.", "min": 0, "max": 1 }, "sheepPitchBase": { "value": 0.94, "_comment": "Lowest identity playback rate for sheep before per-call variation.", "min": 0.1, "max": 4 }, "sheepPitchSpread": { "value": 0.025, "_comment": "Seeded identity playback-rate spread for sheep.", "min": 0, "max": 1 }, "sheepPitchVariation": { "value": 6e-3, "_comment": "Peak-to-peak sheep playback-rate variation between calls.", "min": 0, "max": 1 }, "durationMinScale": { "value": 0.93, "_comment": "Minimum livestock duration multiplier.", "min": 0.1, "max": 1 }, "durationMaxScale": { "value": 1, "_comment": "Maximum livestock duration multiplier.", "min": 0.1, "max": 2 }, "durationBaseScale": { "value": 0.94, "_comment": "Base livestock duration multiplier before seeded variation.", "min": 0.1, "max": 2 }, "durationSpread": { "value": 0.06, "_comment": "Seeded identity duration spread.", "min": 0, "max": 1 }, "durationVariation": { "value": 0.02, "_comment": "Peak-to-peak per-call duration variation.", "min": 0, "max": 1 } };
const voices$1 = { "loadTimeoutMs": { "value": 1e4, "_comment": "Timeout for each recorded animal asset request.", "min": 100, "max": 6e4 }, "noiseBufferSeconds": { "value": 2, "_comment": "Reusable weather/thunder noise buffer duration.", "min": 0.1, "max": 10 }, "startLeadSeconds": { "value": 0.01, "_comment": "Lead time before a recorded or fallback animal source starts.", "min": 0, "max": 0.5 }, "barkDurationSeconds": { "value": 0.28, "_comment": "Synthesized bark duration and missing-buffer duration fallback.", "min": 0.02, "max": 10 }, "cowDurationSeconds": { "value": 1.25, "_comment": "Synthesized cow duration and missing-buffer duration fallback.", "min": 0.02, "max": 10 }, "sheepDurationSeconds": { "value": 0.85, "_comment": "Synthesized sheep duration and missing-buffer duration fallback.", "min": 0.02, "max": 10 }, "livestockFadeSeconds": { "value": 0.08, "_comment": "Maximum livestock tail fade duration.", "min": 1e-3, "max": 1 }, "livestockFadeFraction": { "value": 0.15, "_comment": "Maximum fraction of a livestock call used by its tail fade.", "min": 1e-3, "max": 0.5 }, "livestockAttackSeconds": { "value": 0.02, "_comment": "Maximum livestock onset fade duration.", "min": 1e-3, "max": 1 }, "livestockAttackFraction": { "value": 0.1, "_comment": "Maximum fraction of a livestock call used by its onset fade.", "min": 1e-3, "max": 0.5 }, "stopPaddingSeconds": { "value": 0.02, "_comment": "Buffer-source stop padding after its audible envelope.", "min": 0, "max": 1 } };
const weather = { "defaultIntensity": { "value": 0.3, "_comment": "Intensity for a weather name without a structured state.", "min": 0, "max": 1 }, "stormRainScale": { "value": 1, "_comment": "Rain-bed scale for storms.", "min": 0, "max": 2 }, "heavyRainScale": { "value": 0.85, "_comment": "Rain-bed scale for heavy rain.", "min": 0, "max": 2 }, "lightRainScale": { "value": 0.5, "_comment": "Rain-bed scale for other rain.", "min": 0, "max": 2 }, "rainGain": { "value": 0.032, "_comment": "Rain noise gain before tier and intensity scaling.", "min": 0, "max": 1 }, "windGain": { "value": 0.024, "_comment": "Wind noise gain before intensity scaling.", "min": 0, "max": 1 }, "rainLowpassHz": { "value": 2200, "_comment": "Rain noise low-pass cutoff in hertz.", "min": 20, "max": 2e4 }, "windLowpassHz": { "value": 500, "_comment": "Wind noise low-pass cutoff in hertz.", "min": 20, "max": 2e4 }, "gainChangeThreshold": { "value": 1e-3, "_comment": "Minimum weather gain change before scheduling a target.", "min": 0, "max": 0.1 }, "smoothingSeconds": { "value": 0.8, "_comment": "Time constant for weather gain changes.", "min": 1e-3, "max": 10 } };
const thunder = { "eventToleranceSeconds": { "value": 0.2, "_comment": "Grace period after the paired thunder delay; older events are observed silently.", "min": 0, "max": 2 }, "startLeadSeconds": { "value": 0.01, "_comment": "Minimum lead before a thunder source begins.", "min": 0, "max": 0.5 }, "durationSeconds": { "value": 3, "_comment": "Minimum rolling thunder duration.", "min": 0.1, "max": 20 }, "durationJitterSeconds": { "value": 2, "_comment": "Additional random rolling thunder duration.", "min": 0, "max": 20 }, "duckMusicGain": { "value": 0.24, "_comment": "Music bus gain during thunder.", "min": 0, "max": 1 }, "duckSeconds": { "value": 0.04, "_comment": "Time constant when ducking music for thunder.", "min": 1e-3, "max": 2 }, "recoveryFraction": { "value": 0.72, "_comment": "Fraction of thunder duration before music recovers.", "min": 0, "max": 1 }, "recoverySeconds": { "value": 0.35, "_comment": "Music recovery time constant after thunder.", "min": 1e-3, "max": 5 } };
const effects = { "maxVoices": { "value": 128, "_comment": "Shared active-source ceiling for synthesized event notes.", "min": 1, "max": 512 }, "barkGain": { "value": 0.2, "_comment": "Per-voice dog bark gain.", "min": 0, "max": 1 }, "pipPitch": { "value": 0.78, "_comment": "Pip bark playback rate; Buddy keeps the source rate.", "min": 0.1, "max": 4 }, "phraseSpacingSeconds": { "value": 0.115, "_comment": "Spacing between reward/UI phrase notes.", "min": 1e-3, "max": 2 }, "noteDurationSeconds": { "value": 0.28, "_comment": "Reward/UI phrase note duration.", "min": 0.01, "max": 5 }, "noteGain": { "value": 0.16, "_comment": "Reward/UI phrase note gain.", "min": 0, "max": 1 } };
const settings$1 = {
  mix,
  scheduler,
  birds,
  livestock,
  voices: voices$1,
  weather,
  thunder,
  effects
};
const transport = { "tempo": { "value": 70, "_comment": "Score tempo in beats per minute; eighth-note timing is owned by FarmAudio.", "min": 20, "max": 300 } };
const score = { "swing": { "value": 0.16, "_comment": "Delay of odd eighth notes, expressed as a fraction of one eighth.", "min": 0, "max": 0.49 }, "chordRollSeconds": { "value": 0.018, "_comment": "Delay between consecutive notes in a chord.", "min": 0, "max": 0.2 }, "chordDurationEighths": { "value": 7.2, "_comment": "Duration of the electric-piano chord in eighth notes.", "min": 0.1, "max": 16 }, "chordGain": { "value": 0.033, "_comment": "First chord per phrase voice gain.", "min": 0, "max": 1 }, "answerChordGain": { "value": 0.025, "_comment": "Second chord per phrase voice gain.", "min": 0, "max": 1 }, "bassDurationEighths": { "value": 3.5, "_comment": "Duration of the main bass notes in eighth notes.", "min": 0.1, "max": 16 }, "bassGain": { "value": 0.085, "_comment": "Main bass per-voice gain.", "min": 0, "max": 1 }, "bassFillDurationEighths": { "value": 1.65, "_comment": "Duration of bass answer notes in eighth notes.", "min": 0.1, "max": 16 }, "bassFillGain": { "value": 0.045, "_comment": "Bass answer per-voice gain.", "min": 0, "max": 1 }, "melodyDurationEighths": { "value": 3.2, "_comment": "Duration of sparse melody notes in eighth notes.", "min": 0.1, "max": 16 }, "melodyGain": { "value": 0.018, "_comment": "Sparse melody per-voice gain.", "min": 0, "max": 1 }, "kickDurationSeconds": { "value": 0.28, "_comment": "Low kick note duration.", "min": 0.01, "max": 5 }, "kickGain": { "value": 0.075, "_comment": "Main kick per-voice gain.", "min": 0, "max": 1 }, "pickupKickGain": { "value": 0.035, "_comment": "Quiet pickup kick gain.", "min": 0, "max": 1 }, "tapDelaySeconds": { "value": 0.018, "_comment": "Offset of the rounded low taps.", "min": 0, "max": 0.5 }, "tapDurationSeconds": { "value": 0.22, "_comment": "Rounded low-tap duration.", "min": 0.01, "max": 5 }, "tapGain": { "value": 0.017, "_comment": "Rounded low-tap gain.", "min": 0, "max": 1 }, "answerTapDurationSeconds": { "value": 0.19, "_comment": "Quiet answer-tap duration.", "min": 0.01, "max": 5 }, "answerTapGain": { "value": 9e-3, "_comment": "Quiet answer-tap gain.", "min": 0, "max": 1 }, "keyPartialDurationScale": { "value": 0.55, "_comment": "Duration scale for the quiet octave partial of keys.", "min": 0.01, "max": 1 }, "keyPartialGainScale": { "value": 0.14, "_comment": "Gain scale for the quiet octave partial of keys.", "min": 0, "max": 1 } };
const voices = { "maxActive": { "value": 128, "_comment": "Shared active-source ceiling before a new music voice is skipped.", "min": 1, "max": 512 }, "bassAttackSeconds": { "value": 0.055, "_comment": "Bass attack ramp duration.", "min": 1e-3, "max": 2 }, "percussionAttackSeconds": { "value": 0.03, "_comment": "Kick and tap attack ramp duration.", "min": 1e-3, "max": 2 }, "melodyAttackSeconds": { "value": 0.08, "_comment": "Melody attack ramp duration.", "min": 1e-3, "max": 2 }, "keysAttackSeconds": { "value": 0.055, "_comment": "Key attack ramp duration.", "min": 1e-3, "max": 2 }, "melodyLowpassHz": { "value": 1050, "_comment": "Melody low-pass cutoff in hertz.", "min": 20, "max": 2e4 }, "keysLowpassHz": { "value": 1450, "_comment": "Key low-pass cutoff in hertz.", "min": 20, "max": 2e4 }, "bassLowpassHz": { "value": 700, "_comment": "Low-pass cutoff for bass and low percussion in hertz.", "min": 20, "max": 2e4 }, "releaseSeconds": { "value": 0.06, "_comment": "Final zero-gain envelope ramp after the audible decay.", "min": 1e-3, "max": 2 }, "stopPaddingSeconds": { "value": 0.07, "_comment": "Source stop delay beyond the main note duration.", "min": 1e-3, "max": 2 }, "pauseReleaseSeconds": { "value": 0.012, "_comment": "Separate gain gate time constant when stopping transport.", "min": 1e-3, "max": 1 }, "pauseStopSeconds": { "value": 0.08, "_comment": "Source stop delay when transport pauses.", "min": 1e-3, "max": 2 } };
const settings = {
  transport,
  score,
  voices
};
const MUSIC = resolveConfig(settings, "music", CONFIG_CONTRACTS.music);
const MUSIC_TEMPO = MUSIC.transport.tempo;
const MUSIC_STEPS = 128;
const phrases = [
  { bass: 45, keys: [55, 59, 60, 64], melody: [71, 69, 64] },
  // Am9
  { bass: 41, keys: [57, 60, 64, 67], melody: [69, 67, 64] },
  // Fmaj9
  { bass: 48, keys: [55, 59, 62, 64], melody: [67, 64, 62] },
  // Cmaj9
  { bass: 43, keys: [55, 57, 62, 64], melody: [69, 67, 62] },
  // G6/9
  { bass: 50, keys: [53, 57, 60, 64], melody: [65, 64, 60] },
  // Dm9
  { bass: 41, keys: [55, 57, 60, 64], melody: [67, 64, 60] },
  // Fmaj9
  { bass: 48, keys: [55, 59, 62, 64], melody: [64, 62, 59] },
  // Cmaj9
  { bass: 43, keys: [55, 57, 60, 64], melody: [62, 64, 67] }
  // G13sus
];
class LoFiMusic {
  constructor(context, destination2, active) {
    this.context = context;
    this.destination = destination2;
    this.active = active;
    this.voices = /* @__PURE__ */ new Map();
    this.disposed = false;
  }
  scheduleStep(step, time, eighth) {
    if (this.disposed) return;
    const phrase = Math.floor(step / 16) % phrases.length, pos = step % 16;
    const { bass, keys: keys2, melody } = phrases[phrase];
    const at = time + (pos % 2 ? eighth * MUSIC.score.swing : 0);
    if (pos === 0 || pos === 8) {
      keys2.forEach(
        (note, i) => this._key(
          note,
          at + i * MUSIC.score.chordRollSeconds,
          eighth * MUSIC.score.chordDurationEighths,
          pos === 0 ? MUSIC.score.chordGain : MUSIC.score.answerChordGain
        )
      );
      this._tone(bass, at, eighth * MUSIC.score.bassDurationEighths, MUSIC.score.bassGain, "bass");
    }
    if (pos === 6 || pos === 14 && phrase % 2 === 0) {
      this._tone(
        bass + (pos === 6 ? 7 : 0),
        at,
        eighth * MUSIC.score.bassFillDurationEighths,
        MUSIC.score.bassFillGain,
        "bass"
      );
    }
    const motif = phrase === 0 || phrase === 4 ? [5, 11] : phrase % 2 ? [3, 10, 13] : [];
    const index = motif.indexOf(pos);
    if (index !== -1)
      this._tone(melody[index], at, eighth * MUSIC.score.melodyDurationEighths, MUSIC.score.melodyGain, "melody");
    if (pos === 0 || pos === 8 || pos === 7 && phrase % 2 === 1) {
      this._tone(
        40,
        at,
        MUSIC.score.kickDurationSeconds,
        pos === 7 ? MUSIC.score.pickupKickGain : MUSIC.score.kickGain,
        "kick"
      );
    }
    if (pos === 4 || pos === 12)
      this._tone(50, at + MUSIC.score.tapDelaySeconds, MUSIC.score.tapDurationSeconds, MUSIC.score.tapGain, "tap");
    if (pos === 11 && phrase % 2 === 1)
      this._tone(55, at, MUSIC.score.answerTapDurationSeconds, MUSIC.score.answerTapGain, "tap");
  }
  _key(midi, time, duration, volume) {
    this._tone(midi, time, duration, volume, "keys");
    this._tone(
      midi + 12,
      time,
      duration * MUSIC.score.keyPartialDurationScale,
      volume * MUSIC.score.keyPartialGainScale,
      "keys"
    );
  }
  _tone(midi, time, duration, volume, voice) {
    if (this.disposed || this.active.size >= MUSIC.voices.maxActive) return;
    const context = this.context, oscillator = context.createOscillator();
    const envelope = context.createGain(), release = context.createGain(), filter = context.createBiquadFilter();
    release.gain.value = 1;
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    const attack = voice === "bass" ? MUSIC.voices.bassAttackSeconds : voice === "kick" || voice === "tap" ? MUSIC.voices.percussionAttackSeconds : voice === "melody" ? MUSIC.voices.melodyAttackSeconds : MUSIC.voices.keysAttackSeconds;
    oscillator.type = voice === "melody" ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(frequency, time);
    if (voice === "kick" || voice === "tap")
      oscillator.frequency.exponentialRampToValueAtTime(voice === "kick" ? 48 : frequency * 0.82, time + 0.16);
    if (voice === "keys" || voice === "melody")
      oscillator.frequency.setTargetAtTime(
        frequency * (1 + Math.sin(time * 0.63 + midi) * 12e-4),
        time + attack,
        0.45
      );
    filter.type = "lowpass";
    filter.frequency.value = voice === "melody" ? MUSIC.voices.melodyLowpassHz : voice === "keys" ? MUSIC.voices.keysLowpassHz : MUSIC.voices.bassLowpassHz;
    filter.Q.value = 0.45;
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + attack);
    envelope.gain.exponentialRampToValueAtTime(1e-4, time + duration);
    envelope.gain.linearRampToValueAtTime(0, time + duration + MUSIC.voices.releaseSeconds);
    oscillator.connect(filter);
    filter.connect(envelope);
    envelope.connect(release);
    release.connect(this.destination);
    this.active.add(oscillator);
    this.voices.set(oscillator, { envelope, release, filter, time });
    oscillator.onended = () => this._release(oscillator);
    oscillator.start(time);
    oscillator.stop(time + duration + MUSIC.voices.stopPaddingSeconds);
  }
  _release(source2) {
    const nodes = this.voices.get(source2);
    if (!nodes) return;
    source2.disconnect();
    nodes.filter.disconnect();
    nodes.envelope.disconnect();
    nodes.release.disconnect();
    source2.onended = null;
    this.voices.delete(source2);
    this.active.delete(source2);
  }
  stop() {
    const now = this.context.currentTime;
    for (const [source2, { envelope, release, time }] of this.voices) {
      const gain = envelope.gain;
      if (time > now) {
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(0, now);
      }
      release.gain.setTargetAtTime(0, now, MUSIC.voices.pauseReleaseSeconds);
      try {
        source2.stop(now + MUSIC.voices.pauseStopSeconds);
      } catch {
      }
    }
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const source2 of [...this.voices.keys()]) {
      try {
        source2.stop();
      } catch {
      }
      this._release(source2);
    }
  }
}
const AUDIO = resolveConfig(settings$1, "audio", CONFIG_CONTRACTS.audio);
const callHash = (value) => {
  let x = value >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 2146121005);
  x ^= x >>> 15;
  return (x >>> 0) / 4294967296;
};
class FarmAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.music = null;
    this.effects = null;
    this.ambience = null;
    this.ambientSources = /* @__PURE__ */ new Set();
    this.effectSources = /* @__PURE__ */ new Set();
    this.effectsPaused = false;
    this.weatherSource = null;
    this.weatherKind = null;
    this.weatherVolume = -1;
    this.noiseBuffer = null;
    this.thunderSource = null;
    this.thunderEvent = null;
    this.weatherState = null;
    this.birdCountdown = AUDIO.birds.clearDelaySeconds + Math.random() * AUDIO.birds.clearJitterSeconds;
    this.muted = false;
    this.paused = false;
    this.gameplayPaused = false;
    this.timer = null;
    this.step = 0;
    this.nextNoteTime = 0;
    this.active = /* @__PURE__ */ new Set();
    this.disposed = false;
    this.activationGeneration = 0;
    this.unlockSource = null;
    this.tempo = MUSIC_TEMPO;
    this.musicGenerator = null;
    this.voiceBuffers = /* @__PURE__ */ new Map();
    this.recordedVoices = /* @__PURE__ */ new Map();
    this.voiceLoad = null;
    this.voiceGeneration = 0;
    this.livestockSchedules = /* @__PURE__ */ new Map();
    this.livestockSources = /* @__PURE__ */ new Set();
    this.livestockLevel = null;
  }
  async start({ gesture = false } = {}) {
    if (this.disposed) return false;
    if (this.context?.state === "running" && !this.paused && this.timer !== null) return true;
    const generation = ++this.activationGeneration;
    let unlock2;
    try {
      if (!this.context) {
        const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AudioContext) return false;
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.music = this.context.createGain();
        this.effects = this.context.createGain();
        this.ambience = this.context.createGain();
        this.master.gain.value = this.muted ? 0 : AUDIO.mix.masterGain;
        this.music.gain.value = AUDIO.mix.musicGain;
        this.effects.gain.value = AUDIO.mix.effectsGain;
        this.ambience.gain.value = AUDIO.mix.ambienceGain;
        this.music.connect(this.master);
        this.effects.connect(this.master);
        this.ambience.connect(this.master);
        this.master.connect(this.context.destination);
        this.musicGenerator = new LoFiMusic(this.context, this.music, this.active);
      }
      const context = this.context;
      if (gesture && context.state !== "running") {
        this._releaseUnlock();
        unlock2 = context.createBufferSource();
        this.unlockSource = unlock2;
        unlock2.buffer = context.createBuffer(1, 1, context.sampleRate);
        unlock2.connect(context.destination);
        unlock2.onended = () => {
          unlock2.disconnect();
          this.active.delete(unlock2);
          if (this.unlockSource === unlock2) this.unlockSource = null;
        };
        this.active.add(unlock2);
        unlock2.start();
      }
      await context.resume();
      if (this.disposed || generation !== this.activationGeneration || this.context !== context || context.state !== "running") {
        if (this.unlockSource === unlock2) this._releaseUnlock();
        return false;
      }
      this.paused = false;
      this.effectsPaused = false;
      this.music.gain.cancelScheduledValues(this.context.currentTime);
      this.music.gain.setTargetAtTime(AUDIO.mix.musicGain, this.context.currentTime, AUDIO.mix.smoothingSeconds);
      this._begin();
      this._loadVoices();
      return true;
    } catch {
      if (this.unlockSource === unlock2) this._releaseUnlock();
      return false;
    }
  }
  _releaseUnlock() {
    const source2 = this.unlockSource;
    if (!source2) return;
    try {
      source2.stop();
    } catch {
    }
    source2.onended = null;
    source2.disconnect();
    this.active.delete(source2);
    this.unlockSource = null;
  }
  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) this._stopAmbience();
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.muted ? 0 : AUDIO.mix.masterGain, now, AUDIO.mix.smoothingSeconds);
  }
  /** Pause scene sounds and clocks without interrupting the soundtrack. */
  setGameplayPaused(paused) {
    this.gameplayPaused = Boolean(paused);
    if (this.gameplayPaused) this._stopAmbience();
  }
  /** Full page/background suspension; menus use setGameplayPaused instead. */
  pause({ stopEffects = false } = {}) {
    this.activationGeneration++;
    this.paused = true;
    this._releaseUnlock();
    this._stopScheduler();
    this._stopAmbience();
    if (stopEffects) {
      this.effectsPaused = true;
      for (const source2 of this.effectSources) this._releaseSource(source2);
    }
    if (this.context && this.context.state !== "closed")
      this.music.gain.setTargetAtTime(1e-4, this.context.currentTime, AUDIO.mix.smoothingSeconds);
  }
  async resume() {
    return this.start();
  }
  _begin() {
    if (this.timer || this.paused || this.disposed) return;
    this.nextNoteTime = this.context.currentTime + AUDIO.scheduler.startLeadSeconds;
    this._schedule();
    this.timer = globalThis.setInterval(() => this._schedule(), AUDIO.scheduler.intervalMs);
  }
  _stopScheduler() {
    if (this.timer !== null) globalThis.clearInterval(this.timer);
    this.timer = null;
    this.musicGenerator?.stop();
  }
  _schedule() {
    if (!this.context || this.context.state !== "running" || this.paused || this.disposed) return;
    const eighth = 60 / this.tempo / 2;
    if (!Number.isFinite(eighth) || eighth <= 0) return;
    const now = this.context.currentTime;
    if (this.nextNoteTime < now) {
      const skipped = Math.ceil((now - this.nextNoteTime) / eighth);
      this.step = (this.step + skipped) % MUSIC_STEPS;
      this.nextNoteTime = Math.max(now, this.nextNoteTime + skipped * eighth);
    }
    for (let scheduled = 0; scheduled < AUDIO.scheduler.maxStepsPerTick && this.nextNoteTime < now + AUDIO.scheduler.lookAheadSeconds; scheduled++) {
      this._musicStep(this.step, this.nextNoteTime, eighth);
      this.step = (this.step + 1) % MUSIC_STEPS;
      this.nextNoteTime += eighth;
    }
  }
  _musicStep(step, time, eighth) {
    this.musicGenerator?.scheduleStep(step, time, eighth);
  }
  /** Driven by gameplay frames: never starts audio without a user gesture. */
  updateAmbience(dt, state = {}) {
    const raw = state.weather || "sun";
    const available = this.context && this.context.state === "running" && !this.paused && !this.gameplayPaused && !this.muted && !this.disposed;
    this._updateThunder(typeof raw === "object" ? raw : null, available);
    if (!available) return;
    const type = typeof raw === "string" ? raw : raw.type || "sun";
    const intensity = typeof raw === "object" && Number.isFinite(raw.intensity) ? Math.max(0, Math.min(1, raw.intensity)) : AUDIO.weather.defaultIntensity;
    const kind = ["rain", "light-rain", "heavy-rain", "storm"].includes(type) ? "rain" : type === "wind" ? "wind" : "sun";
    const tier = typeof raw === "object" ? raw.storm ? "storm" : raw.kind || type : type;
    const rainScale = tier === "storm" ? AUDIO.weather.stormRainScale : tier === "heavy-rain" ? AUDIO.weather.heavyRainScale : AUDIO.weather.lightRainScale;
    this._weather(kind, intensity, rainScale);
    this.birdCountdown -= Number.isFinite(dt) ? Math.max(0, Math.min(dt, AUDIO.birds.frameCapSeconds)) : 0;
    if (this.birdCountdown > 0) return;
    this.birdCountdown = kind === "rain" ? AUDIO.birds.rainDelaySeconds + Math.random() * AUDIO.birds.rainJitterSeconds : AUDIO.birds.clearDelaySeconds + Math.random() * AUDIO.birds.clearJitterSeconds;
    if (typeof raw === "object" && (raw.storm || raw.kind === "storm") || type === "storm" || kind === "rain" && intensity >= AUDIO.birds.rainSuppressionIntensity)
      return;
    this._chirp(kind === "rain" ? AUDIO.birds.rainGain : AUDIO.birds.clearGain);
  }
  _noise() {
    if (!this.noiseBuffer) {
      const context = this.context;
      this.noiseBuffer = context.createBuffer(
        1,
        context.sampleRate * AUDIO.voices.noiseBufferSeconds,
        context.sampleRate
      );
      const samples = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    return this.noiseBuffer;
  }
  resetLivestock(level2 = null) {
    for (const source2 of [...this.livestockSources]) this._releaseSource(source2);
    this.livestockSources.clear();
    this.livestockSchedules.clear();
    this.livestockLevel = level2;
  }
  /** One independent clock per animal, driven by simulation frames, not timers. */
  updateLivestock(dt, { animals = [], listener, level: level2 = null } = {}) {
    if (level2 !== this.livestockLevel) this.resetLivestock(level2);
    const available = this.context && this.context.state === "running" && !this.paused && !this.gameplayPaused && !this.muted && !this.disposed;
    const step = Number.isFinite(dt) ? Math.max(0, Math.min(AUDIO.livestock.frameCapSeconds, dt)) : 0;
    if (!step || this.paused || this.gameplayPaused || this.disposed) return;
    const present = new Set(animals);
    for (const animal of this.livestockSchedules.keys())
      if (!present.has(animal)) this.livestockSchedules.delete(animal);
    let emitted = 0;
    for (const animal of animals) {
      if (animal.type !== "sheep" && animal.type !== "cow") continue;
      const bolting = Boolean(animal.wander?.bolting);
      const herded = bolting || Boolean(animal.pushed) || animal.alert > AUDIO.livestock.alertThreshold;
      let schedule = this.livestockSchedules.get(animal);
      if (!schedule) {
        schedule = {
          remaining: (AUDIO.livestock.initialDelaySeconds + callHash((level2?.seed || 0) ^ Math.imul(animal.id + 1, 137)) * AUDIO.livestock.initialJitterSeconds) * (animal.type === "sheep" ? AUDIO.livestock.sheepIntervalScale : 1),
          sequence: 0,
          bolting: false
        };
        this.livestockSchedules.set(animal, schedule);
      }
      const immediate = bolting && !schedule.bolting;
      schedule.bolting = bolting;
      schedule.remaining -= step;
      if (!immediate && schedule.remaining > 0) continue;
      const roll2 = callHash((level2?.seed || 0) ^ Math.imul(animal.id + 1, 137) ^ Math.imul(++schedule.sequence, 7919));
      schedule.remaining = (herded ? AUDIO.livestock.herdedDelaySeconds + roll2 * AUDIO.livestock.herdedJitterSeconds : AUDIO.livestock.calmDelaySeconds + roll2 * AUDIO.livestock.calmJitterSeconds) * (animal.type === "sheep" ? AUDIO.livestock.sheepIntervalScale : 1);
      if (!available || !immediate && (emitted >= AUDIO.livestock.maxStartsPerFrame || this.livestockSources.size >= AUDIO.livestock.maxVoices))
        continue;
      const distance2 = listener ? Math.hypot(animal.x - listener.x, animal.z - listener.z) : 0;
      if (!Number.isFinite(distance2) || distance2 > AUDIO.livestock.maxDistance) continue;
      if (immediate && this.livestockSources.size >= AUDIO.livestock.maxVoices)
        this._releaseSource(this.livestockSources.values().next().value);
      const attenuation = 1 / (1 + (distance2 / AUDIO.livestock.attenuationDistance) ** 2);
      const identity = (level2?.seed || 0) ^ Math.imul(animal.id + 1, 73244475);
      const tone = callHash(identity ^ 29124), length = callHash(identity ^ 5875);
      const variation = callHash(identity ^ Math.imul(schedule.sequence, 668265261));
      const pitch = animal.type === "cow" ? AUDIO.livestock.cowPitchBase + tone * AUDIO.livestock.cowPitchSpread + (variation - 0.5) * AUDIO.livestock.cowPitchVariation : AUDIO.livestock.sheepPitchBase + tone * AUDIO.livestock.sheepPitchSpread + (variation - 0.5) * AUDIO.livestock.sheepPitchVariation;
      const durationScale = Math.max(
        AUDIO.livestock.durationMinScale,
        Math.min(
          AUDIO.livestock.durationMaxScale,
          AUDIO.livestock.durationBaseScale + length * AUDIO.livestock.durationSpread + (variation - 0.5) * AUDIO.livestock.durationVariation
        )
      );
      this._voice(
        animal.type,
        AUDIO.livestock.gain * (herded ? AUDIO.livestock.herdedGainScale : 1) * attenuation,
        0,
        pitch,
        true,
        durationScale
      );
      emitted++;
    }
  }
  _loadVoices() {
    if (this.voiceLoad || !this.context?.decodeAudioData || typeof document === "undefined" || !document.baseURI || typeof fetch !== "function")
      return this.voiceLoad;
    const context = this.context, generation = this.voiceGeneration;
    this.voiceLoad = Promise.allSettled(
      ["bark", "sheep", "cow"].map(async (kind) => {
        const response = await fetch(new URL(`audio/${kind}.mp3`, document.baseURI), {
          signal: AbortSignal.timeout(AUDIO.voices.loadTimeoutMs)
        });
        if (!response.ok) throw Error("Animal recording unavailable");
        const buffer = await context.decodeAudioData(await response.arrayBuffer());
        if (!this.disposed && this.context === context && this.voiceGeneration === generation)
          this.recordedVoices.set(kind, buffer);
      })
    );
    return this.voiceLoad;
  }
  _voiceBuffer(kind) {
    if (this.voiceBuffers.has(kind)) return this.voiceBuffers.get(kind);
    const rate = this.context.sampleRate;
    const duration = kind === "bark" ? AUDIO.voices.barkDurationSeconds : kind === "cow" ? AUDIO.voices.cowDurationSeconds : AUDIO.voices.sheepDurationSeconds;
    const buffer = this.context.createBuffer(1, Math.ceil(rate * duration), rate);
    const samples = buffer.getChannelData(0);
    let phase = 0, peak = 1e-3;
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate, fraction = t / duration;
      const base = kind === "bark" ? 155 - 55 * fraction : kind === "cow" ? 112 + 10 * Math.sin(fraction * Math.PI) : 205 + 14 * Math.sin(t * 2 * Math.PI * 8);
      phase += 2 * Math.PI * base / rate;
      let voiced = 0;
      const formants = kind === "bark" ? [650, 1250] : kind === "cow" ? [340 + 100 * Math.sin(fraction * Math.PI), 780] : [750, 1450];
      for (let harmonic = 1; harmonic <= 18; harmonic++) {
        const frequency = base * harmonic;
        const resonance = formants.reduce(
          (sum, center2) => sum + Math.exp(-(((frequency - center2) / (kind === "bark" ? 360 : 190)) ** 2)),
          0
        );
        voiced += Math.sin(phase * harmonic) * (0.1 + resonance) / harmonic;
      }
      const noise = (callHash(i * 131 + 17) * 2 - 1) * (kind === "bark" ? 0.32 * (1 - fraction) : 0.015);
      const envelope = Math.min(1, t / (kind === "bark" ? 9e-3 : 0.065)) * (1 - fraction) ** (kind === "bark" ? 1.8 : 0.7) * Math.min(1, (duration - t) / 0.05);
      const tremolo = kind === "sheep" ? 0.7 + 0.3 * Math.sin(t * 2 * Math.PI * 9) : 1;
      samples[i] = (voiced + noise) * envelope * tremolo;
      peak = Math.max(peak, Math.abs(samples[i]));
    }
    for (let i = 0; i < samples.length; i++) samples[i] = samples[i] / peak * 0.85;
    this.voiceBuffers.set(kind, buffer);
    return buffer;
  }
  _voice(kind, volume, offset = 0, pitch = 1, livestock2 = false, durationScale = 1) {
    const source2 = this.context.createBufferSource(), envelope = this.context.createGain();
    source2.buffer = this.recordedVoices.get(kind) || this._voiceBuffer(kind);
    if (source2.playbackRate) source2.playbackRate.value = pitch;
    envelope.gain.value = volume;
    source2.connect(envelope);
    envelope.connect(this.effects);
    this._trackSource(source2, [envelope]);
    if (livestock2) this.livestockSources.add(source2);
    const ended = source2.onended;
    source2.onended = () => {
      ended();
      this.livestockSources.delete(source2);
    };
    const now = this.context.currentTime + AUDIO.voices.startLeadSeconds + offset;
    const duration = (source2.buffer.duration || (kind === "bark" ? AUDIO.voices.barkDurationSeconds : kind === "cow" ? AUDIO.voices.cowDurationSeconds : AUDIO.voices.sheepDurationSeconds)) / pitch * durationScale;
    if (livestock2) {
      const fade = Math.min(AUDIO.voices.livestockFadeSeconds, duration * AUDIO.voices.livestockFadeFraction);
      envelope.gain.setValueAtTime(1e-4, now);
      envelope.gain.exponentialRampToValueAtTime(
        Math.max(1e-4, volume),
        now + Math.min(AUDIO.voices.livestockAttackSeconds, duration * AUDIO.voices.livestockAttackFraction)
      );
      envelope.gain.setValueAtTime(volume, now + duration - fade);
      envelope.gain.exponentialRampToValueAtTime(1e-4, now + duration);
    }
    source2.start(now);
    source2.stop(now + duration + AUDIO.voices.stopPaddingSeconds);
    return source2;
  }
  _updateThunder(weather2, available) {
    if (weather2 !== this.weatherState) {
      if (this.thunderSource) this._releaseSource(this.thunderSource);
      this.thunderSource = null;
      this.thunderEvent = null;
      this.weatherState = weather2;
      this._restoreMusicMix();
    }
    const id = weather2?.lightningId;
    if (!id || id === this.thunderEvent) return;
    this.thunderEvent = id;
    const age = weather2.lightningAge, delay = weather2.thunderDelay;
    if (!available || !Number.isFinite(age) || !Number.isFinite(delay) || age < 0 || delay < 0 || age > delay + AUDIO.thunder.eventToleranceSeconds)
      return;
    if (this.thunderSource) this._releaseSource(this.thunderSource);
    const context = this.context, source2 = context.createBufferSource();
    const filter = context.createBiquadFilter(), gain = context.createGain();
    const at = context.currentTime + Math.max(AUDIO.thunder.startLeadSeconds, delay - age);
    const duration = AUDIO.thunder.durationSeconds + Math.random() * AUDIO.thunder.durationJitterSeconds;
    source2.buffer = this._noise();
    source2.loop = true;
    filter.type = "lowpass";
    filter.Q.value = 0.35;
    filter.frequency.setValueAtTime(400, at);
    filter.frequency.exponentialRampToValueAtTime(85, at + duration * 0.65);
    gain.gain.setValueAtTime(1e-4, at);
    gain.gain.exponentialRampToValueAtTime(0.65, at + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.32, at + duration * 0.23);
    gain.gain.exponentialRampToValueAtTime(0.035, at + duration * 0.56);
    gain.gain.exponentialRampToValueAtTime(1e-4, at + duration * 0.76);
    source2.connect(filter);
    filter.connect(gain);
    gain.connect(this.effects);
    const reflections = [];
    for (const [fraction, level2] of [
      [0.035, 0.24],
      [0.073, 0.18],
      [0.119, 0.13],
      [0.167, 0.09],
      [0.22, 0.06]
    ]) {
      const delayNode = context.createDelay(1.2), wet = context.createGain();
      delayNode.delayTime.value = duration * fraction;
      wet.gain.value = level2;
      gain.connect(delayNode);
      delayNode.connect(wet);
      wet.connect(this.effects);
      reflections.push(delayNode, wet);
    }
    this.music.gain.cancelScheduledValues(context.currentTime);
    this.music.gain.setValueAtTime(AUDIO.mix.musicGain, context.currentTime);
    this.music.gain.setTargetAtTime(AUDIO.thunder.duckMusicGain, at, AUDIO.thunder.duckSeconds);
    this.music.gain.setTargetAtTime(
      AUDIO.mix.musicGain,
      at + duration * AUDIO.thunder.recoveryFraction,
      AUDIO.thunder.recoverySeconds
    );
    this._trackSource(source2, [filter, gain, ...reflections]);
    this.thunderSource = source2;
    const ended = source2.onended;
    source2.onended = () => {
      ended();
      if (this.thunderSource === source2) this.thunderSource = null;
    };
    source2.start(at);
    source2.stop(at + duration);
  }
  _chirp(volume) {
    const now = this.context.currentTime + 0.015;
    const base = 1600 + Math.random() * 1100;
    const notes = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < notes; i++) {
      const oscillator = this.context.createOscillator();
      const envelope = this.context.createGain();
      const time = now + i * (0.14 + Math.random() * 0.035);
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(base * (1 + i * 0.1), time);
      oscillator.frequency.exponentialRampToValueAtTime(base * (i % 2 ? 0.9 : 1.28), time + 0.07);
      oscillator.frequency.exponentialRampToValueAtTime(base * 0.95, time + 0.13);
      envelope.gain.setValueAtTime(1e-4, time);
      envelope.gain.exponentialRampToValueAtTime(volume, time + 0.025);
      envelope.gain.exponentialRampToValueAtTime(1e-4, time + 0.15);
      oscillator.connect(envelope);
      envelope.connect(this.ambience);
      this._trackSource(oscillator, [envelope]);
      oscillator.start(time);
      oscillator.stop(time + 0.17);
    }
  }
  _trackSource(source2, nodes, group = this.ambientSources) {
    this.active.add(source2);
    group.add(source2);
    source2.onended = () => {
      source2.disconnect();
      for (const node of nodes) node.disconnect();
      this.active.delete(source2);
      group.delete(source2);
    };
  }
  _weather(kind, intensity, rainScale = 1) {
    if (this.weatherKind !== kind) {
      this._stopWeather();
      this.weatherKind = kind;
      if (kind !== "sun") {
        const context = this.context;
        this._noise();
        const source2 = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const gain = context.createGain();
        source2.buffer = this.noiseBuffer;
        source2.loop = true;
        filter.type = "lowpass";
        filter.frequency.value = kind === "rain" ? AUDIO.weather.rainLowpassHz : AUDIO.weather.windLowpassHz;
        filter.Q.value = 0.3;
        gain.gain.value = 1e-4;
        source2.connect(filter);
        filter.connect(gain);
        gain.connect(this.ambience);
        this._trackSource(source2, [filter, gain]);
        this.weatherSource = { source: source2, gain, filter };
        source2.start();
      }
    }
    if (this.weatherSource) {
      const volume = (kind === "rain" ? AUDIO.weather.rainGain * rainScale : AUDIO.weather.windGain) * intensity;
      if (Math.abs(volume - this.weatherVolume) > AUDIO.weather.gainChangeThreshold) {
        this.weatherSource.gain.gain.setTargetAtTime(volume, this.context.currentTime, AUDIO.weather.smoothingSeconds);
        this.weatherVolume = volume;
      }
    }
  }
  _stopWeather() {
    if (this.weatherSource) this._releaseSource(this.weatherSource.source);
    this.weatherSource = null;
    this.weatherKind = null;
    this.weatherVolume = -1;
  }
  _releaseSource(source2) {
    try {
      source2.stop();
    } catch {
    }
    source2.onended?.();
    source2.onended = null;
  }
  _restoreMusicMix() {
    if (!this.context || !this.music || this.context.state === "closed") return;
    const now = this.context.currentTime;
    this.music.gain.cancelScheduledValues(now);
    this.music.gain.setTargetAtTime(this.paused ? 1e-4 : AUDIO.mix.musicGain, now, AUDIO.mix.smoothingSeconds);
  }
  _stopAmbience() {
    this._restoreMusicMix();
    this._stopWeather();
    this.thunderSource = null;
    for (const source2 of [...this.ambientSources]) this._releaseSource(source2);
    this.birdCountdown = AUDIO.birds.clearDelaySeconds + Math.random() * AUDIO.birds.clearJitterSeconds;
    this.livestockSources.clear();
  }
  _note(midi, time, duration, volume, voice = "marimba", destination2 = this.effects) {
    if (!this.context || !destination2 || this.disposed || this.active.size >= AUDIO.effects.maxVoices) return;
    const context = this.context;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    oscillator.type = voice === "pluck" ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(frequency, time);
    envelope.gain.setValueAtTime(1e-4, time);
    envelope.gain.exponentialRampToValueAtTime(Math.max(1e-3, volume), time + (voice === "flute" ? 0.035 : 9e-3));
    envelope.gain.exponentialRampToValueAtTime(1e-4, time + duration);
    oscillator.connect(envelope);
    envelope.connect(destination2);
    this._trackSource(oscillator, [envelope], this.effectSources);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.03);
    if (voice === "marimba") {
      this._note(midi + 19, time, duration * 0.35, volume * 0.12, "partial", destination2);
    }
  }
  play(name, actor = "buddy") {
    if (!this.context || this.context.state !== "running" || this.effectsPaused || this.muted || this.disposed) return;
    const now = this.context.currentTime + 0.01;
    if (name === "bark") {
      this._voice("bark", AUDIO.effects.barkGain, 0, actor === "pip" ? AUDIO.effects.pipPitch : 1);
      return;
    }
    const phrases2 = {
      saved: [79, 84],
      animal: [79, 84],
      rescue: [79, 84],
      purchase: [72, 76, 79, 84],
      unlock: [72, 76, 79, 84],
      completed: [72, 76, 79, 84, 79, 84],
      complete: [72, 76, 79, 84, 79, 84],
      win: [72, 76, 79, 84, 79, 84],
      click: [79]
    };
    const phrase = phrases2[name];
    if (!phrase) return;
    phrase.forEach(
      (note, i) => this._note(
        note,
        now + i * AUDIO.effects.phraseSpacingSeconds,
        AUDIO.effects.noteDurationSeconds,
        AUDIO.effects.noteGain,
        "marimba"
      )
    );
  }
  dispose() {
    if (this.disposed) return;
    this.activationGeneration++;
    this.disposed = true;
    this._releaseUnlock();
    this._stopScheduler();
    this.musicGenerator?.dispose();
    this.musicGenerator = null;
    this._stopAmbience();
    for (const source2 of this.effectSources) this._releaseSource(source2);
    for (const source2 of this.active) {
      try {
        source2.stop();
      } catch {
      }
      source2.disconnect();
    }
    this.active.clear();
    if (this.context && this.context.state !== "closed") this.context.close().catch(() => {
    });
    this.context = null;
    this.master = this.music = this.effects = this.ambience = null;
    this.noiseBuffer = null;
    this.voiceGeneration++;
    this.recordedVoices.clear();
    this.voiceLoad = null;
    this.voiceBuffers.clear();
    this.livestockSchedules.clear();
    this.livestockLevel = null;
  }
}
const CONTROLS = resolveConfig(settings$9, "controls", CONFIG_CONTRACTS.controls);
const PRESENTATION = resolveConfig(presentationSettings, "presentation", CONFIG_CONTRACTS.presentation);
const $ = (id) => document.getElementById(id);
let renderer, level, dog, profile = loadProfile(), mode = "intro", previousMode = "playing", last = performance.now(), elapsed = 0, barkState = createBarkState(), lastTouchBark = -Infinity, tipStep = 0, tipDismissed = false, tipChangedAt = 0, tipManual = false, toastTimer, modalFocus = null;
let disposeModalContent;
const audio = new FarmAudio(), input = { x: 0, z: 0 }, keys = /* @__PURE__ */ new Set();
const portraitViewport = window.matchMedia("(orientation: portrait)");
let pageFocused = true, pageWasHidden = document.hidden;
audio.setMuted(!profile.music);
audio.setGameplayPaused(true);
function activateMusic(gesture = false) {
  return profile.music && !portraitViewport.matches && !document.hidden && pageFocused ? audio.start({ gesture }) : Promise.resolve(false);
}
function activateFromGesture(event) {
  if (portraitViewport.matches || document.hidden) return;
  pageFocused = true;
  if (!event.target?.closest?.("#sound, #menu-sound")) void activateMusic(true);
}
const visible = (id, show) => $(id).classList.toggle("hidden", !show);
let qaSession = false, campaignProfile = null;
const persist = () => {
  if (qaSession) return;
  if (!saveProfile(profile)) toast("Progress is kept for this session; browser storage is unavailable.");
};
function toast(message) {
  $("toast").textContent = message;
  visible("toast", true);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => visible("toast", false), CONTROLS.feedback.toastMs);
}
const boneUnit = (amount) => amount === 1 ? "bone" : "bones";
function updateWallet() {
  $("play").textContent = continuation(profile).label;
  $("points").textContent = profile.points;
  $("currency-label").textContent = ` ${boneUnit(profile.points)}`;
  $("wallet").setAttribute("aria-label", `Open dog kennel · ${profile.points} ${boneUnit(profile.points)}`);
  $("sound").textContent = profile.music ? "♫" : "♪";
  $("sound").setAttribute("aria-label", profile.music ? "Mute sound" : "Enable sound");
  $("sound").style.opacity = profile.music ? "1" : ".55";
  if ($("menu-sound")) {
    $("menu-sound").textContent = `Sound: ${profile.music ? "On" : "Off"}`;
    $("menu-sound").setAttribute("aria-pressed", String(profile.music));
  }
}
async function toggleSound() {
  profile.music = !profile.music;
  audio.setMuted(!profile.music);
  persist();
  updateWallet();
  if (profile.music) await activateMusic(true);
}
let barkWasCooling = false, barkReadyUntil = 0;
function updateBark() {
  const cooldown = barkState.remaining > 0;
  if (barkWasCooling && !cooldown && mode === "playing" && !document.hidden && pageFocused) {
    barkReadyUntil = elapsed + 0.8;
    if ($("bark-ready")) $("bark-ready").textContent = "Woof ready";
  }
  barkWasCooling = cooldown;
  $("bark").classList.toggle(
    "ready-accent",
    !cooldown && elapsed < barkReadyUntil && mode === "playing" && !document.hidden && pageFocused
  );
  if (cooldown && $("bark-ready")) $("bark-ready").textContent = "";
  $("bark").classList.toggle("cooldown", cooldown);
  $("bark").disabled = cooldown;
  $("bark").style.setProperty(
    "--bark-progress",
    String(Math.max(0, Math.min(1, 1 - barkState.remaining / BARK_COOLDOWN)))
  );
  $("bark").setAttribute(
    "aria-label",
    cooldown ? "Woof recharging" : `Woof · ${barkState.charges} ${barkState.charges === 1 ? "bark" : "barks"} ready`
  );
  $("bark").dataset.charges = String(barkState.charges);
}
function updateCountdown(started = false, remaining = 0) {
  visible("countdown", started);
  $("countdown").textContent = started ? `${Math.ceil(remaining)}s` : "";
  $("countdown").setAttribute(
    "aria-label",
    started ? `${Math.ceil(remaining)} seconds remaining to deliver the flock` : "Delivery countdown has not started"
  );
  $("countdown").classList.toggle("running", started);
  $("countdown").classList.toggle("urgent", started && remaining <= CONTROLS.feedback.urgentCountdownSeconds);
}
function resetInput() {
  input.x = input.z = 0;
  const capture = pointer;
  pointer = null;
  if (capture !== null) releaseMovementCapture(capture);
  pointerSurface = null;
  keys.clear();
  lastTap = -Infinity;
  lastTapPosition = null;
  $("stick").style.transform = "translate(0,0)";
  $("joystick").style.left = "";
  $("joystick").style.top = "";
  barkReadyUntil = 0;
  $("bark").classList.toggle("ready-accent", false);
  if ($("bark-ready")) $("bark-ready").textContent = "";
}
function updateLevelIntroduction() {
  const progress = Math.max(0, Math.min(1, elapsed / PRESENTATION.introduction.durationSeconds));
  const opacity = Math.max(
    0,
    Math.min(
      1,
      elapsed / PRESENTATION.introduction.fadeInSeconds,
      (PRESENTATION.introduction.durationSeconds - elapsed) / PRESENTATION.introduction.fadeOutSeconds
    )
  );
  $("level-introduction").style.opacity = String(opacity);
  $("level-introduction").style.setProperty(
    "--level-scale",
    String(PRESENTATION.introduction.initialScale + PRESENTATION.introduction.scaleGrowth * (1 - (1 - progress) ** 2))
  );
  visible("level-introduction", mode === "playing" && elapsed < PRESENTATION.introduction.durationSeconds);
}
async function begin(index = profile.highestLevel, { draft, isCurrent = () => true, afterStart } = {}) {
  index = Math.max(0, Math.min(99, Math.floor(Number(index) || 0)));
  const nextLevel = createLevel(index);
  const nextDog = {
    ...nextLevel.dog,
    heading: nextLevel.dog.heading ?? Math.atan2(nextLevel.spawn.x - nextLevel.dog.x, nextLevel.spawn.z - nextLevel.dog.z)
  };
  prepareMeadowLineup(nextLevel, nextDog, draft ?? profile);
  const pending = loadDogModels([nextDog, ...nextLevel.helpers]);
  if (pending) await pending;
  if (!isCurrent()) return;
  if (draft) saveKennel(draft);
  closeModal(false);
  level = nextLevel;
  dog = nextDog;
  elapsed = 0;
  tipStep = 0;
  tipDismissed = false;
  barkState = createBarkState(dog.trainingEffects.barkCharges);
  barkWasCooling = false;
  lastTouchBark = -Infinity;
  audio.resetLivestock?.(level);
  resetInput();
  renderer.setLevel(level);
  mode = "playing";
  document.body.classList.toggle("in-game", true);
  updateBark(performance.now());
  for (const id of ["intro", "scene-tag"]) visible(id, false);
  for (const id of ["mission", "controls", "map-box"]) visible(id, true);
  $("level-number").textContent = `Level ${index + 1}`;
  updateLevelIntroduction();
  $("mission").setAttribute("aria-label", `Level ${index + 1} · Livestock delivery status`);
  $("total").textContent = level.animals.length;
  $("saved").textContent = 0;
  updateCountdown();
  tipManual = false;
  visible("toggle-tip", false);
  $("toggle-tip").setAttribute("aria-expanded", "false");
  visible("tip", true);
  setTip(tipsFor(index)[0]);
  audio.setGameplayPaused(false);
  audio.setMuted(!profile.music);
  afterStart?.();
  await activateMusic();
  updateWallet();
}
const TIP_CYCLE = CONTROLS.tips.cycleSeconds;
function tipsFor(index) {
  return index === 0 ? [`Drag to move ${dog.name || "your dog"}.`, "Move behind the flock to guide it.", "Double-tap to woof."] : [level.routes.length > 1 ? "Choose a trail on the map." : "Gather stragglers before crossing."];
}
function hideTip() {
  tipDismissed = true;
  tipManual = false;
  visible("tip", false);
  visible("toggle-tip", true);
  $("toggle-tip").setAttribute("aria-expanded", "false");
  $("toggle-tip").setAttribute("aria-label", "Show tips");
}
function setTip(text) {
  tipChangedAt = elapsed;
  $("tip-text").textContent = text;
  $("tip").querySelector(".tip-number").textContent = `0${tipStep + 1}`;
}
function bark() {
  if (portraitViewport.matches || mode !== "playing" || !triggerBark(barkState, dog.trainingEffects.barkCharges))
    return;
  updateBark();
  audio.play("bark", dog.model);
  renderer.bark();
  if (navigator.vibrate) navigator.vibrate(CONTROLS.feedback.barkVibrationMs);
}
function openModal(html, newMode = "paused") {
  clearModalContent();
  previousMode = mode === "playing" ? "playing" : mode === "complete" ? "complete" : "intro";
  mode = newMode;
  updateLevelIntroduction();
  resetInput();
  audio.setGameplayPaused(true);
  if ($("modal").classList.contains("hidden")) modalFocus = document.activeElement;
  $("modal-card").innerHTML = html;
  visible("modal", true);
  visible("controls", false);
  setTimeout(() => {
    const card = $("modal-card");
    if (!$("modal").classList.contains("hidden") && !card.contains(document.activeElement)) {
      card.querySelector("button")?.focus();
    }
  }, CONTROLS.feedback.modalFocusDelayMs);
}
function clearModalContent() {
  disposeModalContent?.();
  disposeModalContent = void 0;
}
function closeModal(resume = true) {
  clearModalContent();
  visible("modal", false);
  if (resume) {
    mode = previousMode;
    visible("controls", mode === "playing");
    audio.setGameplayPaused(mode !== "playing");
    void activateMusic();
    modalFocus?.focus();
  }
  updateLevelIntroduction();
  resetInput();
}
function kennelProfile(index) {
  if (qaSession)
    return { ...profile, highestLevel: index, completedLevels: [] };
  return profile;
}
function saveKennel(changed) {
  profile.kennel = changed.kennel;
  profile.points = changed.points;
  persist();
  updateWallet();
}
function chooseParty(index, onCancel) {
  openModal(
    `<button class="close-modal" id="close" aria-label="Cancel party selection">×</button><div class="eyebrow">MEADOW ${index + 1}</div><h2>Choose your team</h2><div id="party-content"></div>`,
    "party"
  );
  $("close").onclick = onCancel;
  const content = $("party-content");
  disposeModalContent = mountMeadowParty(content, {
    profile: kennelProfile(index),
    onCancel,
    onConfirm: (draft) => begin(index, {
      draft,
      isCurrent: () => mode === "party" && $("party-content") === content && !$("modal").classList.contains("hidden"),
      afterStart: () => $("world").focus()
    })
  });
}
function startFromLanding() {
  chooseParty(continuation(profile).index, () => {
    previousMode = "intro";
    closeModal();
    $("play").focus();
  });
}
let meadowBrowsePage;
function chooseMeadow() {
  const returnMode = mode === "paused" ? previousMode : mode;
  if (meadowBrowsePage === void 0) meadowBrowsePage = Math.floor(continuation(profile).index / 20);
  const draw = (focusId) => {
    openModal(
      `<button class="close-modal" id="close" aria-label="Close meadow selector">×</button><div class="eyebrow">YOUR MEADOWS</div><h2>Choose a meadow.</h2><p>Replay a completed meadow, or explore your current one.</p>${meadowSelectorHTML(profile, meadowBrowsePage)}<button class="secondary" id="meadows-back">Back</button>`,
      "meadows"
    );
    previousMode = returnMode;
    const back = () => {
      closeModal();
    };
    $("close").onclick = back;
    $("meadows-back").onclick = back;
    const change = (delta, id) => {
      meadowBrowsePage += delta;
      draw(id);
    };
    $("meadows-prev").onclick = () => change(-1, "meadows-prev");
    $("meadows-next").onclick = () => change(1, "meadows-next");
    $("modal-card").querySelectorAll("[data-level]:not([disabled])").forEach((button) => {
      button.onclick = () => chooseParty(Number(button.dataset.level), () => {
        draw();
        $("modal-card").querySelector(`[data-level="${button.dataset.level}"]`)?.focus();
      });
    });
    if (focusId)
      setTimeout(() => {
        const candidate = $(focusId);
        if (!candidate) return;
        (candidate.disabled ? $("meadows-back") : candidate).focus();
      }, CONTROLS.feedback.modalFocusDelayMs);
  };
  draw();
}
function menu() {
  if (mode === "reset-confirm") {
    $("cancel-reset").onclick();
    return;
  }
  if (mode === "party" || mode === "kennel") {
    $("close").onclick();
    return;
  }
  if (mode === "meadows") {
    $("meadows-back").onclick();
    return;
  }
  if (mode === "paused") {
    closeModal();
    return;
  }
  if (mode === "complete") return;
  openModal(
    `<button class="close-modal" id="close" aria-label="Close menu">×</button><div class="eyebrow">A BREATHER IN THE MEADOW</div><h2>${mode === "intro" ? "Hello, shepherd." : "Paws for a moment."}</h2><p>Move behind the flock to push it forward. Circle around stragglers. A woof gives a gentle burst of encouragement.</p><button class="primary" id="resume">${mode === "intro" ? "Back to the meadow" : "Keep herding"} <span>→</span></button><button class="secondary" id="kennel-menu">Visit the kennel · ${profile.points} ${boneUnit(profile.points)}</button><button class="secondary" id="choose-meadow-menu">Choose meadow</button>${mode === "playing" ? '<button class="secondary" id="restart">Restart this meadow</button><button class="secondary" id="quit">Quit to landing page</button>' : ""}<button class="secondary" id="menu-sound" aria-pressed="${profile.music}">Sound: ${profile.music ? "On" : "Off"}</button><button class="secondary danger" id="restart-game-menu">Restart whole game</button>`
  );
  $("close").onclick = () => closeModal();
  $("resume").onclick = () => closeModal();
  $("menu-sound").onclick = toggleSound;
  $("kennel-menu").onclick = kennel;
  $("restart-game-menu").onclick = confirmRestart;
  $("choose-meadow-menu").onclick = chooseMeadow;
  if ($("restart"))
    $("restart").onclick = () => chooseParty(level.index, () => {
      mode = "playing";
      menu();
      $("restart").focus();
    });
  if ($("quit")) $("quit").onclick = quitToLanding;
}
function setupShowcase() {
  ({ level, dog } = createShowcase());
  renderer.setLevel(level);
}
function quitToLanding() {
  if (qaSession && campaignProfile) {
    profile = campaignProfile;
    campaignProfile = null;
    qaSession = false;
  }
  showLanding();
}
function showLanding() {
  closeModal(false);
  mode = previousMode = "intro";
  resetInput();
  barkState = createBarkState();
  lastTouchBark = -Infinity;
  audio.resetLivestock?.(null);
  elapsed = 0;
  tipStep = 0;
  tipDismissed = false;
  tipManual = false;
  lastReward = 0;
  audio.setGameplayPaused(true);
  setupShowcase();
  document.body.classList.toggle("in-game", false);
  for (const id of ["mission", "controls", "map-box", "tip", "toggle-tip", "countdown", "level-introduction"])
    visible(id, false);
  for (const id of ["intro", "scene-tag"]) visible(id, true);
  updateWallet();
  audio.setMuted(!profile.music);
  void activateMusic();
  $("play").focus();
}
function confirmRestart() {
  const returnMode = mode, returnPrevious = previousMode;
  const cancel = () => {
    mode = returnMode;
    previousMode = returnPrevious;
    if (returnMode === "paused") {
      mode = returnPrevious;
      menu();
      $("restart-game-menu").focus();
    } else {
      closeModal(false);
      modalFocus?.focus();
    }
  };
  openModal(
    `<button class="close-modal" id="close" aria-label="Cancel restart">×</button><div class="eyebrow">A FRESH START</div><h2>Restart the whole game?</h2><p>This clears your meadow progress, bones, adopted dogs, partner positions and training. You’ll start again at level 1. This cannot be undone.</p><button class="secondary" id="cancel-reset">Keep my progress</button><button class="primary" id="confirm-reset">Restart Game <span>↻</span></button>`,
    "reset-confirm"
  );
  $("close").onclick = cancel;
  $("cancel-reset").onclick = cancel;
  $("confirm-reset").onclick = () => {
    profile = { ...defaultProfile(), music: profile.music };
    meadowBrowsePage = void 0;
    persist();
    showLanding();
    startFromLanding();
  };
}
function kennel() {
  const origin2 = mode;
  const meadowMode = previousMode;
  openModal(
    '<button class="close-modal" id="close" aria-label="Close kennel">×</button><h2>Dog kennel</h2><div id="kennel-content"></div><button class="secondary" id="kennel-back">Back</button>',
    "kennel"
  );
  const back = () => {
    if (origin2 === "complete") {
      complete(false);
      $("reward-kennel").focus();
      return;
    }
    if (origin2 === "paused") {
      mode = meadowMode;
      menu();
      $("kennel-menu").focus();
    } else {
      previousMode = origin2;
      closeModal();
      $("wallet").focus();
    }
  };
  $("close").onclick = back;
  $("kennel-back").onclick = back;
  disposeModalContent = mountKennel($("kennel-content"), {
    profile: kennelProfile(level.index),
    onChange: saveKennel
  });
}
let lastReward = 0;
function complete(award = true) {
  if (award) {
    lastReward = applyLevelReward(profile, level);
    persist();
    updateWallet();
    audio.play("completed");
    renderer.celebrate(level.target.x, level.target.z);
  }
  mode = "complete";
  const saved2 = level.result?.saved ?? level.animals.filter((a) => a.saved).length, total = level.animals.length, score2 = level.result?.score ?? 0;
  openModal(
    `<div class="complete-seal">✦</div><div class="eyebrow">${saved2 === total ? "A GOOD DAY’S HERDING" : "DELIVERY TIME IS UP"}</div><h2>${saved2 === total ? "Everyone’s home." : saved2 > 0 ? "A flock brought home." : "Try this meadow again."}</h2><p>${saved2} / ${total} animals delivered.<br>Score ${score2} / ${level.reward} · Best ${profile.bestScores[level.index] || 0} / ${level.reward}<br>${Math.floor(elapsed / 60)}m ${Math.floor(elapsed % 60)}s in the countryside.</p><div class="reward">+${lastReward} <span class="currency-bone" aria-hidden="true"></span></div><p>${lastReward ? "Bones earned from your improved delivery score." : "No extra bones this time. Bring more animals home to improve your best score."}${saved2 > 0 && saved2 < total ? " The next meadow is open." : ""}</p><button class="primary" id="next">${saved2 === 0 ? "Try again" : level.index >= 99 ? "Return to the first meadow" : "Next meadow"} <span>➜</span></button><button class="secondary" id="reward-kennel">Visit the kennel</button><button class="secondary" id="replay">Roam this meadow again</button>`,
    "complete"
  );
  const selectParty = (index, trigger) => chooseParty(index, () => {
    complete(false);
    $(trigger).focus();
  });
  $("next").onclick = () => selectParty(saved2 === 0 ? level.index : level.index >= 99 ? 0 : level.index + 1, "next");
  $("reward-kennel").onclick = kennel;
  $("replay").onclick = () => selectParty(level.index, "replay");
}
function releaseMovementCapture(id) {
  try {
    pointerSurface?.releasePointerCapture?.(id);
  } catch {
  }
}
let pointerSurface = null;
let pointer = null, origin = { x: 0, y: 0 }, lastTap = -Infinity, lastTapPosition = null, moved = false;
function pointerStart(e) {
  activateFromGesture(e);
  if (portraitViewport.matches || mode !== "playing" || pointer !== null || e.isPrimary === false || e.button !== void 0 && e.button !== 0 || e.target.closest("button,header,.map-box,.tip"))
    return;
  if (e.target !== $("world") && !e.target.closest("#joystick")) return;
  e.preventDefault();
  pointer = e.pointerId;
  origin = { x: e.clientX, y: e.clientY };
  moved = false;
  pointerSurface = e.target;
  $("joystick").style.left = `${e.clientX}px`;
  $("joystick").style.top = `${e.clientY}px`;
  e.target.setPointerCapture?.(pointer);
}
function pointerMove(e) {
  if (portraitViewport.matches || e.pointerId !== pointer) return;
  const dx = e.clientX - origin.x;
  const dy = e.clientY - origin.y;
  const distance2 = Math.hypot(dx, dy);
  const { joystickRangePixels: radius, joystickFullSpeedFraction, joystickSpeedExponent } = CONTROLS.pointer;
  moved ||= distance2 > CONTROLS.pointer.tapMovementPixels;
  const travel = Math.min(1, distance2 / (radius * joystickFullSpeedFraction));
  const speed = travel ** joystickSpeedExponent;
  const directionX = distance2 > 0 ? dx / distance2 : 0;
  const directionZ = distance2 > 0 ? dy / distance2 : 0;
  input.x = directionX * speed;
  input.z = directionZ * speed;
  const thumbDistance = Math.min(radius, distance2);
  $("stick").style.transform = `translate(${directionX * thumbDistance}px,${directionZ * thumbDistance}px)`;
}
function pointerEnd(e) {
  if (e.type === "pointerup") activateFromGesture(e);
  if (portraitViewport.matches || e.pointerId !== pointer) return;
  e.preventDefault();
  if (e.type === "pointerup" && !moved) {
    const now = performance.now(), near = lastTapPosition && Math.hypot(e.clientX - lastTapPosition.x, e.clientY - lastTapPosition.y) < CONTROLS.pointer.doubleTapDistancePixels;
    if (near && now - lastTap < CONTROLS.pointer.doubleTapMs) {
      bark();
      lastTap = -Infinity;
      lastTapPosition = null;
    } else {
      lastTap = now;
      lastTapPosition = { x: e.clientX, y: e.clientY };
    }
  } else {
    lastTap = -Infinity;
    lastTapPosition = null;
  }
  const capture = pointer;
  pointer = null;
  releaseMovementCapture(capture);
  pointerSurface = null;
  input.x = input.z = 0;
  $("stick").style.transform = "translate(0,0)";
  $("joystick").style.left = "";
  $("joystick").style.top = "";
}
document.addEventListener("pointerdown", pointerStart, { passive: false });
document.addEventListener("pointermove", pointerMove, { passive: false });
document.addEventListener("pointerup", pointerEnd, { passive: false });
document.addEventListener("pointercancel", pointerEnd, { passive: false });
document.addEventListener("lostpointercapture", pointerEnd, { passive: false });
const gameSurface = (target2) => target2 === $("world") || Boolean(target2.closest("#controls"));
document.addEventListener(
  "touchstart",
  (e) => {
    if (!portraitViewport.matches && mode === "playing" && gameSurface(e.target)) e.preventDefault();
  },
  { passive: false }
);
document.addEventListener(
  "touchend",
  (e) => {
    activateFromGesture(e);
    if (!portraitViewport.matches && mode === "playing" && gameSurface(e.target)) {
      e.preventDefault();
      if (e.target.closest("#bark")) {
        lastTouchBark = performance.now();
        bark();
      }
    }
  },
  { passive: false }
);
document.addEventListener(
  "gesturestart",
  (e) => {
    if (!portraitViewport.matches && mode === "playing") e.preventDefault();
  },
  { passive: false }
);
document.addEventListener(
  "gesturechange",
  (e) => {
    if (!portraitViewport.matches && mode === "playing") e.preventDefault();
  },
  { passive: false }
);
document.addEventListener(
  "dblclick",
  (e) => {
    if (!portraitViewport.matches && mode === "playing" && gameSurface(e.target)) e.preventDefault();
  },
  { passive: false }
);
document.addEventListener("keydown", (e) => {
  if (portraitViewport.matches) return;
  activateFromGesture(e);
  if (mode === "playing" && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "w", "a", "s", "d", "W", "A", "S", "D"].includes(e.key) && !e.target.closest('input,textarea,[contenteditable="true"]') && !(e.key === " " && e.target.closest("button"))) {
    e.preventDefault();
    if (!e.repeat) {
      keys.add(e.key.toLowerCase());
      if (e.key === " ") bark();
    }
  }
  if (e.key === "Escape") {
    e.preventDefault();
    menu();
  }
  if (e.key === "Tab" && !$("modal").classList.contains("hidden")) {
    const focusable = [
      ...$("modal-card").querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled])")
    ];
    const first = focusable[0], last2 = focusable.at(-1);
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last2.focus();
    } else if (!e.shiftKey && document.activeElement === last2) {
      e.preventDefault();
      first.focus();
    }
  }
});
document.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
document.addEventListener("click", activateFromGesture, { capture: true });
window.addEventListener("blur", () => {
  pageFocused = false;
  resetInput();
  pointer = null;
  if (mode === "playing") menu();
  audio.pause();
});
window.addEventListener("focus", () => {
  pageFocused = true;
  void activateMusic();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    resetInput();
    pageWasHidden = true;
    if (mode === "playing") menu();
    audio.pause();
  } else {
    if (pageWasHidden) pageFocused = true;
    pageWasHidden = false;
    void activateMusic();
  }
});
window.addEventListener("pagehide", () => {
  pageWasHidden = true;
  pageFocused = false;
  resetInput();
  pointer = null;
  if (mode === "playing") menu();
  audio.pause();
});
window.addEventListener("pageshow", () => {
  if (!document.hidden) {
    pageFocused = true;
    pageWasHidden = false;
    void activateMusic();
  }
});
portraitViewport.addEventListener("change", ({ matches }) => {
  resetInput();
  last = performance.now();
  if (matches) audio.pause({ stopEffects: true });
  else void activateMusic();
});
window.addEventListener("resize", () => {
  resetInput();
  renderer?.resize();
});
$("play").onclick = startFromLanding;
$("choose-meadow").onclick = chooseMeadow;
$("bark").onclick = () => {
  if (performance.now() - lastTouchBark > CONTROLS.pointer.compatibilityClickMs) bark();
};
$("pause").onclick = menu;
$("home").onclick = (e) => {
  e.preventDefault();
  menu();
};
$("wallet").onclick = kennel;
$("sound").onclick = toggleSound;
$("dismiss-tip").onclick = hideTip;
$("toggle-tip").onclick = () => {
  if (mode !== "playing") return;
  if (!$("tip").classList.contains("hidden")) {
    hideTip();
    return;
  }
  tipDismissed = false;
  tipManual = true;
  tipStep = 0;
  tipChangedAt = elapsed;
  setTip(tipsFor(level.index)[0]);
  visible("tip", true);
  $("toggle-tip").setAttribute("aria-expanded", "true");
  $("toggle-tip").setAttribute("aria-label", "Hide tips");
};
let mapTick = 0, qaFrame;
function frame(now) {
  let frameStart, simEnd;
  frameStart = performance.now();
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1e3, CONTROLS.frame.maxDeltaSeconds);
  last = now;
  if (portraitViewport.matches || !renderer || !level) return;
  if (mode === "playing") {
    elapsed += dt;
    stepBark(barkState, dt, dog.trainingEffects.barkCharges);
    const ix = keys.has("arrowright") || keys.has("d") ? 1 : keys.has("arrowleft") || keys.has("a") ? -1 : input.x;
    const iz = keys.has("arrowdown") || keys.has("s") ? 1 : keys.has("arrowup") || keys.has("w") ? -1 : input.z;
    const result = stepSimulation(
      level,
      dog,
      {
        x: ix,
        z: iz,
        bark: barkState.burstRemaining > 0,
        allowIdleWander: pointer === null && !document.hidden && pageFocused
      },
      dt,
      profile.upgrades
    );
    $("saved").textContent = result.saved;
    updateCountdown(result.countdownStarted, result.remaining);
    for (const event of result.events) {
      if (event.type === "animalSaved") audio.play("saved");
      else if (event.type === "buddyBark") {
        audio.play("bark", event.model ?? "buddy");
        renderer.bark(event);
      } else if (event.type === "gateToggled")
        toast(event.open ? "Gate open — guide the flock through." : "Gate closed.");
      else if (event.type === "gateBlocked") toast("Gate is occupied — let everyone clear it first.");
    }
    updateBark();
    if (!tipDismissed) {
      const dwell = tipManual || level.index !== 0 || tipStep > 0 ? TIP_CYCLE : CONTROLS.tips.initialSeconds;
      if (elapsed - tipChangedAt >= dwell) {
        const tips2 = tipsFor(level.index);
        if (tipManual) {
          tipStep = (tipStep + 1) % tips2.length;
          setTip(tips2[tipStep]);
        } else if (tipStep + 1 < tips2.length) {
          tipStep++;
          setTip(tips2[tipStep]);
        } else hideTip();
      }
    }
    if (result.justCompleted) complete();
  } else if (mode === "complete" && !document.hidden) stepSavedRoaming(level, dt);
  if (mode === "intro" && !document.hidden && pageFocused) stepShowcase(level, dog, dt);
  simEnd = performance.now();
  updateLevelIntroduction();
  renderer.update(
    level,
    dog,
    !document.hidden && (mode === "playing" || mode === "intro" && pageFocused || mode === "complete") ? dt : 0,
    mode === "intro"
  );
  qaFrame?.({ start: frameStart, simEnd, updateEnd: performance.now() });
  const weather2 = renderer.nature?.weather || level.weather;
  if (weather2) {
    const [icon, label2] = {
      sun: ["☀", "Clear skies"],
      wind: ["↝", "Breezy"],
      rain: ["☂", "Light rain"],
      "heavy-rain": ["☂", "Heavy rain"],
      storm: ["ϟ", "Thunderstorm"]
    }[weather2.kind || weather2.type || weather2] || ["☀", "Clear skies"];
    $("weather-status").textContent = icon;
    $("weather-status").setAttribute("title", label2);
    $("weather-status").setAttribute("aria-label", label2);
  }
  if (mode === "playing") audio.updateLivestock?.(dt, { animals: level.animals, listener: dog, level });
  if (mode === "playing")
    audio.updateAmbience?.(dt, {
      weather: renderer.nature?.weather || level.weather || "sun",
      level: level.index + 1,
      time: level.time,
      dog,
      animals: level.animals
    });
  mapTick += dt;
  if (mapTick > CONTROLS.frame.mapIntervalSeconds) {
    mapTick = 0;
    renderer.drawMap($("map"), level, dog);
  }
}
async function initializeMeadow(loading) {
  const paint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  loading.stage("Opening the 3D meadow...");
  await paint();
  const experimental = await createExperimentalRendererIfFlagged($("world"));
  if (!experimental) requireGraphics($("world"));
  renderer = new MeadowRenderer($("world"), experimental ?? {});
  loading.stage("Preparing the dogs and flock...");
  await paint();
  setupShowcase();
  updateWallet();
  loading.stage("Drawing the first meadow view...");
  await paint();
  renderer.update(level, dog, 0, true);
  renderer.drawMap($("map"), level, dog);
  await paint();
  await initializeDevelopmentQA();
  await loading.ready();
  last = performance.now();
  requestAnimationFrame(frame);
  void activateMusic();
}
async function createExperimentalRendererIfFlagged(canvas) {
  {
    const { parseRendererFlags, createExperimentalRenderer } = await __vitePreload(async () => {
      const { parseRendererFlags: parseRendererFlags2, createExperimentalRenderer: createExperimentalRenderer2 } = await import("./renderer-switch-XoDWIDot.js");
      return { parseRendererFlags: parseRendererFlags2, createExperimentalRenderer: createExperimentalRenderer2 };
    }, true ? __vite__mapDeps([0,1,2]) : void 0, import.meta.url);
    const flags = parseRendererFlags(globalThis.location?.search);
    if (flags.webgpu) {
      requireGraphics(canvas, { webgpu: true, forceWebGL: flags.forceWebGL });
      return createExperimentalRenderer(canvas, flags);
    }
  }
  return null;
}
async function initializeDevelopmentQA() {
  {
    return __vitePreload(async () => {
      const { installQA } = await import("./qa-CuKfh2jM.js");
      return { installQA };
    }, true ? __vite__mapDeps([3,0,1,2,4,5,6]) : void 0, import.meta.url).then(({ installQA }) => {
      const pause = () => {
        mode = "qa";
        resetInput();
        audio.setGameplayPaused(true);
        closeModal(false);
        visible("controls", false);
      };
      const jump = async (index) => {
        pause();
        await begin(index, { isCurrent: () => mode === "qa", afterStart: pause });
      };
      const qa = installQA({
        getRenderer: () => renderer,
        getMode: () => mode,
        isPortrait: () => portraitViewport.matches,
        getState: () => ({ level, dog, profile, elapsed }),
        enterSession: async () => {
          if (!qaSession) {
            campaignProfile = profile;
            qaSession = true;
            profile = defaultProfile();
            await jump(0);
          }
        },
        pause,
        isPaused: () => mode === "qa",
        resume: () => {
          if (level.completed) {
            complete(false);
            return;
          }
          mode = "playing";
          resetInput();
          visible("controls", true);
          audio.setGameplayPaused(false);
          void activateMusic();
        },
        jump,
        resetSession: async () => {
          profile = defaultProfile();
          lastReward = 0;
          await jump(0);
        },
        canOccupy,
        updateWallet
      });
      qaFrame = (marks) => qa.update(marks);
    });
  }
}
const main = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  initializeMeadow
}, Symbol.toStringTag, { value: "Module" }));
export {
  animalRadius as a,
  getShared as b,
  main as c,
  grantKennelCatalog as g,
  materialPatches as m,
  registerShared as r
};
