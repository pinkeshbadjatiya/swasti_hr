/* Clinical Photo Annotator — Touch & Mouse Canvas Markup */
let baseImage = null;
let shapes = [];
let activeTool = 'arrow';
let activeColor = '#ef4444';
let isDrawing = false;
let currentShape = null;

const canvas = document.getElementById('annotatorCanvas');
const ctx = canvas.getContext('2d');

function getCanvasPoint(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
    };
}

function getStrokeScale() {
    return Math.max(1, Math.min(canvas.width, canvas.height) / 600);
}

function drawShape(targetCtx, s, scale) {
    targetCtx.save();
    targetCtx.strokeStyle = s.color;
    targetCtx.fillStyle = s.color;
    targetCtx.lineWidth = 4.5 * scale;
    targetCtx.lineCap = 'round';
    targetCtx.lineJoin = 'round';

    if (s.type === 'pen' && s.points.length > 1) {
        targetCtx.beginPath();
        targetCtx.moveTo(s.points[0].x, s.points[0].y);
        for (let i = 1; i < s.points.length; i++) {
            targetCtx.lineTo(s.points[i].x, s.points[i].y);
        }
        targetCtx.stroke();
    } else if (s.type === 'circle') {
        const cx = (s.x1 + s.x2) / 2;
        const cy = (s.y1 + s.y2) / 2;
        const rx = Math.abs(s.x2 - s.x1) / 2;
        const ry = Math.abs(s.y2 - s.y1) / 2;
        targetCtx.beginPath();
        targetCtx.ellipse(cx, cy, Math.max(2, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
        targetCtx.stroke();
    } else if (s.type === 'arrow') {
        const dx = s.x2 - s.x1;
        const dy = s.y2 - s.y1;
        const angle = Math.atan2(dy, dx);
        const headLen = 20 * scale;

        targetCtx.beginPath();
        targetCtx.moveTo(s.x1, s.y1);
        targetCtx.lineTo(s.x2, s.y2);
        targetCtx.stroke();

        targetCtx.beginPath();
        targetCtx.moveTo(s.x2, s.y2);
        targetCtx.lineTo(s.x2 - headLen * Math.cos(angle - Math.PI / 6), s.y2 - headLen * Math.sin(angle - Math.PI / 6));
        targetCtx.lineTo(s.x2 - headLen * Math.cos(angle + Math.PI / 6), s.y2 - headLen * Math.sin(angle + Math.PI / 6));
        targetCtx.closePath();
        targetCtx.fill();
    } else if (s.type === 'pin') {
        const r = 18 * scale;
        targetCtx.beginPath();
        targetCtx.arc(s.x1, s.y1, r, 0, Math.PI * 2);
        targetCtx.fillStyle = s.color;
        targetCtx.fill();
        targetCtx.lineWidth = 3 * scale;
        targetCtx.strokeStyle = '#ffffff';
        targetCtx.stroke();

        targetCtx.fillStyle = s.color === '#ffffff' ? '#0f172a' : '#ffffff';
        targetCtx.font = `800 ${Math.round(18 * scale)}px "Plus Jakarta Sans", Arial, sans-serif`;
        targetCtx.textAlign = 'center';
        targetCtx.textBaseline = 'middle';
        targetCtx.fillText(String(s.number), s.x1, s.y1 + 1);
    } else if (s.type === 'privacy') {
        const x = Math.min(s.x1, s.x2);
        const y = Math.min(s.y1, s.y2);
        const w = Math.abs(s.x2 - s.x1);
        const h = Math.abs(s.y2 - s.y1);
        targetCtx.fillStyle = '#0f172a';
        targetCtx.beginPath();
        const r = Math.min(12 * scale, w / 2, h / 2);
        targetCtx.moveTo(x + r, y);
        targetCtx.arcTo(x + w, y, x + w, y + h, r);
        targetCtx.arcTo(x + w, y + h, x, y + h, r);
        targetCtx.arcTo(x, y + h, x, y, r);
        targetCtx.arcTo(x, y, x + w, y, r);
        targetCtx.closePath();
        targetCtx.fill();
    }

    targetCtx.restore();
}

function redraw() {
    if (!baseImage) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(baseImage, 0, 0, canvas.width, canvas.height);

    const scale = getStrokeScale();
    shapes.forEach(s => drawShape(ctx, s, scale));
    if (currentShape) drawShape(ctx, currentShape, scale);
}

function buildFinalCanvas() {
    if (!baseImage) throw new Error('Please upload a clinical photo first.');

    const caption = document.getElementById('annotatorCaption').value.trim();
    const watermark = document.getElementById('annotatorWatermark').checked;
    const scale = getStrokeScale();

    const extraBottom = (caption ? Math.round(58 * scale) : 0) + (watermark ? Math.round(44 * scale) : 0);
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height + extraBottom;
    const octx = out.getContext('2d');

    octx.fillStyle = '#ffffff';
    octx.fillRect(0, 0, out.width, out.height);
    octx.drawImage(canvas, 0, 0);

    let y = canvas.height;
    if (caption) {
        const capH = Math.round(58 * scale);
        octx.fillStyle = '#f8fafc';
        octx.fillRect(0, y, out.width, capH);
        octx.fillStyle = '#0f172a';
        octx.font = `700 ${Math.round(20 * scale)}px "Plus Jakarta Sans", Arial, sans-serif`;
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        octx.fillText(caption, out.width / 2, y + capH / 2, out.width - 40);
        y += capH;
    }

    if (watermark) {
        const wmH = Math.round(44 * scale);
        octx.fillStyle = '#0f766e';
        octx.fillRect(0, y, out.width, wmH);
        octx.fillStyle = '#ffffff';
        octx.font = `700 ${Math.round(16 * scale)}px "Plus Jakarta Sans", Arial, sans-serif`;
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        octx.fillText('Dr. Swasti Jain · Dermatology  |  Swasti Clinical Portal', out.width / 2, y + wmH / 2);
    }

    return out;
}

function undoShape() {
    if (shapes.length === 0) return;
    shapes.pop();
    redraw();
}

function clearShapes() {
    shapes = [];
    redraw();
}

async function exportAnnotated() {
    try {
        const out = buildFinalCanvas();
        await SwastiPortal.exportCanvasAsImage(out, 'clinical-annotated-photo.png');
    } catch (e) {
        SwastiPortal.toast(e.message, 'error');
    }
}

async function copyAnnotated() {
    try {
        const out = buildFinalCanvas();
        await SwastiPortal.copyCanvasToClipboard(out);
    } catch (e) {
        SwastiPortal.toast(e.message, 'error');
    }
}

async function shareAnnotated() {
    try {
        const out = buildFinalCanvas();
        await SwastiPortal.shareCanvasImage(out, 'clinical-annotated-photo.png', 'Clinical Photo Annotation');
    } catch (e) {
        SwastiPortal.toast(e.message, 'error');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('#toolButtons .chip-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            activeTool = btn.dataset.tool;
            document.querySelectorAll('#toolButtons .chip-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    document.querySelectorAll('#colorSwatches .swatch').forEach(btn => {
        btn.addEventListener('click', () => {
            activeColor = btn.dataset.color;
            document.querySelectorAll('#colorSwatches .swatch').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    document.getElementById('photoUpload').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
                baseImage = img;
                const MAX_DIM = 1400;
                let w = img.naturalWidth;
                let h = img.naturalHeight;
                if (Math.max(w, h) > MAX_DIM) {
                    const ratio = MAX_DIM / Math.max(w, h);
                    w = Math.round(w * ratio);
                    h = Math.round(h * ratio);
                }
                canvas.width = w;
                canvas.height = h;
                shapes = [];
                document.getElementById('canvasEmpty').style.display = 'none';
                canvas.style.display = 'block';
                redraw();
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    });

    canvas.addEventListener('pointerdown', (e) => {
        if (!baseImage) return;
        canvas.setPointerCapture(e.pointerId);
        const pt = getCanvasPoint(e);

        if (activeTool === 'pin') {
            const nextNum = shapes.filter(s => s.type === 'pin').length + 1;
            shapes.push({ type: 'pin', x1: pt.x, y1: pt.y, color: activeColor, number: nextNum });
            redraw();
            return;
        }

        isDrawing = true;
        if (activeTool === 'pen') {
            currentShape = { type: 'pen', color: activeColor, points: [pt] };
        } else {
            currentShape = { type: activeTool, color: activeColor, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
        }
        redraw();
    });

    canvas.addEventListener('pointermove', (e) => {
        if (!isDrawing || !currentShape) return;
        const pt = getCanvasPoint(e);
        if (currentShape.type === 'pen') {
            currentShape.points.push(pt);
        } else {
            currentShape.x2 = pt.x;
            currentShape.y2 = pt.y;
        }
        redraw();
    });

    const finishDraw = () => {
        if (!isDrawing || !currentShape) return;
        shapes.push(currentShape);
        currentShape = null;
        isDrawing = false;
        redraw();
    };

    canvas.addEventListener('pointerup', finishDraw);
    canvas.addEventListener('pointercancel', finishDraw);
});
