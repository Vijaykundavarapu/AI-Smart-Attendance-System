import * as faceapi from "face-api.js";

export interface AttentionMetrics {
  isAttentive: boolean;
  attentionScore: number;
}

export function calculateAttention(
  landmarks: faceapi.FaceLandmarks68
): AttentionMetrics {
  const leftEye = landmarks.getLeftEye();
  const rightEye = landmarks.getRightEye();
  const nose = landmarks.getNose();

  const eyeCenterX =
    (leftEye[0].x + rightEye[3].x) / 2;
  const eyeCenterY =
    (leftEye[0].y + rightEye[3].y) / 2;

  const dx = Math.abs(nose[0].x - eyeCenterX);
  const dy = Math.abs(nose[0].y - eyeCenterY);

  const rawScore = 100 - (dx + dy);
  const attentionScore = Math.max(0, Math.min(100, rawScore));

  return {
    isAttentive: attentionScore >= 50,
    attentionScore
  };
}