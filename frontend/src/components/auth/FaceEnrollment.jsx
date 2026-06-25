import { useEffect, useRef, useState } from 'react';
import { Camera, RotateCcw, ScanFace, Trash2 } from 'lucide-react';
import { Button } from '../ui/button';
import { extractFaceDescriptor } from '../../utils/faceUtils'; // <-- new

const REQUIRED_SAMPLES = 1;

const FaceEnrollment = ({ required = true, samples = [], onChange, error, accent = '#0369A1' }) => {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [lastSignature, setLastSignature] = useState('');
  const target = REQUIRED_SAMPLES;

  useEffect(() => () => stopCamera(), []);

  const startCamera = async () => {
    try {
      setCameraError('');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraReady(true);
    } catch (cameraErr) {
      console.error('FaceEnrollment camera failed:', cameraErr);
      setCameraError('Unable to access camera. Please allow camera permissions and try again.');
      setCameraReady(false);
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks?.().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraReady(false);
  };

  // ---- UPDATED: capture with descriptor extraction ----
  const capture = async () => {
    const video = videoRef.current;
    if (!video || samples.length >= REQUIRED_SAMPLES) return;

    const canvas = document.createElement('canvas');
    const sourceWidth = video.videoWidth || 640;
    const sourceHeight = video.videoHeight || 480;
    const ratio = Math.min(640 / sourceWidth, 640 / sourceHeight, 1);
    canvas.width = Math.round(sourceWidth * ratio);
    canvas.height = Math.round(sourceHeight * ratio);
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);

    const image = canvas.toDataURL('image/jpeg', 0.68);
    let descriptor = null;
    try {
      descriptor = await extractFaceDescriptor(image);
    } catch (err) {
      console.warn('Face descriptor extraction failed:', err);
    }

    const sample = { image, descriptor };
    const signature = `${image.length}:${image.slice(80, 180)}`;
    if (signature === lastSignature) return;
    setLastSignature(signature);
    onChange([...samples, sample].slice(0, REQUIRED_SAMPLES));
  };

  const removeSample = (index) => {
    onChange(samples.filter((_sample, sampleIndex) => sampleIndex !== index));
  };

  return (
    <section className="mt-7 rounded-2xl border border-slate-200 bg-white/70 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-extrabold text-[#0F172A]">Face Enrollment</h3>
          <p className="mt-1 text-sm font-medium text-[#64748B]">
            {required ? 'Capture one clear front-facing selfie.' : 'Optional for patients.'}
          </p>
        </div>
        <div className="text-sm font-extrabold" style={{ color: accent }}>{samples.length}/{target}</div>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
        <video ref={videoRef} autoPlay playsInline muted className="aspect-video w-full object-cover" />
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <Button type="button" onClick={startCamera} className="h-11 rounded-xl text-white" style={{ backgroundColor: accent }}>
          <Camera className="h-4 w-4" /> Start Camera
        </Button>
        <Button type="button" onClick={capture} disabled={!cameraReady || samples.length >= REQUIRED_SAMPLES} className="h-11 rounded-xl bg-slate-800 text-white disabled:opacity-60">
          <ScanFace className="h-4 w-4" /> Capture Sample
        </Button>
        <Button type="button" variant="outline" onClick={() => onChange([])} className="h-11 rounded-xl">
          <RotateCcw className="h-4 w-4" /> Reset
        </Button>
      </div>

      {samples.length > 0 && (
        <div className="mt-4 grid grid-cols-5 gap-2">
          {samples.map((sample, index) => (
            <button
              key={sample.image.slice(0, 40) + index}
              type="button"
              onClick={() => removeSample(index)}
              className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
            >
              <img src={sample.image} alt={`Face sample ${index + 1}`} className="aspect-square w-full object-cover" />
              <span className="absolute inset-0 hidden place-items-center bg-slate-950/55 text-white group-hover:grid">
                <Trash2 className="h-4 w-4" />
              </span>
            </button>
          ))}
        </div>
      )}

      {(error || cameraError) && <p className="mt-3 text-sm font-semibold text-rose-700">{error || cameraError}</p>}
    </section>
  );
};

export default FaceEnrollment;