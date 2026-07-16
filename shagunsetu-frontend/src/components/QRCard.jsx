import { useCallback, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import QRCode from 'qrcode';

export default function QRCard({
  title = 'Scan to pay',
  value,
  size = 220,
  downloadFileName = 'shagunsetu-qr.png',
}) {
  const svgRef = useRef(null);

  const downloadPng = useCallback(async () => {
    try {
      const dataUrl = await QRCode.toDataURL(value, {
        width: 512,
        margin: 2,
        errorCorrectionLevel: 'M',
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = downloadFileName;
      a.click();
    } catch (e) {
      console.error(e);
    }
  }, [value, downloadFileName]);

  const copyValue = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch (e) {
      console.error(e);
    }
  }, [value]);

  return (
    <div className="qr-card">
      <p className="qr-card-label">{title}</p>
      <div className="qr-wrap qr-glow" ref={svgRef}>
        <QRCodeSVG value={value} size={size} level="M" includeMargin />
      </div>
      <div className="qr-actions">
        <button type="button" className="btn btn-secondary btn-inline" onClick={downloadPng}>
          Download PNG
        </button>
        <button type="button" className="btn btn-secondary btn-inline" onClick={copyValue}>
          Copy payload
        </button>
      </div>
    </div>
  );
}
