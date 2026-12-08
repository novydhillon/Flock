import motion from '../../assets/actors/livestock-motion.json' with { type: 'json' };

const { alert: alertPose, earFlick, tailSwish, blink, chew } = motion.livestock.clips;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const pulse = (time, period, duration, phase) => {
  const t = (((time + phase * period) % period) + period) % period;
  return t < duration ? Math.sin((Math.PI * t) / duration) : 0;
};

// Presentation clocks belong to each animal pose; they neither consume the
// world's random stream nor change an animal's velocity or wander schedule.
export function updateHerdPose(state, animal, dt, heading) {
  if (!(dt > 0) || !Number.isFinite(dt)) return;
  const phase = (Math.imul((animal.id || 0) + 1, 1597334677) >>> 0) / 4294967296;
  const time = (state.herdPoseTime = (state.herdPoseTime || 0) + dt);
  const speed = Math.hypot(animal.vx || 0, animal.vz || 0);
  const threat = (animal.alert || 0) >= 0.03 || Boolean(animal.wander?.bolting);
  const ordinary = threat ? 0 : clamp(animal.ordinaryAnticipation || 0, 0, 1);
  const active = threat || ordinary > 0 || speed > 0.45 || (state.turnSpeed || 0) > 0.1;
  const previous = state.herdPose || {};
  const targetHeading =
    ordinary > 0
      ? animal.ordinaryAttentionHeading
      : (threat || (animal.relaxation ?? 1) < 1) && Number.isFinite(animal.attentionHeading)
        ? animal.attentionHeading
        : (animal.heading ?? heading);
  const delta = Math.atan2(Math.sin(targetHeading - heading), Math.cos(targetHeading - heading));
  const headYaw = clamp(delta, -alertPose.yawLimit, alertPose.yawLimit) * (1 - (state.graze || 0));
  const alert = threat ? 1 : clamp(1 - (animal.relaxation ?? 1), 0, 1);
  const anticipation =
    threat && !previous.threat ? alertPose.anticipation : Math.max(0, (previous.anticipation || 0) - dt);
  const rest = active ? 0 : clamp(animal.relaxation ?? 1, 0, 1);
  // Independent, short gestures separated by long restful gaps. A threat
  // suppresses the gestures immediately rather than finishing an idle cycle.
  state.herdPose = {
    threat,
    anticipation: ordinary > 0 ? ordinary * alertPose.anticipation : anticipation,
    headYaw: (previous.headYaw || 0) + (headYaw - (previous.headYaw || 0)) * (1 - Math.exp(-dt * alertPose.yawRate)),
    headLift: Math.max(alert * alertPose.headLift, ordinary * alertPose.headLift),
    weightShift:
      ordinary > 0
        ? Math.sin(Math.PI * ordinary) * alertPose.shift
        : anticipation > 0
          ? Math.sin((Math.PI * anticipation) / alertPose.anticipation) * alertPose.shift
          : 0,
    ear: pulse(time, earFlick.period + phase * earFlick.jitter, earFlick.duration, phase) * earFlick.amplitude * rest,
    tail:
      pulse(time, tailSwish.period + phase * tailSwish.jitter, tailSwish.duration, phase * tailSwish.phase) *
      Math.sin(time * tailSwish.frequency + phase * tailSwish.phaseFrequency) *
      (animal.type === 'cow' ? tailSwish.cowAmplitude : tailSwish.sheepAmplitude) *
      rest,
    blink:
      pulse(time, blink.period + phase * blink.jitter, blink.duration, phase * blink.phase) * blink.amplitude * rest,
    chew:
      (state.graze || 0) *
      pulse(time, chew.period + phase * chew.jitter, chew.duration, phase * chew.phase) *
      Math.sin(time * chew.frequency + phase * chew.phaseFrequency) *
      chew.amplitude *
      rest,
  };
}
