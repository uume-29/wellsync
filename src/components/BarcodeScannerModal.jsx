import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Camera, X, RefreshCw, AlertCircle, Barcode, CheckCircle2, VideoOff, ArrowRight } from 'lucide-react';

export default function BarcodeScannerModal({ isOpen, onClose, onDetected }) {
  const [isScanning, setIsScanning] = useState(false);
  const [scannerError, setScannerError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const [manualError, setManualError] = useState(null);
  const [detectedCode, setDetectedCode] = useState(null);

  const scannerRef = useRef(null);
  const html5QrCodeRef = useRef(null);
  const scannerContainerId = 'wellsync-barcode-reader';

  // Stop scanner and release all camera hardware resources
  const stopScanner = async () => {
    if (html5QrCodeRef.current) {
      try {
        if (html5QrCodeRef.current.isScanning) {
          await html5QrCodeRef.current.stop();
        }
        await html5QrCodeRef.current.clear();
      } catch (err) {
        console.warn('Error stopping barcode scanner:', err);
      } finally {
        html5QrCodeRef.current = null;
        setIsScanning(false);
      }
    }
  };

  // Start scanning when camera is requested
  const startCameraScanner = async () => {
    setScannerError(null);
    setPermissionDenied(false);
    setDetectedCode(null);

    try {
      // Ensure any existing instance is stopped first
      await stopScanner();

      const html5QrCode = new Html5Qrcode(scannerContainerId, {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
        ],
        verbose: false,
      });

      html5QrCodeRef.current = html5QrCode;

      const qrConfig = {
        fps: 12,
        qrbox: (viewfinderWidth, viewfinderHeight) => {
          const width = Math.floor(Math.min(viewfinderWidth * 0.85, 300));
          const height = Math.floor(Math.min(viewfinderHeight * 0.55, 180));
          return { width, height };
        },
        aspectRatio: 1.333,
      };

      await html5QrCode.start(
        { facingMode: 'environment' },
        qrConfig,
        (decodedText) => {
          // Success callback on barcode detected
          console.log('[Barcode Detected]:', decodedText);
          setDetectedCode(decodedText);
          stopScanner();
          if (onDetected) {
            onDetected(decodedText);
          }
        },
        (errorMessage) => {
          // Transient frame scan failure (ignore individual frame misses)
        }
      );

      setIsScanning(true);
    } catch (err) {
      console.error('[Barcode Scanner Start Error]:', err);
      const errMsg = err?.message || String(err);
      if (errMsg.includes('NotAllowedError') || errMsg.includes('Permission denied')) {
        setPermissionDenied(true);
        setScannerError(
          'Camera permission was denied. Please allow camera access in your browser or type the barcode number below.'
        );
      } else if (errMsg.includes('NotFoundError') || errMsg.includes('DevicesNotFoundError')) {
        setScannerError('No camera found on this device. Please enter the barcode number below.');
      } else {
        setScannerError(`Unable to start camera. You can type the barcode number below.`);
      }
      setIsScanning(false);
    }
  };

  // Stop scanner when modal closes or unmounts
  useEffect(() => {
    if (!isOpen) {
      stopScanner();
      setScannerError(null);
      setDetectedCode(null);
      setManualBarcode('');
      setManualError(null);
    }

    return () => {
      stopScanner();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Handle manual barcode submit
  const handleManualSubmit = (e) => {
    e.preventDefault();
    setManualError(null);

    const clean = manualBarcode.trim().replace(/[-\s]/g, '');
    if (!/^\d{8,14}$/.test(clean)) {
      setManualError('Please enter an 8 to 14 digit barcode number.');
      return;
    }

    stopScanner();
    if (onDetected) {
      onDetected(clean);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overscroll-contain animate-fade-slide-up">
      <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-lg w-full max-h-[92vh] sm:max-h-[90vh] shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-gray-100 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#EBF1ED] text-[#6B8E7B] flex items-center justify-center shrink-0">
              <Barcode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#1E293B]">
                Scan Food Barcode
              </h3>
              <p className="text-xs text-[#64748B]">
                Find packaged food details
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              stopScanner();
              onClose();
            }}
            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer transition-colors"
            aria-label="Close barcode scanner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto flex-1 p-5 sm:p-6 space-y-5 overscroll-contain">
          
          {/* Camera Viewport & Controls */}
          <div className="space-y-3">
            <div className="relative rounded-2xl overflow-hidden bg-gray-900 border border-gray-200 aspect-[4/3] flex items-center justify-center">
              
              {/* HTML5 QR Code Container (must be present in DOM for library) */}
              <div 
                id={scannerContainerId} 
                className={`w-full h-full ${!isScanning ? 'hidden' : 'block'}`}
              />

              {/* Inactive Camera State */}
              {!isScanning && (
                <div className="text-center p-6 space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-white/10 text-white flex items-center justify-center mx-auto">
                    <Camera className="w-7 h-7 text-[#6B8E7B]" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Camera Ready</h4>
                    <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">
                      Hold the food package barcode in front of your camera.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startCameraScanner}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Turn on Camera</span>
                  </button>
                </div>
              )}

              {/* Active Scanner Overlay Box */}
              {isScanning && (
                <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-between p-4">
                  <div className="px-3 py-1 bg-black/60 backdrop-blur-xs rounded-full text-[11px] font-bold text-white flex items-center gap-1.5">
                    <RefreshCw className="w-3 h-3 text-[#6B8E7B] animate-spin" />
                    <span>Looking for barcode...</span>
                  </div>
                  <div className="w-64 h-36 border-2 border-[#6B8E7B] rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] relative">
                    <div className="absolute inset-x-2 top-1/2 h-0.5 bg-red-500/80 animate-pulse shadow-sm" />
                  </div>
                  <button
                    type="button"
                    onClick={stopScanner}
                    className="pointer-events-auto px-4 py-1.5 bg-black/70 hover:bg-black text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    Turn off Camera
                  </button>
                </div>
              )}
            </div>

            {/* Scanner Error Notice */}
            {scannerError && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span className="font-bold block">Camera Notice</span>
                  <span className="text-[11px] leading-relaxed block mt-0.5">{scannerError}</span>
                </div>
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="border-t border-gray-200 w-full" />
            <span className="bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-gray-400 absolute">
              Or Type the Barcode Number
            </span>
          </div>

          {/* Manual Barcode Input Form */}
          <form onSubmit={handleManualSubmit} className="space-y-3">
            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">
                Barcode Number
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={manualBarcode}
                  onChange={(e) => {
                    setManualBarcode(e.target.value);
                    setManualError(null);
                  }}
                  placeholder="e.g. 3017620422003 or 011110038364"
                  className="w-full px-3.5 py-2.5 pl-10 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs sm:text-sm font-mono tracking-wider focus:ring-2 focus:ring-[#6B8E7B]"
                />
                <Barcode className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              </div>
              <p className="text-[10px] text-[#64748B] mt-1">
                The numbers printed below the black lines on the package (8 to 14 digits).
              </p>
            </div>

            {manualError && (
              <div className="p-2.5 bg-red-50 rounded-xl border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{manualError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!manualBarcode.trim()}
              className="w-full py-2.5 rounded-xl bg-[#1E293B] hover:bg-[#0f172a] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 flex items-center justify-center gap-2 shadow-2xs"
            >
              <span>Find Food Item</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

        </div>

      </div>
    </div>
  );
}
