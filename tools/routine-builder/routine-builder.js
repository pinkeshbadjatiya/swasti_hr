/* AM / PM Skincare Routine Card Builder */
const ROUTINE_PRESETS = {
    acne: {
        label: 'Acne Control',
        focus: 'Acne & Oil Control Protocol',
        am: [
            { product: 'Gentle Salicylic / Foaming Cleanser', note: 'Massage gently for 30 sec, rinse with lukewarm water' },
            { product: 'Niacinamide 4–5% Serum (Optional)', note: '2–3 drops on damp skin' },
            { product: 'Oil-Free Gel Moisturizer', note: 'Non-comedogenic lightweight layer' },
            { product: 'Broad-Spectrum SPF 50+ Matte Sunscreen', note: '2-finger rule; reapply every 3 hrs outdoors' }
        ],
        pm: [
            { product: 'Gentle Cleanser', note: 'Remove sunscreen & excess sebum' },
            { product: 'Prescribed Retinoid / Adapalene', note: 'Pea-sized amount on dry skin (3 nights/week initially)' },
            { product: 'Ceramide Barrier Moisturizer', note: 'Sandwich over active if dryness occurs' }
        ],
        notes: 'Avoid squeezing pimples or using physical scrubs. Mild dryness in weeks 1–2 is normal; pause actives for 2 days if irritated.'
    },
    melasma: {
        label: 'Melasma & Glow',
        focus: 'Pigmentation & Melasma Protocol',
        am: [
            { product: 'Mild Hydrating Cleanser', note: 'Avoid harsh foaming washes' },
            { product: 'Vitamin C / Azelaic Acid / Kojic Serum', note: 'Apply evenly over pigmented zones' },
            { product: 'Tinted Iron-Oxide Sunscreen SPF 50+ PA++++', note: 'Protects against UV + visible blue light' }
        ],
        pm: [
            { product: 'Gentle Cleanser', note: 'Double cleanse if wearing makeup/tinted SPF' },
            { product: 'Prescribed Depigmenting Cream', note: 'Thin layer on affected areas as advised' },
            { product: 'Barrier Repair Moisturizer', note: 'Seals hydration overnight' }
        ],
        notes: 'Strict sun & heat protection is essential for melasma. Reapply sunscreen every 3 hours and avoid steam/sauna directly on face.'
    },
    antiaging: {
        label: 'Anti-Aging',
        focus: 'Collagen & Retinoid Starter',
        am: [
            { product: 'Creamy Hydrating Cleanser', note: 'Gentle morning refresh' },
            { product: 'Antioxidant Vitamin C + Peptide Serum', note: 'Apply to face & neck' },
            { product: 'Ceramide Moisturizer', note: 'Lock in moisture' },
            { product: 'Broad-Spectrum SPF 50+ Sunscreen', note: 'Face, neck & back of hands' }
        ],
        pm: [
            { product: 'Gentle Cleanser', note: 'Cleanse thoroughly' },
            { product: 'Retinol / Tretinoin (Prescribed)', note: 'Pea-sized, avoid eye corners & lips' },
            { product: 'Rich Ceramide Night Cream', note: 'Apply after 10 minutes' }
        ],
        notes: 'Start retinoid twice weekly for 2 weeks, then alternate nights as tolerated. Stop 5 days before waxing or chemical peels.'
    },
    sensitive: {
        label: 'Rosacea / Barrier',
        focus: 'Calming & Barrier Repair',
        am: [
            { product: 'Soap-Free Syndet / Micellar Wash', note: 'Cool or lukewarm water only' },
            { product: 'Azelaic Acid 10% (If prescribed)', note: 'Reduces redness & bumps' },
            { product: 'Fragrance-Free Ceramide Cream', note: 'Generous soothing layer' },
            { product: 'Mineral Zinc Oxide Sunscreen SPF 50', note: 'Gentle, non-stinging UV shield' }
        ],
        pm: [
            { product: 'Soap-Free Gentle Cleanser', note: 'Pat dry softly, never rub' },
            { product: 'Prescribed Soothing Topical', note: 'Thin layer on redness-prone areas' },
            { product: 'Cica / Ceramide Barrier Balm', note: 'Overnight repair' }
        ],
        notes: 'Avoid hot showers, alcohol toners, fragranced products, and spicy food/heat triggers.'
    },
    hair: {
        label: 'Hair & Scalp',
        focus: 'Hair Fall & Density Care',
        am: [
            { product: 'Gentle / Medicated Scalp Shampoo', note: '2–3x weekly; leave medicated wash on scalp 3–5 min' },
            { product: 'Peptide / Prescribed Hair Serum', note: 'Apply directly to dry scalp parting lines' }
        ],
        pm: [
            { product: 'Prescribed Minoxidil / Night Lotion', note: '1 ml on dry scalp; wash hands after application' },
            { product: 'Nutritional Supplements (As advised)', note: 'Take after dinner for optimal absorption' }
        ],
        notes: 'Initial shedding in weeks 3–6 can be a normal follicle reset phase. Consistency for 4–6 months is key for visible density.'
    }
};

