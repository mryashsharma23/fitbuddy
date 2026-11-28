import { getAngle, getLean } from "./angles";

// MediaPipe landmark numbers
const LEFT = { shoulder: 11, hip: 23, knee: 25, ankle: 27 };
const RIGHT = { shoulder: 12, hip: 24, knee: 26, ankle: 28 };

// tune these numbers by testing on yourself
const CFG = {
  minVisibility: 0.5,
  standAngle: 160, // knee angle when standing straight
  startDownAngle: 140, // below this the rep starts
  depthAngle: 110, // must go below this to count a rep
  maxLean: 50, // back lean limit in degrees
  smooth: 5, // average of last 5 frames
};

export class SquatAnalyzer {
  constructor() {
    this.reset();
  }

  reset() {
    this.phase = "up";
    this.reps = 0;
    this.goodReps = 0; // reps with good depth AND good back
    this.attempts = 0;
    this.goodDepth = 0;
    this.activeFrames = 0;
    this.goodBackFrames = 0;
    this.repMin = 180;
    this.repBackBad = false;
    this.history = [];
  }

  // accuracy = 60% back posture + 40% depth
  get accuracy() {
    if (this.activeFrames === 0) return 0;
    const back = this.goodBackFrames / this.activeFrames;
    const depth = this.attempts ? this.goodDepth / this.attempts : 1;
    return Math.round((0.6 * back + 0.4 * depth) * 100);
  }

  pickSide(lm) {
    const vis = (s) =>
      (lm[s.shoulder].visibility +
        lm[s.hip].visibility +
        lm[s.knee].visibility +
        lm[s.ankle].visibility) /
      4;
    const l = vis(LEFT);
    const r = vis(RIGHT);
    if (Math.max(l, r) < CFG.minVisibility) return null;
    return l >= r ? LEFT : RIGHT;
  }

  // lm = landmarks, w/h = video size in pixels
  update(lm, w, h) {
    const side = this.pickSide(lm);
    if (!side) return { visible: false, event: "not_visible" };

    const p = (i) => ({ x: lm[i].x * w, y: lm[i].y * h });
    const shoulder = p(side.shoulder);
    const hip = p(side.hip);
    const knee = p(side.knee);
    const ankle = p(side.ankle);

    // smooth the knee angle so it does not jump
    this.history.push(getAngle(hip, knee, ankle));
    if (this.history.length > CFG.smooth) this.history.shift();
    const angle = this.history.reduce((a, b) => a + b, 0) / this.history.length;
    const lean = getLean(shoulder, hip);

    let event = null;

    if (this.phase === "up" && angle < CFG.startDownAngle) {
      this.phase = "down";
      this.repMin = angle;
      this.repBackBad = false;
    }

    if (this.phase === "down") {
      this.repMin = Math.min(this.repMin, angle);
      this.activeFrames++;

      if (lean <= CFG.maxLean) {
        this.goodBackFrames++;
      } else {
        this.repBackBad = true;
        event = "back_warning";
      }

      // user is standing up again: rep finished
      if (angle > CFG.standAngle) {
        this.attempts++;
        this.phase = "up";
        if (this.repMin <= CFG.depthAngle) {
          this.goodDepth++;
          this.reps++;
          if (this.repBackBad) {
            event = "rep_ok";
          } else {
            this.goodReps++;
            event = "rep_perfect";
          }
        } else {
          event = "rep_shallow";
        }
      }
    }

    return { visible: true, event, angle, lean, phase: this.phase };
  }
}