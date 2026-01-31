import { useEffect, useRef, useState } from "react";
import { Video, VideoOff, Users, Eye } from "lucide-react";
import { supabase } from "../lib/supabase";
import { detectFaces, loadModels } from "../utils/faceDetection";
import { calculateAttention } from "../utils/attentionTracking";
import * as faceapi from "face-api.js";

interface Student {
  id: string;
  name: string;
  face_encoding: string;
}

export function LiveAttendance() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const runningRef = useRef(false);
  const markedRef = useRef<Set<string>>(new Set());
  const modelsLoadedRef = useRef(false);

  const [students, setStudents] = useState<Student[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [stats, setStats] = useState({ detected: 0, attentive: 0 });

  useEffect(() => {
    loadModels().then(() => {
      modelsLoadedRef.current = true;
    });

    supabase.from("students").select("*").then(({ data }) => {
      if (data) setStudents(data as Student[]);
    });

    return stopMonitoring;
  }, []);

  const startMonitoring = async () => {
    if (!videoRef.current || !modelsLoadedRef.current) return;

    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    streamRef.current = stream;
    videoRef.current.srcObject = stream;
    await videoRef.current.play();

    runningRef.current = true;
    markedRef.current.clear();
    setIsMonitoring(true);
    loop();
  };

  const stopMonitoring = () => {
    runningRef.current = false;
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    setIsMonitoring(false);
    setStats({ detected: 0, attentive: 0 });
  };

  const loop = async () => {
    if (!runningRef.current) return;
    await processFrame();
    requestAnimationFrame(loop);
  };

  const findMatch = (descriptor: Float32Array) => {
    let best: { student: Student; dist: number } | null = null;

    for (const s of students) {
      if (!s.face_encoding) continue;
      const stored = new Float32Array(JSON.parse(s.face_encoding));
      const dist = faceapi.euclideanDistance(descriptor, stored);
      if (!best || dist < best.dist) best = { student: s, dist };
    }

    return best && best.dist < 0.6 ? best.student : null;
  };

  const markAttendance = async (id: string, confidence: number) => {
    if (markedRef.current.has(id)) return;
    markedRef.current.add(id);

    await supabase.from("attendance").insert({
      student_id: id,
      status: "present",
      confidence
    });
  };

  const processFrame = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const detections = await detectFaces(videoRef.current);
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    canvasRef.current.width = videoRef.current.videoWidth;
    canvasRef.current.height = videoRef.current.videoHeight;
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);

    let attentiveCount = 0;

    for (const det of detections) {
      const attention = calculateAttention(det.landmarks);
      const attentive = attention.attentionScore >= 90;
      if (attentive) attentiveCount++;

      const match = findMatch(det.descriptor);
      if (match && attentive) {
        await markAttendance(match.id, attention.attentionScore);
      }

      const box = det.detection.box;
      ctx.strokeStyle = match ? "#22c55e" : "#ef4444";
      ctx.lineWidth = 3;
      ctx.strokeRect(box.x, box.y, box.width, box.height);

      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(box.x, box.y - 22, box.width, 22);
      ctx.fillStyle = "#fff";
      ctx.font = "14px Arial";
      ctx.fillText(
        match ? `${match.name} ${Math.round(attention.attentionScore)}%` : "Unknown",
        box.x + 6,
        box.y - 6
      );
    }

    setStats({ detected: detections.length, attentive: attentiveCount });
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex justify-between mb-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Video /> Live Attendance
        </h2>

        <button
          onClick={isMonitoring ? stopMonitoring : startMonitoring}
          className={`px-4 py-2 text-white rounded ${
            isMonitoring ? "bg-red-600" : "bg-green-600"
          }`}
        >
          {isMonitoring ? <VideoOff /> : <Video />}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-blue-100 p-3 rounded flex items-center gap-2">
          <Users /> Faces: {stats.detected}
        </div>
        <div className="bg-green-100 p-3 rounded flex items-center gap-2">
          <Eye /> Attentive: {stats.attentive}
        </div>
      </div>

      <div className="relative bg-black rounded overflow-hidden">
        <video
          ref={videoRef}
          className="w-full"
          autoPlay
          muted
          playsInline
          style={{ display: isMonitoring ? "block" : "none" }}
        />
        <canvas
          ref={canvasRef}
          className="absolute top-0 left-0 w-full h-full"
          style={{ display: isMonitoring ? "block" : "none" }}
        />
      </div>
    </div>
  );
}