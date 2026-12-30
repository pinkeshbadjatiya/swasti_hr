/* Dermatology Clinical Calculators — Isotretinoin, Fitzpatrick, FTU */
const FITZ_TYPES = [
    {
        type: 'Type I',
        color: '#fce7d6',
        traits: 'Very fair skin; always burns, never tans.',
        laser: 'Alexandrite (755 nm) / IPL / Diode generally safe with standard cooling.',
        peel: 'Low PIH risk; watch for erythema/sensitivity.'
    },
    {
        type: 'Type II',
        color: '#f3d0b5',
        traits: 'Fair skin; burns easily, tans minimally.',
        laser: 'Alexandrite (755 nm) / Diode (810 nm) effective with standard parameters.',
        peel: 'Low PIH risk; standard post-peel SPF 50+.'
    },
    {
        type: 'Type III',
        color: '#dfb08a',
        traits: 'Medium/light olive; sometimes burns mildly, tans gradually.',
        laser: 'Diode (810 nm) or long-pulse Nd:YAG (1064 nm); test spot advised for IPL.',
        peel: 'Moderate PIH risk; prime with sunscreen & gentle tyrosinase inhibitor if needed.'
    },
    {
        type: 'Type IV',
        color: '#bd8559',
        traits: 'Olive to moderate brown (very common in Indian skin); rarely burns, tans easily.',
        laser: 'Prefer Diode (810 nm) with strong cooling or Nd:YAG (1064 nm). Conservative fluences.',
        peel: 'Higher PIH risk; prime 2 weeks prior, favor Mandelic / Lactic / low-% Salicylic / Yellow peels.'
    },
    {
        type: 'Type V',
        color: '#8d5524',
        traits: 'Dark brown skin; very rarely burns, tans very easily.',
        laser: 'Long-pulse Nd:YAG (1064 nm) is gold standard for safety; avoid aggressive IPL/short wavelengths.',
        peel: 'High PIH risk; mandatory priming + strict tinted SPF 50+ PA++++.'
    },
    {
        type: 'Type VI',
        color: '#4e2f1a',
        traits: 'Deeply pigmented dark brown to black skin; never burns.',
        laser: 'Long-pulse Nd:YAG (1064 nm) only with conservative fluence & cooling.',
        peel: 'Very high PIH risk; superficial gentle peels only with strict pre/post priming.'
    }
];

const FTU_AREAS = [
    { id: 'face', label: 'Face & Neck', ftu: 2.5 },
    { id: 'arm', label: 'One Arm (incl. hand)', ftu: 4.0 },
    { id: 'hand', label: 'One Hand (front+back)', ftu: 1.0 },
    { id: 'front', label: 'Chest & Abdomen', ftu: 7.0 },
    { id: 'back', label: 'Back & Buttocks', ftu: 7.0 },
    { id: 'leg', label: 'One Leg (incl. foot)', ftu: 8.0 },
    { id: 'foot', label: 'One Foot', ftu: 2.0 }
];

let selectedFitzIndex = 3; // Default Type IV
const selectedFtuIds = new Set(['face']);

function switchCalc(key) {
    document.querySelectorAll('.calc-tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.calc-panel').forEach(p => p.classList.remove('active'));

    const idx = key === 'iso' ? 0 : key === 'fitz' ? 1 : 2;
    document.querySelectorAll('.calc-tab-btn')[idx].classList.add('active');
    document.getElementById(`calc-${key}`).classList.add('active');
}

function updateIsotretinoin() {
    const weight = Math.max(1, parseFloat(document.getElementById('isoWeight').value) || 60);
    const daily = Math.max(1, parseFloat(document.getElementById('isoDaily').value) || 20);
    const targetPerKg = Math.max(1, parseFloat(document.getElementById('isoTarget').value) || 120);
    const daysDone = Math.max(0, parseInt(document.getElementById('isoDaysDone').value, 10) || 0);

    const mgPerKg = daily / weight;
    const totalTargetMg = Math.round(weight * targetPerKg);
    const completedMg = Math.round(daily * daysDone);
    const pct = Math.min(100, Math.round((completedMg / totalTargetMg) * 100));
    const remainingMg = Math.max(0, totalTargetMg - completedMg);
    const remainingDays = Math.ceil(remainingMg / daily);
    const remainingMonths = (remainingDays / 30).toFixed(1);

    document.getElementById('isoMgKg').textContent = `${mgPerKg.toFixed(2)} mg/kg`;
    document.getElementById('isoTotalTarget').textContent = `${totalTargetMg.toLocaleString()} mg`;
    document.getElementById('isoCompleted').textContent = `${completedMg.toLocaleString()} mg (${pct}%)`;
    document.getElementById('isoRemaining').textContent = remainingDays === 0 ? 'Complete!' : `${remainingMonths} mo (${remainingDays}d)`;
    document.getElementById('isoProgressBar').style.width = `${pct}%`;

    return {
        title: 'Isotretinoin Cumulative Dose Plan',
        rows: [
            ['Patient Weight', `${weight} kg`],
            ['Current Daily Dose', `${daily} mg/day (${mgPerKg.toFixed(2)} mg/kg/day)`],
            ['Target Cumulative Dose', `${totalTargetMg.toLocaleString()} mg (${targetPerKg} mg/kg)`],
            ['Completed So Far', `${completedMg.toLocaleString()} mg (${daysDone} days · ${pct}%)`],
            ['Estimated Remaining', remainingDays === 0 ? 'Target reached!' : `${remainingDays} days (~${remainingMonths} months)`]
        ],
        note: 'Take capsules with a meal containing healthy fats for best absorption. Use lip balm, gentle moisturizer, and SPF 50+ daily.'
    };
}

