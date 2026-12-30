/* Pre & Post-Procedure Care Card Generator */
const PROCEDURE_TEMPLATES = {
    peel: {
        label: 'Chemical Peel',
        title: 'Chemical Peel · Aftercare',
        timeline: 'Mild redness 24h; light flaking/peeling days 2–5',
        followup: '2–3 weeks',
        dos: [
            'Wash gently with cool water and a mild soap-free cleanser',
            'Apply bland ceramide moisturizer generously 3–4 times/day',
            'Wear broad-spectrum SPF 50+ sunscreen indoors & outdoors',
            'Allow flaking skin to shed naturally'
        ],
        donts: [
            'Do NOT pick, peel, or scrub flaking skin (causes pigmentation)',
            'Avoid retinoids, AHAs/BHAs, Vitamin C & scrubs for 5–7 days',
            'Avoid direct sun, steam, sauna, gym sweat & swimming for 48 hrs',
            'No waxing, threading, or bleach on treated area for 10 days'
        ]
    },
    lhr: {
        label: 'Laser Hair Removal',
        title: 'Laser Hair Removal · Aftercare',
        timeline: 'Mild follicular redness/bumps settle in 2–24 hrs; hair sheds in 10–14 days',
        followup: '4–6 weeks',
        dos: [
            'Apply soothing aloe vera or prescribed calming cream if warm',
            'Use cool compresses for comfort in the first 24 hours',
            'Apply SPF 50+ daily on exposed treated areas',
            'Only shave between sessions if needed (never pluck or wax)'
        ],
        donts: [
            'Avoid hot showers, steam, sauna & intense workouts for 24–48 hrs',
            'Do NOT wax, thread, epilate, or bleach between sessions',
            'Avoid scrubs, loofahs, and active acids on treated skin for 5 days',
            'Avoid direct tanning or sunburn before your next session'
        ]
    },
    microneedling: {
        label: 'Microneedling / RF',
        title: 'Microneedling / MNRF · Aftercare',
        timeline: 'Sunburn-like redness for 24–48 hrs; mild dryness days 2–4',
        followup: '4 weeks',
        dos: [
            'Cleanse gently with plain cool water or mild cleanser after 12 hrs',
            'Use only the prescribed soothing serum/barrier cream for 72 hrs',
            'Start broad-spectrum SPF 50+ sunscreen from the next morning',
            'Use a fresh clean pillowcase tonight'
        ],
        donts: [
            'No makeup or heavy cosmetics for at least 24–48 hours',
            'Avoid retinoids, exfoliating acids & Vitamin C for 5–7 days',
            'Avoid swimming, sauna, dust exposure & heavy sweating for 48 hrs',
            'Do not touch face with unwashed hands'
        ]
    },
    co2: {
        label: 'CO2 / Fractional Laser',
        title: 'Fractional CO2 Laser · Aftercare',
        timeline: 'Redness & grid-like micro-crusts for 4–7 days; pink glow settles over 2 weeks',
        followup: '1 week review',
        dos: [
            'Apply prescribed healing ointment / barrier cream frequently to keep moist',
            'Use clean cool compresses for swelling or warmth in first 24 hrs',
            'Sleep with head slightly elevated on night 1',
            'Strict physical sunscreen SPF 50+ once skin re-epithelializes'
        ],
        donts: [
            'NEVER scratch, rub, or pick micro-crusts or scabs',
            'Avoid direct sunlight and heat completely for 2 weeks',
            'No makeup, active serums, or scrubs until cleared by doctor',
            'Contact clinic promptly if increasing pain, pus, or fever occurs'
        ]
    },
    botox: {
        label: 'Botox / Neuromodulator',
        title: 'Botox / Neuromodulator · Aftercare',
        timeline: 'Tiny injection bumps fade in 30–60 min; results begin day 3–5, peak at day 14',
        followup: '14 days (touch-up check)',
        dos: [
            'Stay upright (sitting or standing) for at least 4 hours after treatment',
            'Gently exercise treated muscles (frown/smile) for first hour if advised',
            'Use gentle skincare and cool compress lightly if mild bruising appears'
        ],
        donts: [
            'Do NOT rub, massage, or press the treated areas for 24 hours',
            'Avoid lying flat or bending forward heavily for 4 hours',
            'Avoid heavy gym workouts, alcohol, steam & facials for 24–48 hrs',
            'Avoid tight helmets or headbands over treated forehead today'
        ]
    },
    filler: {
        label: 'Dermal Fillers',
        title: 'Dermal Fillers · Aftercare',
        timeline: 'Mild swelling/tenderness 2–5 days; final settled look at 2 weeks',
        followup: '2 weeks',
        dos: [
            'Apply wrapped ice pack gently for 10 min intervals for swelling',
            'Stay well hydrated and sleep with head slightly elevated night 1',
            'Take only doctor-approved pain relief if needed'
        ],
        donts: [
            'Do NOT press, massage, or sleep face-down on treated areas for 48 hrs',
            'Avoid strenuous exercise, alcohol, hot sauna & dental work for 48 hrs',
            'Avoid makeup over injection entry points for 12–24 hours',
            'Contact clinic immediately for severe pain, blanching, or vision changes'
        ]
    },
    prp: {
        label: 'PRP / GFC Hair',
        title: 'PRP / GFC Hair Therapy · Aftercare',
        timeline: 'Mild scalp tenderness or fullness for 12–24 hours',
        followup: '4 weeks',
        dos: [
            'Keep scalp clean and dry for the first 12–24 hours',
            'Wash hair gently with mild shampoo after 24 hours',
            'Resume prescribed Minoxidil/serums after 24–48 hours as advised',
            'Stay hydrated and eat a protein-rich meal'
        ],
        donts: [
            'Do NOT wash hair, apply oil, or use hair styling products for 24 hrs',
            'Avoid swimming, steam, sauna, and heavy sweating for 48 hours',
            'Avoid hair coloring, chemical straightening, or harsh scalp massage for 5 days',
            'Avoid NSAID painkillers (ibuprofen/aspirin) for 48 hrs unless prescribed'
        ]
    }
};

