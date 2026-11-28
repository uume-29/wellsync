import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { X, Camera, Sparkles, CheckCircle2, RefreshCw, Upload, AlertCircle, LogIn, Image as ImageIcon } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

// Sample nutritional presets for quick preview when user does not have a photo ready
const SAMPLE_PRESETS = [
  {
    id: 'avocado_toast',
    label: 'Avocado Toast & Egg',
    foodName: 'Artisan Avocado Toast with Poached Egg',
    calories: 360,
    macros: { protein: '14g', carbs: '28g', healthyFats: '22g', fiber: '7g' },
    micronutrients: ['Folate', 'Potassium', 'Lutein', 'Vitamin E'],
    glycemicImpact: 'Low (12)',
    confidence: 0.94,
  },
  {
    id: 'dal_rice',
    label: 'Dal Tadka & Steamed Rice',
    foodName: 'Yellow Lentil Dal Tadka with Jeera Rice',
    calories: 420,
    macros: { protein: '16g', carbs: '68g', healthyFats: '9g', fiber: '8g' },
    micronutrients: ['Iron', 'Folate', 'Manganese', 'B-Complex'],
    glycemicImpact: 'Medium (18)',
    confidence: 0.96,
  },
  {
    id: 'quinoa_bowl',
    label: 'Mediterranean Quinoa Bowl',
    foodName: 'Quinoa Bowl with Roasted Chickpeas & Greens',
    calories: 480,
    macros: { protein: '18g', carbs: '62g', healthyFats: '18g', fiber: '12g' },
    micronutrients: ['Magnesium', 'Zinc', 'Vitamin C', 'Iron'],
    glycemicImpact: 'Low (14)',
    confidence: 0.92,
  },
];