function renderFitzpatrick() {
    const grid = document.getElementById('fitzGrid');
    grid.innerHTML = '';
    FITZ_TYPES.forEach((f, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fitz-btn' + (idx === selectedFitzIndex ? ' active' : '');

        const sw = document.createElement('div');
        sw.className = 'fitz-swatch';
        sw.style.background = f.color;

        const title = document.createElement('strong');
        title.textContent = f.type;
        title.style.display = 'block';

        btn.appendChild(sw);
        btn.appendChild(title);
        btn.addEventListener('click', () => {
            selectedFitzIndex = idx;
            renderFitzpatrick();
        });
        grid.appendChild(btn);
    });

    const f = FITZ_TYPES[selectedFitzIndex];
    const detail = document.getElementById('fitzDetail');
    detail.innerHTML = '';

    const addLine = (label, text) => {
        const p = document.createElement('div');
        p.style.marginBottom = '6px';
        const strong = document.createElement('strong');
        strong.textContent = `${label}: `;
        p.appendChild(strong);
        p.appendChild(document.createTextNode(text));
        detail.appendChild(p);
    };

    addLine('Phototype', f.type);
    addLine('Characteristics', f.traits);
    addLine('Laser Guidance', f.laser);
    addLine('Peel & PIH Precaution', f.peel);
}

function renderFtuAreas() {
    const grid = document.getElementById('ftuGrid');
    grid.innerHTML = '';
    FTU_AREAS.forEach(area => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ftu-area-btn' + (selectedFtuIds.has(area.id) ? ' active' : '');

        const lbl = document.createElement('span');
        lbl.textContent = area.label;
        const badge = document.createElement('span');
        badge.className = 'ftu-badge';
        badge.textContent = `${area.ftu} FTU`;

        btn.appendChild(lbl);
        btn.appendChild(badge);
        btn.addEventListener('click', () => {
            if (selectedFtuIds.has(area.id)) selectedFtuIds.delete(area.id);
            else selectedFtuIds.add(area.id);
            renderFtuAreas();
            updateFtu();
        });
        grid.appendChild(btn);
    });
}

function updateFtu() {
    let ftuPerApp = 0;
    const areaNames = [];
    FTU_AREAS.forEach(a => {
        if (selectedFtuIds.has(a.id)) {
            ftuPerApp += a.ftu;
            areaNames.push(a.label);
        }
    });

    const freq = parseInt(document.getElementById('ftuFreq').value, 10) || 1;
    const days = Math.max(1, parseInt(document.getElementById('ftuDays').value, 10) || 14);

    const gramsPerApp = ftuPerApp * 0.5;
    const totalGrams = gramsPerApp * freq * days;
    const tubes30g = Math.max(0, Math.ceil(totalGrams / 30));

    document.getElementById('ftuPerApp').textContent = `${ftuPerApp.toFixed(1)} FTU`;
    document.getElementById('ftuGramsApp').textContent = `${gramsPerApp.toFixed(2)} g`;
    document.getElementById('ftuTotalGrams').textContent = `${Math.round(totalGrams)} g`;
    document.getElementById('ftuTubes').textContent = `${tubes30g} tube${tubes30g === 1 ? '' : 's'}`;

    return {
        title: 'Topical / Sunscreen FTU Dosing Guide',
        rows: [
            ['Selected Areas', areaNames.length ? areaNames.join(', ') : 'None selected'],
            ['Per Application', `${ftuPerApp.toFixed(1)} FTU (${gramsPerApp.toFixed(2)} g)`],
            ['Frequency & Duration', `${freq}x/day for ${days} days`],
            ['Total Quantity Needed', `${Math.round(totalGrams)} g (~${tubes30g} × 30g tube${tubes30g === 1 ? '' : 's'})`]
        ],
        note: '1 Finger-Tip Unit (FTU) is the strip of cream squeezed from the tip of an adult index finger to the first crease (~0.5 grams).'
    };
}