let currentProcKey = 'peel';

function loadProcedure(key) {
    const tpl = PROCEDURE_TEMPLATES[key];
    if (!tpl) return;
    currentProcKey = key;

    document.getElementById('procTitle').value = tpl.title;
    document.getElementById('procTimeline').value = tpl.timeline;
    document.getElementById('procFollowup').value = tpl.followup;
    document.getElementById('dosInput').value = tpl.dos.join('\n');
    document.getElementById('dontsInput').value = tpl.donts.join('\n');

    document.querySelectorAll('#procedureChips .chip-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.proc === key);
    });

    renderCareCanvas();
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

function renderCareCanvas() {
    const canvas = document.getElementById('careCanvas');
    const ctx = canvas.getContext('2d');
    const W = 1080;
    const pad = 56;
    const contentW = W - pad * 2;

    const patient = document.getElementById('procPatientName').value.trim();
    const title = document.getElementById('procTitle').value.trim() || 'Procedure Aftercare';
    const timeline = document.getElementById('procTimeline').value.trim();
    const followup = document.getElementById('procFollowup').value.trim();
    const dos = document.getElementById('dosInput').value.split('\n').map(s => s.trim()).filter(Boolean);
    const donts = document.getElementById('dontsInput').value.split('\n').map(s => s.trim()).filter(Boolean);

    const calcListHeight = (items) => {
        let h = 92;
        if (items.length === 0) return h + 44;
        ctx.font = '500 25px "Plus Jakarta Sans", Arial, sans-serif';
        items.forEach(item => {
            const lines = SwastiPortal.measureWrappedLines(ctx, item, contentW - 104);
            h += lines * 35 + 18;
        });
        return h + 16;
    };

    const dosH = calcListHeight(dos);
    const dontsH = calcListHeight(donts);

    ctx.font = '500 24px "Plus Jakarta Sans", Arial, sans-serif';
    const timelineLines = timeline ? SwastiPortal.measureWrappedLines(ctx, timeline, contentW - 60) : 0;
    const metaBoxH = (timeline || followup) ? (56 + (timeline ? timelineLines * 33 + 12 : 0) + (followup ? 36 : 0) + 22) : 0;

    const headerH = patient ? 250 : 210;
    const footerH = 92;
    const totalH = headerH + 32 + (metaBoxH ? metaBoxH + 24 : 0) + dosH + 24 + dontsH + 36 + footerH;

    canvas.width = W;
    canvas.height = totalH;

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, W, totalH);

    // Header
    const grad = ctx.createLinearGradient(0, 0, W, headerH);
    grad.addColorStop(0, '#0f766e');
    grad.addColorStop(1, '#0369a1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, headerH);

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 22px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SWASTI CLINICAL PORTAL · PATIENT CARE GUIDE', pad, 62);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 42px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(title, pad, 120);

    ctx.font = '500 24px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    const dateStr = new Date().toLocaleDateString();
    if (patient) {
        ctx.fillText(`Patient: ${patient}   ·   Date: ${dateStr}`, pad, 170);
        ctx.fillText('Dr. Swasti Jain, Dermatologist', pad, 210);
    } else {
        ctx.fillText(`Dr. Swasti Jain, Dermatologist   ·   ${dateStr}`, pad, 168);
    }

    let y = headerH + 32;

    if (metaBoxH > 0) {
        drawRoundedRect(ctx, pad, y, contentW, metaBoxH, 20);
        ctx.fillStyle = '#e0f2fe';
        ctx.fill();
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2;
        ctx.stroke();

        let my = y + 42;
        if (timeline) {
            ctx.fillStyle = '#0369a1';
            ctx.font = '800 22px "Plus Jakarta Sans", Arial, sans-serif';
            ctx.fillText('⏱  WHAT TO EXPECT', pad + 28, my);
            my += 34;
            ctx.fillStyle = '#0f172a';
            ctx.font = '500 24px "Plus Jakarta Sans", Arial, sans-serif';
            my = SwastiPortal.drawWrappedText(ctx, timeline, pad + 28, my, contentW - 60, 33);
        }
        if (followup) {
            ctx.fillStyle = '#0369a1';
            ctx.font = '700 23px "Plus Jakarta Sans", Arial, sans-serif';
            ctx.fillText(`📅  Next Follow-Up: ${followup}`, pad + 28, my + 8);
        }
        y += metaBoxH + 24;
    }

    const drawBulletSection = (heading, accent, bg, bulletSymbol, items, boxH) => {
        drawRoundedRect(ctx, pad, y, contentW, boxH, 22);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.stroke();

        drawRoundedRect(ctx, pad, y, contentW, 66, 22);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.fillRect(pad, y + 44, contentW, 22);

        ctx.fillStyle = accent;
        ctx.font = '800 27px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(heading, pad + 28, y + 43);

        let iy = y + 104;
        if (items.length === 0) {
            ctx.fillStyle = '#94a3b8';
            ctx.font = '500 24px "Plus Jakarta Sans", Arial, sans-serif';
            ctx.fillText('None specified.', pad + 28, iy);
        } else {
            items.forEach(item => {
                ctx.fillStyle = accent;
                ctx.font = '800 26px "Plus Jakarta Sans", Arial, sans-serif';
                ctx.fillText(bulletSymbol, pad + 28, iy);

                ctx.fillStyle = '#1e293b';
                ctx.font = '500 25px "Plus Jakarta Sans", Arial, sans-serif';
                iy = SwastiPortal.drawWrappedText(ctx, item, pad + 68, iy, contentW - 104, 35);
                iy += 18;
            });
        }
        y += boxH + 24;
    };

    drawBulletSection('✅  DO\'s — RECOMMENDED CARE', '#15803d', '#dcfce7', '✓', dos, dosH);
    drawBulletSection('⛔  DON\'Ts — PLEASE AVOID', '#b91c1c', '#fee2e2', '✕', donts, dontsH);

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

function getCareFilename() {
    const slug = (document.getElementById('procTitle').value.trim() || currentProcKey)
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'aftercare';
    return `${slug}-card.png`;
}

function exportCareCard() {
    renderCareCanvas();
    SwastiPortal.exportCanvasAsImage(document.getElementById('careCanvas'), getCareFilename());
}

function copyCareCard() {
    renderCareCanvas();
    SwastiPortal.copyCanvasToClipboard(document.getElementById('careCanvas'));
}

function shareCareCard() {
    renderCareCanvas();
    SwastiPortal.shareCanvasImage(document.getElementById('careCanvas'), getCareFilename(), 'Procedure Aftercare Guide');
}

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('procedureChips');
    Object.entries(PROCEDURE_TEMPLATES).forEach(([key, tpl]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip-btn';
        btn.dataset.proc = key;
        btn.textContent = tpl.label;
        btn.addEventListener('click', () => loadProcedure(key));
        container.appendChild(btn);
    });

    ['procPatientName', 'procTitle', 'procTimeline', 'procFollowup', 'dosInput', 'dontsInput'].forEach(id => {
        document.getElementById(id).addEventListener('input', renderCareCanvas);
    });

    loadProcedure('peel');
});