export default function FoodAnalysisModal({ isOpen, onClose }) {
  const { user } = useAuth();
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [uploadedPreview, setUploadedPreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setNeedsAuth(false);
    setResult(null);

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setErrorMessage('Image size exceeds 8MB. Please choose a smaller photo.');
      return;
    }

    setSelectedFile(file);

    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedPreview(reader.result);
    };
    reader.onerror = () => {
      setErrorMessage('Failed to read the selected image.');
    };
    reader.readAsDataURL(file);
  };

  const handleRunAnalysis = async () => {
    if (!uploadedPreview && !selectedFile) {
      setErrorMessage('Please select a food photo to analyze, or choose one of the sample dishes below.');
      return;
    }

    setAnalyzing(true);
    setResult(null);
    setErrorMessage(null);
    setNeedsAuth(false);

    try {
      const mimeType = selectedFile?.type || 'image/jpeg';
      const data = await api.foodVision.analyzeImage(uploadedPreview, mimeType);
      setResult(data);
    } catch (err) {
      console.error('[Food Vision Modal Error]:', err);
      if (err.response?.status === 401) {
        setNeedsAuth(true);
        setErrorMessage('Please sign in to analyze custom food photos using live Gemini Vision.');
      } else {
        setErrorMessage(
          err.response?.data?.message || err.message || 'AI food vision analysis service temporarily unavailable.'
        );
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSelectSample = (sample) => {
    setErrorMessage(null);
    setNeedsAuth(false);
    setUploadedPreview(null);
    setSelectedFile(null);
    setResult(sample);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-gray-100 relative max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 p-2 rounded-full hover:bg-gray-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-[#FAF4E8] text-[#D9A441] flex items-center justify-center shrink-0">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-[#1E293B]">Food Photo Scanner</h3>
            <p className="text-xs text-[#64748B]">Take or upload a photo to estimate calories and nutrients</p>
          </div>
        </div>

        {/* Error / Auth Notice Banner */}
        {errorMessage && (
          <div className="mb-4 bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-800 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">{errorMessage}</p>
              {needsAuth && (
                <Link
                  to="/login"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 mt-2 font-bold text-[#6B8E7B] hover:underline"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign in to your account</span>
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Interactive Upload Box */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-gray-200 hover:border-[#6B8E7B]/60 rounded-2xl p-6 text-center bg-[#F8FAF7] hover:bg-[#EBF1ED]/40 transition-colors cursor-pointer mb-4 relative"
        >
          <input
            type="file"
            ref={fileInputRef}
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <input
            type="file"
            ref={cameraInputRef}
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />

          {uploadedPreview ? (
            <div className="space-y-3">
              <div className="w-36 h-36 mx-auto rounded-2xl overflow-hidden border-2 border-white shadow-md bg-white">
                <img
                  src={uploadedPreview}
                  alt="Uploaded meal preview"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-xs font-semibold text-[#1E293B]">
                {selectedFile?.name || 'Selected meal photo'}
              </p>
              <span className="text-[11px] text-[#6B8E7B] font-bold block hover:underline">
                Click to choose a different photo
              </span>
            </div>
          ) : (
            <>
              <div className="w-12 h-12 rounded-full bg-white shadow-xs mx-auto flex items-center justify-center mb-3 text-[#6B8E7B]">
                <Camera className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-[#1E293B] mb-1">
                Upload or take a photo of your food
              </p>
              <p className="text-[11px] text-[#64748B] mb-3">
                JPEG, PNG, or WebP (up to 8MB)
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    cameraInputRef.current?.click();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#6B8E7B] hover:bg-[#567564] text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Take Photo</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#EBF1ED] text-[#1E293B] border border-gray-200 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
                >
                  <Upload className="w-3.5 h-3.5 text-[#6B8E7B]" />
                  <span>Browse Files</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Action Button */}
        {uploadedPreview && (
          <div className="mb-6 flex justify-center">
            <button
              onClick={handleRunAnalysis}
              disabled={analyzing}
              className="inline-flex items-center gap-2 bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold px-6 py-2.5 rounded-full transition-all cursor-pointer shadow-md disabled:opacity-50"
            >
              {analyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Scanning Photo...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#D9A441]" /> Scan Photo Now
                </>
              )}
            </button>
          </div>
        )}

        {/* Or Select Sample Dish */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
              Or Pick an Example Dish:
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {SAMPLE_PRESETS.map((sample) => (
              <button
                key={sample.id}
                onClick={() => handleSelectSample(sample)}
                className="text-left p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-[#EBF1ED] hover:border-[#6B8E7B]/40 transition-colors text-xs font-semibold text-[#1E293B] cursor-pointer shadow-2xs"
              >
                <div className="flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#6B8E7B]" />
                  <span className="truncate">{sample.label}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Results Screen */}
        {result && (
          <div className="bg-[#EBF1ED]/70 rounded-2xl p-5 border border-[#6B8E7B]/30 space-y-4 animate-in slide-in-from-bottom-2">
            <div className="flex items-center justify-between pb-3 border-b border-[#6B8E7B]/20">
              <span className="text-sm font-extrabold text-[#1E293B]">{result.foodName}</span>
              <span className="text-xs font-bold text-white bg-[#6B8E7B] px-2.5 py-1 rounded-full">
                {result.calories} kcal
              </span>
            </div>

            {/* Macros Grid */}
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="bg-white p-2.5 rounded-xl">
                <span className="text-[10px] text-[#64748B] block font-semibold">Protein</span>
                <span className="text-xs font-bold text-[#1E293B]">
                  {result.macros?.protein || result.macros?.proteinGrams || '14g'}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-xl">
                <span className="text-[10px] text-[#64748B] block font-semibold">Carbs</span>
                <span className="text-xs font-bold text-[#1E293B]">
                  {result.macros?.carbs || result.macros?.carbsGrams || '28g'}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-xl">
                <span className="text-[10px] text-[#64748B] block font-semibold">Fats</span>
                <span className="text-xs font-bold text-[#1E293B]">
                  {result.macros?.healthyFats || result.macros?.fats || '12g'}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-xl">
                <span className="text-[10px] text-[#64748B] block font-semibold">Fiber</span>
                <span className="text-xs font-bold text-[#1E293B]">
                  {result.macros?.fiber || result.macros?.fiberGrams || '5g'}
                </span>
              </div>
            </div>

            {/* Micronutrients / Ingredients */}
            {Array.isArray(result.micronutrients) && result.micronutrients.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-[#1E293B]">Vitamins & Minerals:</span>
                {result.micronutrients.map((micro, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] bg-white text-[#6B8E7B] font-semibold px-2 py-0.5 rounded border border-[#6B8E7B]/20"
                  >
                    {micro}
                  </span>
                ))}
              </div>
            )}

            {Array.isArray(result.ingredients) && result.ingredients.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-[#1E293B]">Ingredients Found:</span>
                {result.ingredients.slice(0, 5).map((ing, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] bg-white text-gray-700 font-medium px-2 py-0.5 rounded border border-gray-200"
                  >
                    {ing}
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] text-[#64748B] pt-1">
              <span>
                Serving:{' '}
                <strong className="text-[#1E293B]">{result.servingSize || '1 plate'}</strong>
              </span>
              {result.confidence && (
                <span>
                  Match Score:{' '}
                  <strong className="text-[#6B8E7B]">{Math.round(result.confidence * 100)}%</strong>
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