function buildSummaryCardCanvas(summary) {
    const W = 1080;
    const pad = 56;
    const contentW = W - pad * 2;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    ctx.font = '600 26px "Plus Jakarta Sans", Arial, sans-serif';
    let rowsH = 0;
    summary.rows.forEach(([, val]) => {
        const lines = SwastiPortal.measureWrappedLines(ctx, val, contentW - 56);
        rowsH += 34 + lines * 36 + 26;
    });

    ctx.font = '400 24px "Plus Jakarta Sans", Arial, sans-serif';
    const noteLines = SwastiPortal.measureWrappedLines(ctx, summary.note, contentW - 56);
    const noteH = 68 + noteLines * 34 + 26;

    const headerH = 210;
    const footerH = 92;
    const totalH = headerH + 36 + rowsH + 28 + noteH + 36 + footerH;

    canvas.width = W;
    canvas.height = totalH;

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, W, totalH);

    const grad = ctx.createLinearGradient(0, 0, W, headerH);
    grad.addColorStop(0, '#0f766e');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, headerH);

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 22px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('SWASTI CLINICAL PORTAL · CLINICAL SUMMARY', pad, 64);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 40px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(summary.title, pad, 124);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '500 23px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(`Dr. Swasti Jain, Dermatologist  ·  ${new Date().toLocaleDateString()}`, pad, 170);

    let y = headerH + 36;
    summary.rows.forEach(([label, val]) => {
        ctx.font = '600 26px "Plus Jakarta Sans", Arial, sans-serif';
        const lines = SwastiPortal.measureWrappedLines(ctx, val, contentW - 56);
        const boxH = 34 + lines * 36 + 16;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(pad, y, contentW, boxH);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.strokeRect(pad, y, contentW, boxH);

        ctx.fillStyle = '#0f766e';
        ctx.font = '700 20px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(label.toUpperCase(), pad + 24, y + 32);

        ctx.fillStyle = '#0f172a';
        ctx.font = '700 26px "Plus Jakarta Sans", Arial, sans-serif';
        SwastiPortal.drawWrappedText(ctx, val, pad + 24, y + 66, contentW - 56, 36);
        y += boxH + 14;
    });

    y += 12;
    ctx.fillStyle = '#f0fdfa';
    ctx.fillRect(pad, y, contentW, noteH);
    ctx.strokeStyle = '#99f6e4';
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, y, contentW, noteH);

    ctx.fillStyle = '#0f766e';
    ctx.font = '800 22px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('CLINICAL GUIDANCE', pad + 24, y + 40);

    ctx.fillStyle = '#1e293b';
    ctx.font = '400 24px "Plus Jakarta Sans", Arial, sans-serif';
    SwastiPortal.drawWrappedText(ctx, summary.note, pad + 24, y + 78, contentW - 56, 34);

    const fy = totalH - footerH;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, fy, W, footerH);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Dr. Swasti Jain · Dermatology  |  Swasti Clinical Portal', W / 2, fy + 55);
    ctx.textAlign = 'left';

    return canvas;
}

async function exportCalcSummary(calcKey, mode) {
    let summary;
    if (calcKey === 'iso') {
        summary = updateIsotretinoin();
    } else if (calcKey === 'fitz') {
        const f = FITZ_TYPES[selectedFitzIndex];
        summary = {
            title: `Fitzpatrick Skin Phototype · ${f.type}`,
            rows: [
                ['Skin Type', f.type],
                ['Characteristics', f.traits],
                ['Laser Safety Guidance', f.laser],
                ['Peel & PIH Precaution', f.peel]
            ],
            note: 'Phototype assessment helps tailor laser wavelengths, fluence settings, and chemical peel priming to minimize post-inflammatory hyperpigmentation.'
        };
    } else {
        summary = updateFtu();
    }

    const canvas = buildSummaryCardCanvas(summary);
    const filename = `swasti-clinical-${calcKey}-summary.png`;
    if (mode === 'copy') await SwastiPortal.copyCanvasToClipboard(canvas);
    else if (mode === 'share') await SwastiPortal.shareCanvasImage(canvas, filename, summary.title);
    else await SwastiPortal.exportCanvasAsImage(canvas, filename);
}

document.addEventListener('DOMContentLoaded', () => {
    ['isoWeight', 'isoDaily', 'isoTarget', 'isoDaysDone'].forEach(id => {
        document.getElementById(id).addEventListener('input', updateIsotretinoin);
    });
    ['ftuFreq', 'ftuDays'].forEach(id => {
        document.getElementById(id).addEventListener('input', updateFtu);
    });

    updateIsotretinoin();
    renderFitzpatrick();
    renderFtuAreas();
    updateFtu();
});