let state = {
    preset: 'acne',
    am: [],
    pm: []
};

function loadPreset(key) {
    const preset = ROUTINE_PRESETS[key];
    if (!preset) return;
    state.preset = key;
    state.am = preset.am.map(s => ({ ...s }));
    state.pm = preset.pm.map(s => ({ ...s }));

    document.getElementById('focusInput').value = preset.focus;
    document.getElementById('notesInput').value = preset.notes;

    document.querySelectorAll('#presetChips .chip-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.preset === key);
    });

    renderStepEditors('am');
    renderStepEditors('pm');
    renderRoutineCanvas();
}

function renderStepEditors(period) {
    const listEl = document.getElementById(period === 'am' ? 'amStepsList' : 'pmStepsList');
    listEl.innerHTML = '';

    state[period].forEach((step, idx) => {
        const row = document.createElement('div');
        row.className = 'step-row';

        const prodInput = document.createElement('input');
        prodInput.type = 'text';
        prodInput.className = 'input-control';
        prodInput.placeholder = `Step ${idx + 1} product`;
        prodInput.value = step.product;
        prodInput.addEventListener('input', () => {
            state[period][idx].product = prodInput.value;
            renderRoutineCanvas();
        });

        const noteInput = document.createElement('input');
        noteInput.type = 'text';
        noteInput.className = 'input-control';
        noteInput.placeholder = 'How to apply...';
        noteInput.value = step.note;
        noteInput.addEventListener('input', () => {
            state[period][idx].note = noteInput.value;
            renderRoutineCanvas();
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-danger-ghost btn-sm';
        delBtn.textContent = '✕';
        delBtn.setAttribute('aria-label', 'Remove step');
        delBtn.addEventListener('click', () => {
            state[period].splice(idx, 1);
            renderStepEditors(period);
            renderRoutineCanvas();
        });

        row.appendChild(prodInput);
        row.appendChild(noteInput);
        row.appendChild(delBtn);
        listEl.appendChild(row);
    });
}

function addRoutineStep(period) {
    state[period].push({ product: '', note: '' });
    renderStepEditors(period);
    renderRoutineCanvas();
}

function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function renderRoutineCanvas() {
    const canvas = document.getElementById('routineCanvas');
    const ctx = canvas.getContext('2d');
    const W = 1080;
    const pad = 56;
    const contentW = W - pad * 2;

    const patientName = document.getElementById('patientNameInput').value.trim();
    const focus = document.getElementById('focusInput').value.trim() || 'Personalized Skincare Routine';
    const notes = document.getElementById('notesInput').value.trim();

    const amSteps = state.am.filter(s => s.product.trim() || s.note.trim());
    const pmSteps = state.pm.filter(s => s.product.trim() || s.note.trim());

    // Measure dynamic height
    ctx.font = '600 28px "Plus Jakarta Sans", Arial, sans-serif';
    const calcSectionHeight = (steps) => {
        let h = 92; // header + padding
        if (steps.length === 0) return h + 46;
        steps.forEach(s => {
            ctx.font = '700 28px "Plus Jakarta Sans", Arial, sans-serif';
            const pLines = SwastiPortal.measureWrappedLines(ctx, s.product || 'Step', contentW - 110);
            ctx.font = '400 24px "Plus Jakarta Sans", Arial, sans-serif';
            const nLines = s.note ? SwastiPortal.measureWrappedLines(ctx, s.note, contentW - 110) : 0;
            h += (pLines * 36) + (nLines * 32) + 26;
        });
        return h + 16;
    };

    const amH = calcSectionHeight(amSteps);
    const pmH = calcSectionHeight(pmSteps);
    ctx.font = '400 24px "Plus Jakarta Sans", Arial, sans-serif';
    const notesLines = notes ? SwastiPortal.measureWrappedLines(ctx, notes, contentW - 64) : 0;
    const notesH = notes ? (74 + notesLines * 34 + 28) : 0;

    const headerH = patientName ? 255 : 210;
    const footerH = 92;
    const totalH = headerH + 34 + amH + 28 + pmH + (notesH ? 28 + notesH : 0) + 40 + footerH;

    canvas.width = W;
    canvas.height = totalH;

    // Background
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, W, totalH);

    // Header gradient
    const grad = ctx.createLinearGradient(0, 0, W, headerH);
    grad.addColorStop(0, '#0f766e');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, headerH);

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 22px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SWASTI CLINICAL PORTAL · CLINICAL SKINCARE PLAN', pad, 62);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 44px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(focus, pad, 122);

    ctx.font = '500 24px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    const dateStr = new Date().toLocaleDateString();
    if (patientName) {
        ctx.fillText(`Patient: ${patientName}   ·   Date: ${dateStr}`, pad, 174);
        ctx.fillText('Prescribed by Dr. Swasti Jain, Dermatologist', pad, 214);
    } else {
        ctx.fillText(`Dr. Swasti Jain, Dermatologist   ·   ${dateStr}`, pad, 170);
    }

    let y = headerH + 34;

    const drawRoutineBlock = (title, accentColor, badgeBg, steps, blockH) => {
        drawRoundedRect(ctx, pad, y, contentW, blockH, 24);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Top accent bar
        drawRoundedRect(ctx, pad, y, contentW, 68, 24);
        ctx.fillStyle = badgeBg;
        ctx.fill();
        ctx.fillRect(pad, y + 44, contentW, 24);

        ctx.fillStyle = accentColor;
        ctx.font = '800 28px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(title, pad + 28, y + 44);

        let sy = y + 104;
        if (steps.length === 0) {
            ctx.fillStyle = '#94a3b8';
            ctx.font = '500 24px "Plus Jakarta Sans", Arial, sans-serif';
            ctx.fillText('No steps added.', pad + 28, sy);
        } else {
            steps.forEach((s, i) => {
                // Step circle
                ctx.beginPath();
                ctx.arc(pad + 44, sy - 9, 18, 0, Math.PI * 2);
                ctx.fillStyle = accentColor;
                ctx.fill();

                ctx.fillStyle = '#ffffff';
                ctx.font = '800 20px "Plus Jakarta Sans", Arial, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(String(i + 1), pad + 44, sy - 2);
                ctx.textAlign = 'left';

                ctx.fillStyle = '#0f172a';
                ctx.font = '700 28px "Plus Jakarta Sans", Arial, sans-serif';
                sy = SwastiPortal.drawWrappedText(ctx, s.product || 'Step', pad + 82, sy, contentW - 110, 36);

                if (s.note) {
                    ctx.fillStyle = '#475569';
                    ctx.font = '400 24px "Plus Jakarta Sans", Arial, sans-serif';
                    sy = SwastiPortal.drawWrappedText(ctx, s.note, pad + 82, sy + 2, contentW - 110, 32);
                }
                sy += 24;
            });
        }
        y += blockH + 28;
    };

    drawRoutineBlock('☀️  MORNING (AM) ROUTINE', '#b45309', '#fef3c7', amSteps, amH);
    drawRoutineBlock('🌙  NIGHT (PM) ROUTINE', '#1d4ed8', '#dbeafe', pmSteps, pmH);

    if (notes) {
        drawRoundedRect(ctx, pad, y, contentW, notesH, 20);
        ctx.fillStyle = '#f0fdfa';
        ctx.fill();
        ctx.strokeStyle = '#99f6e4';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#0f766e';
        ctx.font = '800 24px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText('📌  CLINICAL NOTES', pad + 28, y + 46);

        ctx.fillStyle = '#1e293b';
        ctx.font = '400 24px "Plus Jakarta Sans", Arial, sans-serif';
        SwastiPortal.drawWrappedText(ctx, notes, pad + 28, y + 86, contentW - 64, 34);
    }

    // Footer
    const fy = totalH - footerH;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, fy, W, footerH);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Dr. Swasti Jain · Dermatology  |  Swasti Clinical Portal', W / 2, fy + 55);
    ctx.textAlign = 'left';
}

function getRoutineFilename() {
    const name = (document.getElementById('patientNameInput').value.trim() || state.preset || 'skincare')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'skincare';
    return `${name}-routine-card.png`;
}

function exportRoutineCard() {
    renderRoutineCanvas();
    SwastiPortal.exportCanvasAsImage(document.getElementById('routineCanvas'), getRoutineFilename());
}

function copyRoutineCard() {
    renderRoutineCanvas();
    SwastiPortal.copyCanvasToClipboard(document.getElementById('routineCanvas'));
}

function shareRoutineCard() {
    renderRoutineCanvas();
    SwastiPortal.shareCanvasImage(document.getElementById('routineCanvas'), getRoutineFilename(), 'AM/PM Skincare Routine');
}

document.addEventListener('DOMContentLoaded', () => {
    const chipContainer = document.getElementById('presetChips');
    Object.entries(ROUTINE_PRESETS).forEach(([key, preset]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip-btn';
        btn.dataset.preset = key;
        btn.textContent = preset.label;
        btn.addEventListener('click', () => loadPreset(key));
        chipContainer.appendChild(btn);
    });

    ['patientNameInput', 'focusInput', 'notesInput'].forEach(id => {
        document.getElementById(id).addEventListener('input', renderRoutineCanvas);
    });

    loadPreset('acne');
});
